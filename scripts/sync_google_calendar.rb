#!/usr/bin/env ruby
# frozen_string_literal: true

# ==============================================================================
# Google Calendar Mirror: Planning Center Calendar → shared Google calendar
# ==============================================================================
#
# Purpose:
#   Planning Center Calendar is the ONE place events are edited. This script
#   makes the church's shared Google calendar ("River of Life-Henry Master",
#   already on ~25 people's phones) an exact, read-only copy of it, so nobody
#   has to enter an event twice and nobody has to re-subscribe.
#
# Why not just subscribe to Planning Center's iCal feed in Google?
#   - Everyone would have to remove the old calendar and add a new one.
#   - Google refreshes "From URL" calendars on its own schedule (hours, up to
#     a day; it cannot be forced), so changes show up late.
#   Writing into the existing calendar through the Google Calendar API keeps
#   the same calendar on every phone and updates it within minutes.
#
# When it runs:
#   As a step of .github/workflows/daily-sync.yml, i.e. every 6 hours AND a
#   few minutes after any Planning Center Calendar change (the webhooks
#   stack's ChangeWatch polls Calendar every 5 minutes and dispatches the
#   sync, see webhooks/README.md).
#
# What is copied (see Rules below; all in CONFIG):
#   - Calendar instances (each date of an event) that are approved and not
#     canceled, from the River of Life and Regular Services calendars
#     (Reminders, 714, is left out), from yesterday through ~13 months out.
#   - Optionally only events published to Church Center (CONFIG[:published_only]).
#   - One Google event per instance, with a fixed id "pco<instance id>", so a
#     rerun never duplicates anything and edits update in place.
#   - Title, time (or all day), location, the Planning Center summary and a
#     Church Center link. Nobody is invited; nobody gets an email.
#
# What happens to events that are NOT from Planning Center ("foreign"):
#   Normal runs:  left alone unless GOOGLE_CALENDAR_STRICT=true, which deletes
#                 foreign events from today onward (each one is printed as
#                 JSON first, so the workflow log is the backup).
#   Cutover run (GOOGLE_CALENDAR_CUTOVER=true), once, to hand the calendar
#   over to Planning Center:
#     - single foreign events from today onward → deleted
#     - foreign repeating series that started before today → ended yesterday
#       (RRULE UNTIL), so past history stays and the future comes from PCO
#     - foreign repeating series that start today or later → deleted
#     - anything in the past → untouched
#
# Safety:
#   - Dry run is the default. Nothing is written unless GOOGLE_CALENDAR_SYNC=live.
#   - Without Google credentials the script only prints the plan (or skips).
#   - A run that would delete more than CONFIG[:max_deletes] events stops,
#     unless it is the cutover run.
#   - Events the mirror owns carry extendedProperties.private.pco_instance and
#     a content hash, so unchanged events are not rewritten.
#
# Environment:
#   ROL_PLANNING_CENTER_CLIENT_ID / ROL_PLANNING_CENTER_SECRET  (PCO PAT)
#   GOOGLE_CALENDAR_ID          target calendar (default CONFIG[:calendar_id])
#   GOOGLE_ACCESS_TOKEN         OAuth access token (e.g. from
#                               google-github-actions/auth, keyless), or
#   GOOGLE_SERVICE_ACCOUNT_JSON a service account key (JSON text)
#   GOOGLE_CALENDAR_SYNC        "live" to write; anything else = dry run
#   GOOGLE_CALENDAR_CUTOVER     "true" for the one-time hand-over
#   GOOGLE_CALENDAR_STRICT      "true" to delete foreign events on normal runs
#   GOOGLE_EVENTS_FIXTURE       (testing) JSONL of Google events instead of the API
#   PCO_INSTANCES_FIXTURE       (testing) JSON {instances, events} instead of the API
#
# Usage:
#   ruby sync_google_calendar.rb                 # dry run, prints the plan
#   GOOGLE_CALENDAR_SYNC=live ruby sync_google_calendar.rb
# ==============================================================================

require "json"
require "net/http"
require "uri"
require "time"
require "digest"
require "openssl"
require "base64"

module GoogleCalendarMirror
  CONFIG = {
    calendar_id: "a60d21e86189f053c61a69468322da053bef05513e6ca9c94473847de0aa22b1@group.calendar.google.com",
    time_zone: "America/Chicago",
    # PCO calendars to copy: 137221 River of Life, 954 Regular Services.
    # 714 Reminders (Season of Giving, Peanut Brittle For Sale...) is left out.
    calendar_ids: %w[137221 954],
    published_only: ENV.fetch("GOOGLE_CALENDAR_PUBLISHED_ONLY", "false") == "true",
    days_back: 1,
    days_ahead: 400,
    church_center: "https://rolhenry.churchcenter.com",
    # A normal run deleting more than this stops (protects against a PCO outage
    # returning an empty list). The cutover run is exempt.
    max_deletes: 40,
    id_prefix: "pco"
  }.freeze

  module_function

  # ----------------------------------------------------------------------------
  # Planning Center → desired Google events
  # ----------------------------------------------------------------------------

  # @param instances [Array<Hash>] PCO CalendarInstance resources
  # @param events [Hash{String=>Hash}] included Event resources by id
  # @param config [Hash]
  # @return [Hash{String=>Hash}] Google event id → event body
  def desired_events(instances, events, config = CONFIG)
    instances.each_with_object({}) do |inst, out|
      a = inst["attributes"]
      ev = events[inst.dig("relationships", "event", "data", "id")] || {}
      cal = ev.dig("relationships", "calendar", "data", "id")
      next unless config[:calendar_ids].include?(cal)
      next unless a["status"] == "approved" && a["canceled_at"].nil?
      next if config[:published_only] && !a["event_visible_in_church_center"]

      body = google_body(inst, ev, config)
      out[body["id"]] = body
    end
  end

  # One Google event for one PCO instance.
  def google_body(inst, ev, config = CONFIG)
    a = inst["attributes"]
    tz = config[:time_zone]
    times =
      if a["all_day_event"]
        # PCO: local midnight → 23:59:59 on the last day. Google: end date is exclusive.
        { "start" => { "date" => local_date(a["starts_at"]) },
          "end" => { "date" => (Date.parse(local_date(a["ends_at"])) + 1).iso8601 } }
      else
        { "start" => { "dateTime" => a["starts_at"], "timeZone" => tz },
          "end" => { "dateTime" => a["ends_at"], "timeZone" => tz } }
      end

    summary_text = (ev.dig("attributes", "summary") || a["event_summary"]).to_s.strip
    link = a["event_visible_in_church_center"] ? "#{config[:church_center]}/calendar/event/#{inst['id']}" : nil
    description = [summary_text, link && "Details: #{link}",
                   "From the church's Planning Center calendar. Changes made here in Google are overwritten."]
                  .reject { |s| s.nil? || s.empty? }.join("\n\n")

    body = {
      "id" => "#{config[:id_prefix]}#{inst['id']}",
      "summary" => a["name"].to_s.strip,
      "location" => a["location"].to_s.strip,
      "description" => description,
      "transparency" => a["all_day_event"] ? "transparent" : "opaque",
      "status" => "confirmed"
    }.merge(times)
    body["extendedProperties"] = { "private" => {
      "source" => "pco", "pco_instance" => inst["id"], "pco_event" => ev["id"].to_s,
      "hash" => content_hash(body)
    } }
    body
  end

  def content_hash(body)
    Digest::SHA256.hexdigest(JSON.generate(body.slice("summary", "location", "description", "start", "end", "transparency")))[0, 16]
  end

  def local_date(iso)
    Time.parse(iso).getlocal(central_offset(Time.parse(iso))).to_date.iso8601
  end

  # Central Time offset at a moment (DST: 2nd Sunday of March → 1st Sunday of November).
  def central_offset(t)
    t = t.utc
    y = t.year
    dst_start = Time.utc(y, 3, 8 + (7 - Time.utc(y, 3, 8).wday) % 7, 8)
    dst_end = Time.utc(y, 11, 1 + (7 - Time.utc(y, 11, 1).wday) % 7, 7)
    t >= dst_start && t < dst_end ? "-05:00" : "-06:00"
  end

  # ----------------------------------------------------------------------------
  # The plan: compare desired vs current Google events
  # ----------------------------------------------------------------------------

  # @param desired [Hash{String=>Hash}] from #desired_events
  # @param current [Array<Hash>] Google events (singleEvents=false, showDeleted=true)
  # @param cutoff [String] YYYY-MM-DD, local "today": foreign events before it are history
  # @param cutover [Boolean], strict [Boolean]
  # @return [Hash] { insert:, update:, restore:, delete_owned:, delete_foreign:, trim_series:, keep: }
  def plan(desired, current, cutoff:, window_start:, cutover: false, strict: false, prefix: CONFIG[:id_prefix])
    by_id = current.to_h { |e| [e["id"], e] }
    result = Hash.new { |h, k| h[k] = [] }

    desired.each do |id, body|
      have = by_id[id]
      if have.nil?
        result[:insert] << body
      elsif have["status"] == "cancelled"
        result[:restore] << body # same id was deleted before: update brings it back
      elsif have.dig("extendedProperties", "private", "hash") != body.dig("extendedProperties", "private", "hash")
        result[:update] << body
      else
        result[:keep] << id
      end
    end

    current.each do |e|
      next if e["status"] == "cancelled" || desired.key?(e["id"])
      start = event_date(e["start"])
      if owned?(e, prefix)
        # A PCO instance that is gone (deleted, canceled, unpublished, moved out of
        # the copied calendars). Past ones are history: leave them.
        result[:delete_owned] << e if start && start >= window_start
        next
      end
      next unless cutover || strict

      if e["recurrence"] && !e["recurringEventId"]
        if start && start < cutoff
          result[:trim_series] << e if cutover && series_continues?(e, cutoff)
        else
          result[:delete_foreign] << e
        end
      elsif start && start >= cutoff
        result[:delete_foreign] << e
      end
    end
    result
  end

  def owned?(e, prefix = CONFIG[:id_prefix])
    e.dig("extendedProperties", "private", "source") == "pco" || e["id"].to_s.match?(/\A#{prefix}\d+\z/)
  end

  # @return [String, nil] YYYY-MM-DD (local for dateTime)
  def event_date(start)
    return nil unless start
    return start["date"] if start["date"]
    t = Time.parse(start["dateTime"])
    t.getlocal(central_offset(t)).to_date.iso8601
  end

  # Does a repeating series still have dates on/after cutoff?
  def series_continues?(e, cutoff)
    rule = Array(e["recurrence"]).find { |r| r.start_with?("RRULE:") }
    return false unless rule
    until_m = rule[/UNTIL=(\d{8})/, 1]
    return true unless until_m
    Date.strptime(until_m, "%Y%m%d").iso8601 >= cutoff
  end

  # RRULE lines ended the day before cutoff (UNTIL in UTC, end of that local day).
  def trimmed_recurrence(e, cutoff)
    last_day = Date.parse(cutoff) - 1
    until_value =
      if e.dig("start", "date")
        last_day.strftime("%Y%m%d")
      else
        Time.new(last_day.year, last_day.month, last_day.day, 23, 59, 59, central_offset(Time.parse(cutoff))).utc.strftime("%Y%m%dT%H%M%SZ")
      end
    Array(e["recurrence"]).map do |r|
      next r unless r.start_with?("RRULE:")
      parts = r.sub("RRULE:", "").split(";").reject { |p| p.start_with?("UNTIL=", "COUNT=") }
      "RRULE:#{(parts + ["UNTIL=#{until_value}"]).join(';')}"
    end
  end

  # ----------------------------------------------------------------------------
  # Planning Center API
  # ----------------------------------------------------------------------------

  def fetch_pco(from:, to:)
    if (fx = ENV["PCO_INSTANCES_FIXTURE"]) && !fx.empty?
      d = JSON.parse(File.read(fx))
      return [d["instances"], d["events"]]
    end
    instances = []
    events = {}
    url = "https://api.planningcenteronline.com/calendar/v2/calendar_instances?include=event&per_page=100&order=starts_at" \
          "&where%5Bstarts_at%5D%5Bgte%5D=#{from}&where%5Bstarts_at%5D%5Blte%5D=#{to}"
    while url
      j = http_json(:get, url, basic: [ENV.fetch("ROL_PLANNING_CENTER_CLIENT_ID"), ENV.fetch("ROL_PLANNING_CENTER_SECRET")])
      instances.concat(j["data"])
      (j["included"] || []).each { |e| events[e["id"]] = e if e["type"] == "Event" }
      url = j.dig("links", "next")
    end
    [instances, events]
  end

  # ----------------------------------------------------------------------------
  # Google Calendar API
  # ----------------------------------------------------------------------------

  GOOGLE = "https://www.googleapis.com/calendar/v3"

  def google_token
    return ENV["GOOGLE_ACCESS_TOKEN"] if ENV["GOOGLE_ACCESS_TOKEN"].to_s != ""
    json = ENV["GOOGLE_SERVICE_ACCOUNT_JSON"].to_s
    return nil if json.empty?
    sa = JSON.parse(json)
    now = Time.now.to_i
    b64 = ->(s) { Base64.urlsafe_encode64(s, padding: false) }
    header = b64.(JSON.generate({ alg: "RS256", typ: "JWT" }))
    claims = b64.(JSON.generate({ iss: sa["client_email"], scope: "https://www.googleapis.com/auth/calendar.events",
                                  aud: "https://oauth2.googleapis.com/token", iat: now, exp: now + 3600 }))
    sig = b64.(OpenSSL::PKey::RSA.new(sa["private_key"]).sign("SHA256", "#{header}.#{claims}"))
    res = Net::HTTP.post_form(URI("https://oauth2.googleapis.com/token"),
                              grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: "#{header}.#{claims}.#{sig}")
    raise "Google token: #{res.code} #{res.body[0, 200]}" unless res.is_a?(Net::HTTPSuccess)
    JSON.parse(res.body)["access_token"]
  end

  def fetch_google(token, calendar_id)
    if (fx = ENV["GOOGLE_EVENTS_FIXTURE"]) && !fx.empty?
      return File.readlines(fx).map { |l| JSON.parse(l) }
    end
    items = []
    page = nil
    loop do
      q = "singleEvents=false&showDeleted=true&maxResults=2500#{page ? "&pageToken=#{URI.encode_www_form_component(page)}" : ''}"
      j = http_json(:get, "#{GOOGLE}/calendars/#{URI.encode_www_form_component(calendar_id)}/events?#{q}", bearer: token)
      items.concat(j["items"] || [])
      page = j["nextPageToken"]
      break unless page
    end
    items
  end

  def http_json(verb, url, body: nil, bearer: nil, basic: nil, tries: 6)
    uri = URI(url)
    klass = { get: Net::HTTP::Get, post: Net::HTTP::Post, put: Net::HTTP::Put, patch: Net::HTTP::Patch, delete: Net::HTTP::Delete }[verb]
    attempt = 0
    begin
      attempt += 1
      req = klass.new(uri)
      req["Authorization"] = "Bearer #{bearer}" if bearer
      req.basic_auth(*basic) if basic
      req["Accept"] = "application/json"
      req["User-Agent"] = "rol-website google-calendar-mirror"
      if body
        req["Content-Type"] = "application/json"
        req.body = JSON.generate(body)
      end
      res = Net::HTTP.start(uri.host, uri.port, use_ssl: true, open_timeout: 10, read_timeout: 30) { |h| h.request(req) }
      code = res.code.to_i
      retryable = code == 429 || code >= 500 || (code == 403 && res.body.to_s.match?(/rateLimitExceeded|userRateLimitExceeded/))
      if retryable && attempt < tries
        wait = (res["Retry-After"] || (2**attempt)).to_i
        sleep [wait, 30].min
        raise :retry.to_s
      end
      raise "#{verb.upcase} #{uri.path} → #{code} #{res.body.to_s[0, 300]}" unless code.between?(200, 299)
      res.body.to_s.empty? ? {} : JSON.parse(res.body)
    rescue RuntimeError => e
      retry if e.message == "retry"
      raise
    end
  end

  # ----------------------------------------------------------------------------
  # Run
  # ----------------------------------------------------------------------------

  def run(env = ENV, out: $stdout)
    live = env["GOOGLE_CALENDAR_SYNC"] == "live"
    cutover = env["GOOGLE_CALENDAR_CUTOVER"] == "true"
    strict = env["GOOGLE_CALENDAR_STRICT"] == "true"
    calendar_id = env["GOOGLE_CALENDAR_ID"].to_s.empty? ? CONFIG[:calendar_id] : env["GOOGLE_CALENDAR_ID"]

    now = Time.now.utc
    today = now.getlocal(central_offset(now)).to_date
    cutoff = today.iso8601
    window_start = (today - CONFIG[:days_back]).iso8601

    token = google_token
    if token.nil? && env["GOOGLE_EVENTS_FIXTURE"].to_s.empty?
      out.puts "Google Calendar mirror: no Google credentials configured, skipping."
      return 0
    end

    instances, events = fetch_pco(from: "#{window_start}T00:00:00Z", to: (today + CONFIG[:days_ahead]).iso8601 + "T00:00:00Z")
    raise "Planning Center returned no calendar instances; refusing to mirror an empty calendar" if instances.empty?

    desired = desired_events(instances, events)
    current = fetch_google(token, calendar_id)
    actions = plan(desired, current, cutoff: cutoff, window_start: window_start, cutover: cutover, strict: strict)

    out.puts "Google Calendar mirror (#{live ? 'LIVE' : 'dry run'}#{cutover ? ', CUTOVER' : ''}#{strict ? ', strict' : ''})"
    out.puts "  PCO instances: #{instances.size} → #{desired.size} to mirror; Google events now: #{current.count { |e| e['status'] != 'cancelled' }}"
    %i[insert restore update keep delete_owned delete_foreign trim_series].each do |k|
      out.puts "  #{k}: #{actions[k].size}"
    end
    (actions[:delete_foreign] + actions[:trim_series]).each do |e|
      out.puts "  #{actions[:trim_series].include?(e) ? 'END SERIES' : 'DELETE'} #{event_date(e['start'])} #{e['summary']} | BACKUP #{JSON.generate(e)}"
    end
    actions[:delete_owned].each { |e| out.puts "  REMOVE (gone from PCO) #{event_date(e['start'])} #{e['summary']}" }

    deletes = actions[:delete_owned].size + actions[:delete_foreign].size
    if deletes > CONFIG[:max_deletes] && !cutover
      out.puts "ERROR: Google Calendar mirror would delete #{deletes} events (limit #{CONFIG[:max_deletes]}); stopping. Run the cutover or check Planning Center."
      return 1
    end
    return 0 unless live

    base = "#{GOOGLE}/calendars/#{URI.encode_www_form_component(calendar_id)}/events"
    errors = 0
    apply = lambda do |label, &blk|
      blk.call
    rescue => e
      errors += 1
      out.puts "ERROR: Google Calendar mirror #{label}: #{e.message}"
    end
    actions[:insert].each do |b|
      apply.("insert #{b['id']}") do
        http_json(:post, "#{base}?sendUpdates=none", body: b, bearer: token)
      rescue RuntimeError => e
        raise unless e.message.include?("→ 409")
        http_json(:put, "#{base}/#{b['id']}?sendUpdates=none", body: b, bearer: token) # tombstone: bring back
      end
    end
    (actions[:restore] + actions[:update]).each { |b| apply.("update #{b['id']}") { http_json(:put, "#{base}/#{b['id']}?sendUpdates=none", body: b, bearer: token) } }
    (actions[:delete_owned] + actions[:delete_foreign]).each do |e|
      apply.("delete #{e['id']}") do
        http_json(:delete, "#{base}/#{URI.encode_www_form_component(e['id'])}?sendUpdates=none", bearer: token)
      rescue RuntimeError => err
        raise unless err.message.match?(/→ (404|410)/)
      end
    end
    actions[:trim_series].each do |e|
      apply.("end series #{e['id']}") do
        http_json(:patch, "#{base}/#{URI.encode_www_form_component(e['id'])}?sendUpdates=none",
                  body: { "recurrence" => trimmed_recurrence(e, cutoff) }, bearer: token)
      end
    end
    out.puts "  applied (#{errors} error(s))"
    errors.zero? ? 0 : 1
  end
end

exit(GoogleCalendarMirror.run) if $PROGRAM_NAME == __FILE__
