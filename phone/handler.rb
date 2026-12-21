# frozen_string_literal: true

# ==============================================================================
# Church phone: every call and text to (309) 364-3165 → Planning Center
# ==============================================================================
# receive  Plivo's requests. Answers in a moment (XML for calls) and puts the work on a queue.
#            POST /phone/{key}/answer      a call came in     → greeting, then voicemail
#            POST /phone/{key}/skip        caller pressed 1   → straight to the tone
#            POST /phone/{key}/saved       voicemail recorded → thank you, goodbye
#            POST /phone/{key}/transcript  written voicemail  → fills in the note
#            POST /phone/{key}/hangup      call over          → save it (90 s later, when the parts have arrived)
#            POST /phone/{key}/message     a text came in     → save it and answer
# work     The queue: person, note, workflow card, auto-reply (lib/recorder.rb). Retries on its own.
# Calls are never transferred. {key} is a long secret in the address, so only Plivo can use it.
# Message words are never written to the logs. Docs: phone/README.md
# ==============================================================================

require "json"
require "uri"
require "base64"
require "time"
require "openssl"
require "aws-sdk-sqs"
require "aws-sdk-ssm"
require_relative "lib/pco"
require_relative "lib/sms"
require_relative "lib/store"
require_relative "lib/recorder"
require_relative "lib/xml"

CHURCH_NUMBER = "13093643165"

def secrets
  @secrets ||= begin
    path = ENV.fetch("SECRETS_PATH")
    Aws::SSM::Client.new.get_parameters_by_path(path: path, with_decryption: true).parameters.to_h { |p| [p.name.split("/").last, p.value] }
  end
end

def store
  @store ||= Store.new(ENV.fetch("PHONE_TABLE"))
end

def queue(message, delay: 0)
  @sqs ||= Aws::SQS::Client.new
  @sqs.send_message(queue_url: ENV.fetch("QUEUE_URL"), message_body: message.to_json, delay_seconds: delay)
end

def receive(event:, context:)
  key = event.dig("pathParameters", "key").to_s
  return reply(404, "") unless OpenSSL.secure_compare(OpenSSL::Digest::SHA256.hexdigest(key), OpenSSL::Digest::SHA256.hexdigest(secrets.fetch("path_key")))

  raw = event["body"].to_s
  raw = Base64.decode64(raw) if event["isBase64Encoded"]
  params = URI.decode_www_form(raw.force_encoding("UTF-8")).to_h
  base = "https://#{event.dig('requestContext', 'domainName')}#{event.dig('requestContext', 'path').to_s.sub(%r{/[^/]+\z}, '')}"
  step = event.dig("pathParameters", "step")
  uuid = params["CallUUID"] || params["call_uuid"]
  puts "phone #{step} #{uuid || params['MessageUUID']}"

  case step
  when "answer"
    store.merge("call##{uuid}", from: params["From"], caller_name: params["cnam_lookup_result"] || params["CallerName"], started_at: Time.now.iso8601)
    xml(Xml.greeting(base))
  when "skip" then xml(Xml.voicemail(base))
  when "saved"
    # Under 2 seconds is a hang-up at the tone, not a message
    store.merge("call##{uuid}", recording_url: params["RecordUrl"]) if params["RecordingDuration"].to_i >= 2
    xml(Xml.thanks)
  when "transcript"
    store.merge("call##{uuid}", transcript: params["transcription"]) unless params["transcription"].to_s.strip.empty?
    queue({ kind: "call", uuid: uuid }) if store.get("call##{uuid}")["note_id"]
    reply(200, "")
  when "hangup"
    store.merge("call##{uuid}", from: params["From"], duration: params["Duration"])
    queue({ kind: "call", uuid: uuid }, delay: ENV.fetch("CALL_SETTLE_SECONDS", "90").to_i)
    reply(200, "")
  when "message"
    media = params.select { |k, _| k.match?(/\AMedia\d+\z/) }.values
    queue({ kind: "text", uuid: params["MessageUUID"], from: params["From"], body: params["Text"], media: media, at: Time.now.iso8601 })
    reply(200, "")
  else reply(404, "")
  end
end

def work(event:, context:)
  failures = event["Records"].filter_map do |record|
    job = JSON.parse(record["body"])
    if job["kind"] == "text"
      recorder.text(uuid: job["uuid"], from: job["from"], body: job["body"], media: job["media"], at: Time.parse(job["at"]))
    else
      recorder.call(job["uuid"])
    end
    puts "saved #{job['kind']} #{job['uuid']}"
    nil
  rescue StandardError => e
    puts "FAILED #{job && job['kind']} #{job && job['uuid']}: #{e.class} #{e.message}"
    { itemIdentifier: record["messageId"] }
  end
  { batchItemFailures: failures }
end

def recorder
  @recorder ||= Recorder.new(
    pco: Pco.new(id: secrets.fetch("pco_id"), secret: secrets.fetch("pco_secret"), workflow_id: ENV.fetch("WORKFLOW_ID"),
                 note_category_id: ENV.fetch("NOTE_CATEGORY_ID"), assignee_id: ENV.fetch("ASSIGNEE_ID")),
    sms: Sms.new(auth_id: secrets.fetch("plivo_auth_id"), token: secrets.fetch("plivo_token"), from: CHURCH_NUMBER, allow: ENV.fetch("SMS_ALLOW", "none")),
    store: store, card_prefix: ENV.fetch("CARD_PREFIX", "")
  )
end

def xml(body)
  { statusCode: 200, headers: { "Content-Type" => "application/xml; charset=utf-8" }, body: body }
end

def reply(code, body)
  { statusCode: code, headers: { "Content-Type" => "text/plain" }, body: body }
end
