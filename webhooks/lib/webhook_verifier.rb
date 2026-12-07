# frozen_string_literal: true

# ==============================================================================
# Webhook Signature Verifier
# ==============================================================================
#
# Verifies webhook signatures from Planning Center and Cloudflare to ensure
# the requests are authentic and haven't been tampered with.
#
# Both services use HMAC-SHA256 signatures but with different header formats:
#   - Planning Center: x-pco-signature header contains hex digest
#   - Cloudflare: Webhook-Signature header contains "time=...,sig1=..."
#
# ==============================================================================

require "openssl"
require_relative "sync_rules"
require "securerandom"
require "json"
require "net/http"

module WebhookVerifier
  class << self
    # Verify webhook signature based on source
    #
    # @param source [String] "pco" or "cloudflare"
    # @param body [String] Raw request body
    # @param headers [Hash] Request headers (lowercase keys)
    # @return [Boolean] true if signature is valid
    def verify(source, body, headers)
      case source
      when "pco"
        verify_pco(body, headers)
      when "cloudflare"
        verify_cloudflare(body, headers)
      when "cloudflare-live"
        verify_cloudflare_live(body, headers)
      else
        puts "WARN: Unknown webhook source: #{source}"
        false
      end
    end

    private

    # Verify a Planning Center webhook.
    #
    # PCO signs every delivery: X-PCO-Webhooks-Authenticity is the hex
    # HMAC-SHA256 of the raw body, keyed with that subscription's
    # authenticity_secret (each subscription has its own). The secrets are
    # read from the PCO API (our subscriptions, by event name) once per Lambda
    # container and re-read once when a signature doesn't match (a new
    # subscription). PCO_SIGNATURES = "enforce" rejects bad signatures;
    # "report" (rollout) only logs the result.
    #
    # @param body [String] Raw request body
    # @param headers [Hash] Request headers
    # @return [Boolean] true if webhook is authentic
    def verify_pco(body, headers)
      signature = headers["x-pco-webhooks-authenticity"]
      # The event NAME (X-PCO-Webhooks-Event is the delivery UUID)
      event = headers["x-pco-webhooks-name"] || (JSON.parse(body).dig("data", 0, "attributes", "name") rescue nil)
      unless signature && event
        puts "WARN: Missing X-PCO-Webhooks-Authenticity / -Name header"
        return false
      end
      payload = JSON.parse(body) rescue nil
      unless payload.is_a?(Hash) && payload["data"]
        puts "WARN: PCO webhook missing expected data structure"
        return false
      end

      valid = pco_signature_valid?(event, body, signature)
      valid = pco_signature_valid?(event, body, signature, refresh: true) if valid == false
      mode = ENV.fetch("PCO_SIGNATURES", "enforce")
      puts "INFO: PCO signature #{valid.nil? ? 'unchecked (no secret)' : (valid ? 'valid' : 'INVALID')} (event: #{event}, mode: #{mode})"
      return true if valid
      mode != "enforce"
    end

    # @return [Boolean, nil] nil when no secret is known for the event
    def pco_signature_valid?(event, body, signature, refresh: false)
      @pco_secrets = nil if refresh
      @pco_secrets ||= PcoSecrets.load
      secret = @pco_secrets[event]
      return nil unless secret
      secure_compare(OpenSSL::HMAC.hexdigest("sha256", secret, body), signature.to_s.downcase)
    end

    # Cloudflare Notifications (Stream Live Input).
    #
    # With CLOUDFLARE_LIVE_WEBHOOK_SECRET set, the destination's secret must
    # come back in cf-webhook-auth. Without one (how prod is set up), the
    # notification is CONFIRMED with Cloudflare itself: it must name our live
    # input, and the input's public lifecycle status must match the event
    # (connected → live, disconnected → not live). A forged request can't
    # change anything: at worst it re-checks a state that's already true.
    #
    # @param body [String]
    # @param headers [Hash]
    # @param lifecycle [#call] () → {"live" => bool}; injectable for tests
    def verify_cloudflare_live(body, headers, lifecycle: method(:stream_lifecycle))
      secret = ENV["CLOUDFLARE_LIVE_WEBHOOK_SECRET"].to_s
      return secure_compare(headers["cf-webhook-auth"].to_s, secret) unless secret.empty?

      data = (JSON.parse(body)["data"] rescue nil) || {}
      return false unless data["input_id"] == LIVE_INPUT_ID
      want_live = case data["event_type"]
                  when "live_input.connected" then true
                  when "live_input.disconnected" then false
                  else return true # errored etc.: logged, never acted on
                  end
      # Cloudflare's status can lag the notification by a moment
      3.times do |i|
        sleep 2 if i.positive?
        return true if lifecycle.call["live"] == want_live
      end
      puts "WARN: live notification not confirmed by Cloudflare (#{data['event_type']})"
      false
    end

    LIVE_INPUT_ID = "7b2cc63f97205c30dfa1b6c1ed7c8a93"
    LIFECYCLE_URL = "https://customer-ysn6m98an1n31qj6.cloudflarestream.com/#{LIVE_INPUT_ID}/lifecycle"

    def stream_lifecycle
      uri = URI(LIFECYCLE_URL)
      res = Net::HTTP.start(uri.hostname, uri.port, use_ssl: true, open_timeout: 5, read_timeout: 5) { |h| h.request(Net::HTTP::Get.new(uri)) }
      JSON.parse(res.body)
    rescue => e
      puts "WARN: lifecycle check failed: #{e.message}"
      {}
    end

    # Verify Cloudflare webhook signature
    #
    # Cloudflare sends signature in Webhook-Signature header with format:
    #   "time=1230811200,sig1=60493ec9388b44585a29543bcf0de62e377d4da393246a8b1c901d0e3e672404"
    #
    # The signature is computed as HMAC-SHA256 of "timestamp.body"
    #
    # @param body [String] Raw request body
    # @param headers [Hash] Request headers
    # @return [Boolean] true if signature is valid
    def verify_cloudflare(body, headers)
      signature_header = headers["webhook-signature"]
      secret = ENV["CLOUDFLARE_WEBHOOK_SECRET"]

      puts "DEBUG: Cloudflare verification starting"
      puts "DEBUG: Available headers: #{headers.keys.join(', ')}"
      puts "DEBUG: Webhook-Signature header: #{signature_header.inspect}"
      puts "DEBUG: Secret configured: #{secret ? 'yes' : 'no'}"

      unless signature_header
        puts "WARN: Missing Webhook-Signature header"
        return false
      end

      unless secret
        puts "ERROR: CLOUDFLARE_WEBHOOK_SECRET not configured"
        return false
      end

      # Parse the header: "time=...,sig1=..."
      parts = signature_header.split(",").map { |p| p.split("=", 2) }.to_h
      timestamp = parts["time"]
      signature = parts["sig1"]

      puts "DEBUG: Parsed timestamp: #{timestamp}"
      puts "DEBUG: Parsed signature: #{signature}"

      unless timestamp && signature
        puts "WARN: Invalid Webhook-Signature header format"
        return false
      end

      # Compute expected signature: HMAC-SHA256 of "timestamp.body"
      source_string = "#{timestamp}.#{body}"
      expected = OpenSSL::HMAC.hexdigest("sha256", secret, source_string)

      puts "DEBUG: Expected signature: #{expected}"
      puts "DEBUG: Received signature: #{signature}"

      if secure_compare(expected, signature)
        puts "INFO: Cloudflare webhook signature verified"
        true
      else
        puts "WARN: Cloudflare webhook signature mismatch"
        false
      end
    end

    # Constant-time string comparison to prevent timing attacks
    #
    # @param a [String] First string
    # @param b [String] Second string
    # @return [Boolean] true if strings are equal
    def secure_compare(a, b)
      return false if a.nil? || b.nil?
      return false if a.bytesize != b.bytesize

      # XOR all bytes and accumulate - constant time regardless of where mismatch occurs
      result = 0
      a.bytes.zip(b.bytes) { |x, y| result |= x ^ y }
      result.zero?
    end

    # Check if timestamp is too old (possible replay attack)
    #
    # @param timestamp [String] Unix timestamp as string
    # @param tolerance [Integer] Maximum age in seconds (default: 300 = 5 minutes)
    # @return [Boolean] true if timestamp is expired
    def timestamp_expired?(timestamp, tolerance: 300)
      webhook_time = Time.at(timestamp.to_i)
      (Time.now - webhook_time).abs > tolerance
    rescue
      true # If we can't parse timestamp, treat as expired
    end
  end
end

# Our PCO subscriptions' authenticity secrets, by event name.
module PcoSecrets
  # @return [Hash{String=>String}]
  def self.load
    secrets = {}
    offset = 0
    loop do
      uri = URI("https://api.planningcenteronline.com/webhooks/v2/subscriptions?per_page=100&offset=#{offset}")
      req = Net::HTTP::Get.new(uri)
      req.basic_auth(ENV.fetch("ROL_PLANNING_CENTER_CLIENT_ID"), ENV.fetch("ROL_PLANNING_CENTER_SECRET"))
      res = Net::HTTP.start(uri.hostname, uri.port, use_ssl: true, open_timeout: 5, read_timeout: 10) { |h| h.request(req) }
      raise "PCO #{res.code}" unless res.is_a?(Net::HTTPSuccess)
      data = JSON.parse(res.body)["data"] || []
      data.each do |sub|
        a = sub["attributes"]
        next unless a["url"].to_s.include?("/webhook/pco") && a["url"].to_s.include?(ENV.fetch("API_GATEWAY_HOST", "execute-api"))
        secrets[a["name"]] = a["authenticity_secret"]
      end
      break if data.length < 100
      offset += 100
    end
    secrets
  rescue => e
    puts "ERROR: could not load PCO webhook secrets: #{e.message}"
    {}
  end
end
