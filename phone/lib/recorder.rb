# frozen_string_literal: true

require "time"
require_relative "caller"
require_relative "words"

# Turns one call or text into: a person, a note, a workflow card and (texts only) a friendly auto-reply.
# Every step is remembered in the Store, so a retry picks up where it stopped.
class Recorder
  REPLY_EVERY = 24 * 3600 # one auto-reply per number per day
  CRISIS_EVERY = 3600

  def initialize(pco:, sms:, store:, card_prefix: "")
    @pco = pco
    @sms = sms
    @store = store
    @card_prefix = card_prefix
  end

  def text(uuid:, from:, body:, media: [], at: Time.now)
    key = "text##{uuid}"
    done = @store.get(key)
    number = Caller.e164(from) || "Private Caller"
    person = person_for(key, done, number, nil)
    crisis = Words.crisis?(body)
    replied = done["reply"] || reply(number, person, body, crisis)
    @store.merge(key, reply: replied) unless done["reply"]

    lines = []
    lines << "URGENT: this person may be in danger. Please reach out right away." if crisis
    lines << "Text message, #{stamp(at)}" << "From #{Caller.pretty(number)}" << "" << (body.to_s.strip.empty? ? "(no words, see attachment)" : body.to_s.strip)
    lines << "" << "Attachments:" << media if media.any?
    lines << "" << reply_line(replied)
    lines << shared_line(person)
    save(key, done, person, lines.flatten.compact.join("\n"))
  end

  def call(uuid)
    key = "call##{uuid}"
    row = @store.get(key)
    number = Caller.e164(row["from"]) || "Private Caller"
    person = person_for(key, row, number, row["caller_name"])
    message = !row["recording_url"].to_s.empty?
    transcript = row["transcript"].to_s.strip
    crisis = Words.crisis?(transcript)

    lines = []
    lines << "URGENT: this person may be in danger. Please reach out right away." if crisis
    lines << (message ? "Voicemail" : "Phone call, no message left") + ", #{stamp(row['started_at'] ? Time.parse(row['started_at']) : Time.now)}"
    lines << "From #{Caller.pretty(number)}"
    lines << "Caller ID: #{row['caller_name']}" unless row["caller_name"].to_s.empty?
    lines << "Call length: #{length(row['duration'])}" if row["duration"]
    if message
      lines << "" << (transcript.empty? ? "(The written version isn't ready. Listen below.)" : "\"#{transcript}\"\n(Written by computer. Listen to be sure.)")
      lines << "" << "Listen: #{row['recording_url']}"
    end
    lines << shared_line(person)
    save(key, row, person, lines.compact.join("\n"))
    # The written version can land while we were saving: go once more so it isn't lost
    call(uuid) if transcript.empty? && !@store.get(key)["transcript"].to_s.strip.empty?
  end

  private

  def person_for(key, done, number, caller_name)
    return { id: done["person_id"], first: done["person_first"], others: (done["person_others"] || "").split("|"), placeholder: done["person_placeholder"], created: done["person_created"] } if done["person_id"]
    # Planning Center's search can lag a few seconds behind a person we just added: remember them ourselves
    person = @pco.find_or_create(number, caller_name, known_id: @store.get("person##{number}")["id"])
    @store.merge("person##{number}", id: person[:id])
    @store.merge(key, person_id: person[:id], person_first: person[:first], person_others: person[:others].join("|"), person_placeholder: person[:placeholder], person_created: person[:created])
    person
  end

  def save(key, done, person, text)
    if done["note_id"].nil?
      @store.merge(key, note_id: @pco.add_note(person[:id], text), note_text: text)
    elsif done["note_text"] != text
      # The written voicemail arrived after the note was saved: fill it in, and tell the open card
      @pco.update_note(done["note_id"], text)
      @pco.add_card(person[:id], @card_prefix + text) if done["card_id"]
      @store.merge(key, note_text: text)
    end
    return if done["card_id"]
    card = @pco.add_card(person[:id], @card_prefix + text)
    @store.merge(key, card_id: card[:id])
  end

  def reply(number, person, body, crisis)
    return "none: automated sender" if number == "Private Caller" || Caller.automated?(number)
    return "none: keyword, handled by the phone company" if Caller.keyword?(body)
    kind, wait = crisis ? ["crisis", CRISIS_EVERY] : ["reply", REPLY_EVERY]
    lock = "#{kind}##{number}"
    return "none: already replied" unless @store.claim(lock, wait)
    words = if crisis then Words.reply_crisis
            elsif person[:placeholder] || person[:first].to_s.empty? then Words.reply_new
            else Words.reply_known(person[:first]) end
    begin
      result = @sms.send_text(number, words)
    rescue StandardError
      @store.release(lock)
      raise
    end
    "#{result}: #{words}"
  end

  def reply_line(replied)
    kind, words = replied.split(": ", 2)
    case kind
    when "sent" then "We answered automatically: \"#{words}\""
    when "held" then "(Test mode: would have answered \"#{words}\")"
    else "(No automatic answer: #{words})"
    end
  end

  def shared_line(person)
    others = person[:others].to_a.reject(&:empty?)
    "\nThis number is also on file for #{others.join(', ')}." if others.any?
  end

  def stamp(time)
    # Time.at, not getlocal: a time read before TZ was set keeps the server's UTC clock
    ENV["TZ"] = "America/Chicago"
    Time.at(time.to_i).strftime("%A, %B %-d, %Y at %-I:%M %p")
  end

  def length(seconds)
    s = seconds.to_i
    s < 60 ? "#{s} seconds" : "#{s / 60} min #{s % 60} sec"
  end
end
