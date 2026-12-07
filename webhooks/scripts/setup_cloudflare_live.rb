#!/usr/bin/env ruby
# frozen_string_literal: true

# ==============================================================================
# Cloudflare live start/stop → our webhook (idempotent; run by the deploy)
# ==============================================================================
#
# Makes sure Cloudflare Notifications sends "Stream Live Input" events
# (live_input.connected / live_input.disconnected) for the church's live
# input to /webhook/cloudflare-live:
#   1. webhook destination "ROL website (live)" → URL      (alerting/v3/destinations/webhooks)
#   2. policy "ROL live stream start/stop" → that destination (alerting/v3/policies,
#      alert_type stream_live_notifications)
# No shared secret: the Lambda confirms each notification with the stream's
# public lifecycle status (lib/webhook_verifier.rb).
#
# Needs CLOUDFLARE_ACCOUNT_ID and a CLOUDFLARE_API_TOKEN with
# "Account · Notifications · Edit". Without that permission it prints how to
# do the same two steps in the dashboard and exits 0 (never fails a deploy).
#
#   ruby scripts/setup_cloudflare_live.rb --stage prod [--dry-run]
# ==============================================================================

require "net/http"
require "json"
require "uri"

stage = ARGV.include?("--stage") ? ARGV[ARGV.index("--stage") + 1] : "prod"
dry = ARGV.include?("--dry-run")
exit 0 unless stage == "prod"

ACCOUNT = ENV.fetch("CLOUDFLARE_ACCOUNT_ID")
URL = "https://7mirffknzi.execute-api.us-east-1.amazonaws.com/prod/webhook/cloudflare-live"
INPUT = "7b2cc63f97205c30dfa1b6c1ed7c8a93"
DEST_NAME = "ROL website (live)"
POLICY_NAME = "ROL live stream start/stop"

def cf(method, path, body = nil)
  uri = URI("https://api.cloudflare.com/client/v4/accounts/#{ACCOUNT}#{path}")
  req = { get: Net::HTTP::Get, post: Net::HTTP::Post, put: Net::HTTP::Put }[method].new(uri)
  req["Authorization"] = "Bearer #{ENV.fetch('CLOUDFLARE_API_TOKEN')}"
  req["Content-Type"] = "application/json"
  req.body = JSON.generate(body) if body
  res = Net::HTTP.start(uri.hostname, uri.port, use_ssl: true) { |h| h.request(req) }
  [res.code.to_i, (JSON.parse(res.body) rescue {})]
end

def manual(reason)
  puts "  ⚠ Cloudflare live notifications not set up automatically (#{reason})."
  puts "    In the dashboard: Notifications → Destinations → Webhooks → Create"
  puts "      name \"#{DEST_NAME}\", URL #{URL}, no secret"
  puts "    then Notifications → Add → Stream → Stream Live Input:"
  puts "      input #{INPUT}, events connected + disconnected, destination \"#{DEST_NAME}\""
  exit 0
end

puts "Checking Cloudflare live notifications..."
code, list = cf(:get, "/alerting/v3/destinations/webhooks")
manual("API token can't read Notifications: HTTP #{code} #{list['errors']&.map { |e| e['message'] }&.join(', ')}") unless code == 200

dest = (list["result"] || []).find { |d| d["url"] == URL }
if dest
  puts "  ✓ Destination exists (#{dest['name']})"
elsif dry
  puts "  [dry run] would create destination #{DEST_NAME} → #{URL}"
else
  code, res = cf(:post, "/alerting/v3/destinations/webhooks", { name: DEST_NAME, url: URL })
  manual("create destination: HTTP #{code} #{res['errors']}") unless res["success"]
  dest = { "id" => res.dig("result", "id") }
  puts "  ✓ Created destination #{DEST_NAME}"
end

code, pols = cf(:get, "/alerting/v3/policies")
manual("read policies: HTTP #{code}") unless code == 200
policy = (pols["result"] || []).find { |p| p["name"] == POLICY_NAME }
body = {
  name: POLICY_NAME,
  description: "Live stream started/stopped → dev.rol.church (webhooks/README.md)",
  alert_type: "stream_live_notifications",
  enabled: true,
  mechanisms: { webhooks: [{ id: dest && dest["id"] }] },
  filters: { input_id: [INPUT], event_type: %w[live_input.connected live_input.disconnected] }
}
if dry
  puts "  [dry run] would #{policy ? 'update' : 'create'} policy: #{JSON.generate(body)}"
elsif policy
  code, res = cf(:put, "/alerting/v3/policies/#{policy['id']}", body)
  manual("update policy: HTTP #{code} #{res['errors']}") unless res["success"]
  puts "  ✓ Policy up to date (#{POLICY_NAME})"
else
  code, res = cf(:post, "/alerting/v3/policies", body)
  manual("create policy: HTTP #{code} #{res['errors']}") unless res["success"]
  puts "  ✓ Created policy #{POLICY_NAME}"
end
