# frozen_string_literal: true

# Replay real webhook history through SyncRules + SyncQueue (in memory) to
# see how many GitHub syncs it would have started.
#
#   aws dynamodb scan --profile rol --table-name rol-webhook-logs-prod \
#     --projection-expression "platform,event_type,received_at_unix" > items.json
#   ruby webhooks/test/replay.rb items.json
require "json"
require_relative "fakes"
require_relative "../lib/sync_rules"
require_relative "../lib/sync_queue"

rows = JSON.parse(File.read(ARGV.fetch(0)))["Items"].map do |i|
  [i["received_at_unix"]["N"].to_i, i["platform"]["S"], i["event_type"]["S"]]
end.sort
src = { "planningcenter" => "pco", "cloudflare" => "cloudflare" }

clock = FakeClock.new(rows.first[0] * 1000)
sqs = FakeSQS.new(clock)
gh = FakeGithub.new(clock)
q = SyncQueue.new(dynamodb: FakeDynamoDB.new, sqs: sqs, github: gh, table: "t", queue_url: "q", clock: clock)
drain = lambda do |until_ms|
  while (nxt = sqs.next_at) && nxt <= until_ms
    clock.ms = [nxt, clock.ms].max
    sqs.due.each { |_, body| q.process(at: JSON.parse(body)["at"]) }
  end
  clock.ms = [until_ms, clock.ms].max
end

relevant = 0
waits = []
$stdout = File.open(File::NULL, "w") # silence per-dispatch logs
rows.each do |at, platform, type|
  drain.call(at * 1000)
  # Logged Cloudflare events were all "video ready"
  s = SyncRules.sync_source_for(src[platform], type, platform == "cloudflare" ? { "readyToStream" => true } : {})
  next unless s
  relevant += 1
  q.enqueue(source: s, reason: type)
end
drain.call(clock.ms + 3_600_000)
$stdout = STDOUT

days = (rows.last[0] - rows.first[0]) / 86_400.0
per_day = gh.calls.group_by { |c| Time.at(c[:at] / 1000).utc.to_date rescue Time.at(c[:at] / 1000).strftime("%F") }.values.map(&:length)
puts format("History: %d webhooks over %.0f days", rows.length, days)
puts format("Relevant to the site: %d (%.0f%%)", relevant, 100.0 * relevant / rows.length)
puts format("Syncs started: %d (%.2f/day; busiest day %d)", gh.calls.length, gh.calls.length / days, per_day.max || 0)
puts "Without the 3-minute debounce it would have been #{relevant} syncs."
