# frozen_string_literal: true

# ==============================================================================
# ROL Church Webhook Handler
# ==============================================================================
#
# Keeps dev.rol.church in step with Planning Center and Cloudflare, with no
# servers: API Gateway + Lambda + DynamoDB + SQS + EventBridge.
# Full map: webhooks/README.md ("How a change reaches the website").
#
#   receive  POST /webhook/{pco|cloudflare|cloudflare-live}
#            verify → log (DynamoDB) → relevant? (SyncRules) → SyncQueue#enqueue
#   dispatch SQS delay queue → SyncQueue#process → one debounced GitHub
#            workflow_dispatch of daily-sync.yml (3 min quiet, 15 min max)
#   poll     every 5 min (EventBridge) → ChangeWatch (Calendar + hero photos,
#            which have no webhooks) → SyncQueue; hourly self-heal
#   health   GET /health
#
# Environment Variables:
#   GITHUB_PAT              - token with Actions write (dispatch + re-enable)
#   GITHUB_REPO             - "River-of-Life-Henry/rol.church"
#   CLOUDFLARE_WEBHOOK_SECRET      - Stream video webhook signing secret
#   CLOUDFLARE_LIVE_WEBHOOK_SECRET - Notifications webhook secret (cf-webhook-auth)
#   ROL_PLANNING_CENTER_CLIENT_ID / _SECRET - PCO API (ChangeWatch only)
#   PCO_WEBSITE_HERO_MEDIA_ID - Services media with the home hero photos
#   SYNC_STATE_TABLE, SYNC_QUEUE_URL, WEBHOOK_LOGS_TABLE - from serverless.yml
#   SYNC_DRY_RUN            - "true": log "would dispatch" instead of calling GitHub
#   STAGE, BUGSNAG_API_KEY
#
# ==============================================================================

require "json"
require_relative "lib/webhook_verifier"
require_relative "lib/github_trigger"
require_relative "lib/webhook_logger"
require_relative "lib/sync_rules"
require_relative "lib/sync_queue"
require_relative "lib/change_watch"
require "aws-sdk-sqs"
require "set"

SOURCES = %w[pco cloudflare cloudflare-live].freeze

# Stand-in for GithubTrigger when SYNC_DRY_RUN=true (dev stage, tests)
module DryRunGithub
  def self.dispatch_sync_workflow(triggered_by:, sync_source:)
    puts "DRY RUN: would dispatch daily-sync.yml (sync_source=#{sync_source}, triggered_by=#{triggered_by})"
    { success: true }
  end

  def self.ensure_workflow_enabled
    { success: true, state: "dry-run", enabled_now: false }
  end
end

def github_client
  ENV["SYNC_DRY_RUN"] == "true" ? DryRunGithub : GithubTrigger
end

def sync_queue
  @sync_queue ||= SyncQueue.new(
    dynamodb: Aws::DynamoDB::Client.new(region: ENV["AWS_REGION"] || "us-east-1"),
    sqs: Aws::SQS::Client.new(region: ENV["AWS_REGION"] || "us-east-1"),
    github: github_client
  )
end

# Try to load Bugsnag for error monitoring (optional - may not be available in Lambda)
BUGSNAG_AVAILABLE = begin
  require "bugsnag"
  Bugsnag.configure do |config|
    config.api_key = ENV["BUGSNAG_API_KEY"]
    config.app_version = "1.0.0"
    config.release_stage = ENV["STAGE"] || "development"
    config.enabled_release_stages = %w[prod dev development]
    config.app_type = "aws_lambda"
    config.project_root = File.dirname(__FILE__)
    config.meta_data_filters << "authorization"
    config.meta_data_filters << "pco_webhook_secret"
    config.meta_data_filters << "cloudflare_webhook_secret"
    config.meta_data_filters << "github_pat"
  end
  true
rescue LoadError
  puts "INFO: Bugsnag gem not available, error reporting disabled"
  false
end

# Helper to notify Bugsnag if available
def notify_bugsnag(error, severity: "error", metadata: {})
  return unless BUGSNAG_AVAILABLE
  Bugsnag.notify(error) do |report|
    report.severity = severity
    metadata.each { |key, value| report.add_metadata(key, value) }
  end
end

# Main webhook receiver handler
def receive(event:, context:)
  # Initialize webhook logger
  @webhook_logger = WebhookLogger.new

  # Extract source from path parameter
  source = event.dig("pathParameters", "source")&.downcase

  unless SOURCES.include?(source)
    return response(400, { error: "Invalid webhook source. Use /webhook/pco, /webhook/cloudflare or /webhook/cloudflare-live" })
  end

  # Get request body and headers
  body = event["body"] || ""
  headers = normalize_headers(event["headers"] || {})

  # Handle base64-encoded bodies (API Gateway sometimes encodes)
  if event["isBase64Encoded"]
    body = body.unpack1("m") # Base64 decode without the base64 gem (not a default gem since Ruby 3.4)
  end

  # Build Lambda context for logging
  lambda_context = {
    aws_request_id: context.aws_request_id,
    function_name: context.function_name,
    function_version: context.function_version,
    log_group_name: context.log_group_name,
    log_stream_name: context.log_stream_name
  }

  # Log webhook receipt to DynamoDB (status: received)
  log_entry = @webhook_logger.log(
    source: source,
    body: body,
    headers: headers,
    context: lambda_context,
    status: "received"
  )
  log_id = log_entry&.dig(:id)
  log_received_at = log_entry&.dig(:received_at)

  # Log webhook receipt (CloudWatch)
  log_webhook(source, headers, body)

  # Verify webhook signature
  unless WebhookVerifier.verify(source, body, headers)
    puts "ERROR: Invalid signature for #{source} webhook"

    # Update log status to failed
    if log_id && log_received_at
      @webhook_logger.update_status(
        id: log_id,
        received_at: log_received_at,
        status: "signature_failed",
        additional_data: { error_message: "Invalid signature" }
      )
    end

    return response(401, { error: "Invalid signature" })
  end

  puts "INFO: Signature verified for #{source} webhook"

  # Update log status to verified
  if log_id && log_received_at
    @webhook_logger.update_status(
      id: log_id,
      received_at: log_received_at,
      status: "verified"
    )
  end

  # Parse the webhook payload
  payload = JSON.parse(body) rescue {}
  event_type = webhook_event_type(source, payload, headers)
  sync_source = SyncRules.sync_source_for(source, event_type, payload)

  # Not something the website shows: log only
  unless sync_source
    if log_id && log_received_at
      @webhook_logger.update_status(id: log_id, received_at: log_received_at, status: "ignored",
                                    additional_data: { reason: "not used by the website" })
    end
    return response(200, { received: true, source: source, event: event_type, queued: false, log_id: log_id })
  end

  # Relevant: record it; the debounced sync starts after 3 quiet minutes
  sync_queue.enqueue(source: sync_source, reason: "#{source}:#{event_type}")
  puts "INFO: Queued #{sync_source} sync for #{source}:#{event_type}"
  if log_id && log_received_at
    @webhook_logger.update_status(id: log_id, received_at: log_received_at, status: "queued",
                                  additional_data: { sync_source: sync_source })
  end
  response(200, { received: true, source: source, event: event_type, queued: true, log_id: log_id })
rescue JSON::ParserError => e
  puts "ERROR: Invalid JSON body: #{e.message}"
  notify_bugsnag(e, severity: "warning", metadata: { webhook: { source: source } })
  response(400, { error: "Invalid JSON body" })
rescue => e
  puts "ERROR: Unexpected error: #{e.message}"
  puts e.backtrace.first(5).join("\n")
  notify_bugsnag(e, severity: "error", metadata: {
    webhook: { source: source },
    lambda: (defined?(lambda_context) ? lambda_context : {})
  })
  response(500, { error: "Internal server error" })
end

# SQS → debounce check (one message per signal, delivered 3 minutes later).
# Raising makes SQS retry the message (5 tries, then the dead-letter queue).
def dispatch(event:, context:)
  failures = []
  (event["Records"] || []).each do |record|
    at = (JSON.parse(record["body"])["at"] rescue 0)
    result = sync_queue.process(at: at)
    puts "INFO: debounce check #{at}: #{result}"
  rescue => e
    puts "ERROR: debounce check failed: #{e.message}"
    notify_bugsnag(e, metadata: { sqs: { message_id: record["messageId"] } })
    failures << { itemIdentifier: record["messageId"] }
  end
  { batchItemFailures: failures }
end

# Every 5 minutes (EventBridge): changes with no webhook, plus self-healing.
def poll(event:, context:)
  now = Time.now.utc
  watch = ChangeWatch.new(dynamodb: Aws::DynamoDB::Client.new(region: ENV["AWS_REGION"] || "us-east-1"),
                          queue: sync_queue, now: now)
  # {"force": true} (manual invoke) runs the checks even overnight
  result = watch.due? || event.is_a?(Hash) && event["force"] ? watch.run : { skipped: "overnight" }
  puts "INFO: change watch: #{JSON.generate(result)}"
  (result[:errors] || []).each { |err| notify_bugsnag(RuntimeError.new("ChangeWatch #{err}"), severity: "warning") }

  flushed = sync_queue.flush_stale
  puts "INFO: flushed a stale burst" if flushed

  # Hourly: make sure GitHub hasn't disabled the sync workflow
  if now.min < 5
    state = github_client.ensure_workflow_enabled
    puts "INFO: daily-sync.yml #{JSON.generate(state)}"
  end
  result
rescue => e
  puts "ERROR: poll failed: #{e.message}"
  notify_bugsnag(e)
  raise
end

# Health check handler
def health(event:, context:)
  response(200, {
    status: "healthy",
    stage: ENV["STAGE"] || "unknown",
    timestamp: Time.now.utc.iso8601
  })
end

private

# Build API Gateway response
def response(status_code, body)
  {
    statusCode: status_code,
    headers: {
      "Content-Type" => "application/json",
      "X-Request-Id" => SecureRandom.uuid
    },
    body: JSON.generate(body)
  }
end

# Event name for a webhook (used for SyncRules and the run title)
def webhook_event_type(source, payload, headers)
  case source
  when "pco" then headers["x-pco-webhooks-event"] || payload.dig("data", 0, "attributes", "name") || "unknown"
  when "cloudflare" then "video.#{payload.dig('status', 'state') || 'unknown'}"
  when "cloudflare-live" then payload.dig("data", "event_type") || "unknown"
  end
end

# Normalize header keys to lowercase for consistent access
def normalize_headers(headers)
  headers.transform_keys(&:downcase)
end

# Log webhook for debugging (visible in CloudWatch)
def log_webhook(source, headers, body)
  puts "INFO: Received #{source} webhook"
  puts "DEBUG: Headers: #{headers.keys.join(', ')}"

  # Log payload summary (not full body for privacy)
  begin
    payload = JSON.parse(body)
    puts "DEBUG: Payload keys: #{payload.keys.join(', ')}" if payload.is_a?(Hash)
  rescue
    puts "DEBUG: Non-JSON body (#{body.length} bytes)"
  end
end
