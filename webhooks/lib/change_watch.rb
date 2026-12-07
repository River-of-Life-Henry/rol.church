# frozen_string_literal: true

# ==============================================================================
# Change Watch: detect website changes that have NO webhook
# ==============================================================================
#
# Runs every 5 minutes (EventBridge schedule → handler.poll). Planning Center
# has no webhooks for Calendar events or Services Media, and those feed the
# website's events, hello bar and home hero photos, so they are polled here
# with a few tiny API calls:
#
#   Calendar events   events?where[updated_at][gt]=<cursor>          (any event edit:
#                     name, featured, image, description, visibility, approval)
#   Calendar times    event_instances?where[updated_at][gt]=<cursor>  (date/time/location
#                     &where[starts_at][lte]=<now + 13 weeks>          edits; instances past
#                                                                     the site's 12-week window
#                                                                     are ignored, so PCO's nightly
#                                                                     extension of repeating events
#                                                                     doesn't count)
#   Deletions         total_count of events and of upcoming instances (a deleted
#                     event/instance has no updated_at, but the count drops)
#   Hero photos       services media attachments: ids + updated_at fingerprint
#
# Each check compares with the last result stored in DynamoDB (item
# id = "watch"); any difference enqueues ONE "pco" signal into SyncQueue,
# which debounces it with the webhooks. The first run only records a
# baseline. Every Planning Center call is a GET with per_page ≤ 25.
#
# Not seen by any signal (the 6-hourly schedule still catches them): adding
# a tag to an event or connecting it to a group without editing the event.
#
# Also, about once an hour:
#   - SyncQueue#flush_stale (a burst whose checks were lost is still synced)
#   - GithubTrigger.ensure_workflow_enabled (GitHub disables scheduled
#     workflows in public repos after 60 days without commits; that silently
#     stopped all syncs Aug–Dec 2026)
#
# Load: 5 Planning Center GETs per run, ~1,440/day; PCO allows 100 per 20 s.
# Overnight (11 PM–5 AM Central) it runs every 15 minutes instead of 5.
# ==============================================================================

require "net/http"
require "uri"
require "json"
require "time"
require "digest"

class ChangeWatch
  PCO = "https://api.planningcenteronline.com"
  WATCH_KEY = "watch"
  # The site lists events up to 12 weeks out; a week of slack
  HORIZON_DAYS = 13 * 7

  # @param dynamodb [Aws::DynamoDB::Client]
  # @param queue [SyncQueue]
  # @param pco_get [#call] (path) → parsed JSON; injectable for tests
  # @param table [String]
  # @param media_id [String, nil] PCO Services media holding the hero photos
  # @param now [Time]
  def initialize(dynamodb:, queue:, pco_get: method(:pco_get), table: ENV["SYNC_STATE_TABLE"],
                 media_id: ENV["PCO_WEBSITE_HERO_MEDIA_ID"], now: Time.now.utc)
    @db = dynamodb
    @queue = queue
    @pco_get = pco_get
    @table = table
    @media_id = media_id.to_s.strip
    @now = now
  end

  # Skip runs overnight so it polls every 15 min 11 PM–5 AM Central.
  #
  # @return [Boolean]
  def due?
    central = @now.getlocal(central_offset)
    return true unless central.hour >= 23 || central.hour < 5
    (central.min % 15) < 5
  end

  # Run every check once.
  #
  # @return [Hash] { changed: [names], baseline: Boolean, errors: [String] }
  def run
    previous = @db.get_item(table_name: @table, key: { "id" => WATCH_KEY }, consistent_read: true).item || {}
    baseline = previous.empty?
    current = { "id" => WATCH_KEY, "checked_at" => @now.iso8601 }
    changed = []
    errors = []

    checks.each do |name, check|
      value = check.call(previous[name])
      current[name] = value
      changed << name if !baseline && previous.key?(name) && previous[name] != value
    rescue => e
      # Keep the old value so one failing check neither triggers nor forgets
      current[name] = previous[name] if previous.key?(name)
      errors << "#{name}: #{e.message}"
    end

    @db.put_item(table_name: @table, item: current.compact)
    @queue.enqueue(source: "pco", reason: "poll: #{changed.join(', ')}") if changed.any?
    { changed: changed, baseline: baseline, errors: errors }
  end

  private

  # name => lambda(previous value) → new value (a String or Integer)
  def checks
    horizon = (@now + HORIZON_DAYS * 86_400).iso8601
    list = {
      # Cursor style: the value is the newest updated_at seen. A change moves it.
      "calendar_events_cursor" => ->(prev) {
        cursor_check("/calendar/v2/events", prev, extra: "")
      },
      "calendar_instances_cursor" => ->(prev) {
        cursor_check("/calendar/v2/event_instances", prev,
                     extra: "&order=-updated_at&where[starts_at][lte]=#{horizon}")
      },
      "calendar_events_count" => ->(_) {
        count("/calendar/v2/events?per_page=1")
      },
      "calendar_upcoming_count" => ->(_) {
        count("/calendar/v2/event_instances?per_page=1&filter=future&where[starts_at][lte]=#{horizon}")
      }
    }
    unless @media_id.empty?
      list["hero_media_fingerprint"] = ->(_) {
        data = @pco_get.call("/services/v2/media/#{@media_id}/attachments?per_page=100")["data"] || []
        Digest::SHA256.hexdigest(data.map { |a| "#{a['id']}:#{a.dig('attributes', 'updated_at')}" }.sort.join("|"))[0, 16]
      }
    end
    list
  end

  # Newest updated_at after the previous cursor (or the previous cursor).
  def cursor_check(path, prev, extra:)
    since = prev || (@now - 86_400).iso8601
    q = "#{path}?per_page=25&where[updated_at][gt]=#{since}#{extra}"
    data = @pco_get.call(q)["data"] || []
    newest = data.map { |r| r.dig("attributes", "updated_at") }.compact.max
    newest && newest > since ? newest : since
  end

  def count(path)
    @pco_get.call(path).dig("meta", "total_count").to_i
  end

  def pco_get(path)
    uri = URI("#{PCO}#{path.gsub('[', '%5B').gsub(']', '%5D')}")
    req = Net::HTTP::Get.new(uri)
    req.basic_auth(ENV.fetch("ROL_PLANNING_CENTER_CLIENT_ID"), ENV.fetch("ROL_PLANNING_CENTER_SECRET"))
    req["Accept"] = "application/json"
    req["User-Agent"] = "rol-webhooks change-watch"
    res = Net::HTTP.start(uri.hostname, uri.port, use_ssl: true, open_timeout: 5, read_timeout: 15) { |h| h.request(req) }
    raise "PCO #{res.code} for #{uri.path}" unless res.is_a?(Net::HTTPSuccess)
    JSON.parse(res.body)
  end

  def central_offset
    # Central Time: CDT (-05:00) from the 2nd Sunday of March to the 1st Sunday of November
    y = @now.year
    dst_start = Time.utc(y, 3, 8 + (7 - Time.utc(y, 3, 8).wday) % 7, 8)
    dst_end = Time.utc(y, 11, 1 + (7 - Time.utc(y, 11, 1).wday) % 7, 7)
    @now >= dst_start && @now < dst_end ? "-05:00" : "-06:00"
  end
end
