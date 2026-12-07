#!/usr/bin/env ruby
# frozen_string_literal: true

# ==============================================================================
# Google Calendar Mirror: Planning Center iCal feed → shared Google calendar
# ==============================================================================
#
# Purpose:
#   Planning Center Calendar is the ONE place events are edited. This script
#   makes the church's shared Google calendar ("River of Life-Henry Master",
#   already on ~25 people's phones) an EXACT copy of Planning Center's
#   "River of Life" iCal feed: same events, titles, times, all-day dates,
#   locations, descriptions and links. No rules or filters of our own: what
#   the feed has, Google has; what the feed doesn't have, Google doesn't.
#
# Why copy the feed instead of subscribing to it in Google?
#   Subscribing means everyone removes the old calendar and adds a new one,
#   and Google refreshes subscribed calendars on its own schedule (hours, up to
#   a day, can't be forced). Writing into the existing calendar keeps the same
#   calendar on every phone and updates it minutes after a Planning Center
#   change.
#
# When it runs:
#   .github/workflows/calendar-mirror.yml on GitHub's servers (keyless Google
#   sign-in as a robot account that can only edit calendars shared with it).
#   Being validated on a test calendar ("ROL Mirror Test"); not scheduled yet.
#
# What "exact copy" means here:
#   The feed holds one VEVENT per date (no repeat rules), from the 1st of the
#   previous month onward. From that day on ("the window"):
#     - every feed event exists in Google (Google id derived from its UID, so
#       reruns never duplicate and edits update in place)
#     - every other Google event is removed: single events are deleted,
#       repeating series that began before the window are ended the day before
#       it (their older history stays), series that begin inside it are deleted
#   Before the window nothing is touched (the feed no longer lists those
#   dates, so the old history stays as it was).
#   Nobody is invited and nobody gets an email (sendUpdates=none).
#
# Safety:
#   - Dry run is the default: nothing is written unless GOOGLE_CALENDAR_SYNC=live.
#   - No Google credentials → prints "skipping" and exits 0.
#   - An empty or unreadable feed stops the run (never mirrors "nothing").
#   - A run that would delete/end more than MAX_REMOVALS events stops unless
#     GOOGLE_CALENDAR_ALLOW_BULK=true (used once, for the first hand-over).
#   - Every removed event is printed as JSON first: the run log is the backup.
#
# Environment:
#   PCO_ICAL_FEED_URL           the Planning Center feed (secret; webcal:// ok)
#   GOOGLE_CALENDAR_ID          target calendar (default CALENDAR_ID below)
#   GOOGLE_ACCESS_TOKEN         OAuth token (google-github-actions/auth, keyless), or
#   GOOGLE_SERVICE_ACCOUNT_JSON service account key JSON (fallback)
#   GOOGLE_CALENDAR_SYNC        "live" to write
#   GOOGLE_CALENDAR_ALLOW_BULK  "true" to allow a large first hand-over
#   ICAL_FIXTURE / GOOGLE_EVENTS_FIXTURE  (testing) local files instead of HTTP
#
# Usage:
#   ruby sync_google_calendar.rb                         # dry run: prints the plan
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
  CALENDAR_ID = "a60d21e86189f053c61a69468322da053bef05513e6ca9c94473847de0aa22b1@group.calendar.google.com"
  TIME_ZONE = "America/Chicago"
  MAX_REMOVALS = 40
  ID_PREFIX = "pco"
  GOOGLE = "https://www.googleapis.com/calendar/v3"

  module_function

  # ----------------------------------------------------------------------------
  # iCal feed → Google event bodies
  # ----------------------------------------------------------------------------

  # Parse VEVENTs (RFC 5545 line unfolding + text unescaping). Only what the
  # Planning Center feed uses: SUMMARY, DESCRIPTION, LOCATION, URL, UID,
  # DTSTART/DTEND as DATE or local DATE-TIME with TZID.
  #
  # @return [Array<Hash>] { "UID"=>..., "DTSTART"=>{value:, date:, tzid:}, ... }
  def parse_ics(text)
    lines = text.gsub("\r\n", "\n").gsub(/\n[ \t]/, "").split("\n")
    events = []
    cur = nil
    lines.each do |line|
      case line
      when "BEGIN:VEVENT" then cur = {}
      when "END:VEVENT" then (events << cur) && (cur = nil)
      else
        next unless cur
        head, value = line.split(":", 2)
        next unless value
        name, *params = head.split(";")
        p = params.to_h { |kv| kv.split("=", 2) }
        if %w[DTSTART DTEND].include?(name)
          cur[name] = { value: value, date: p["VALUE"] == "DATE" || value.match?(/\A\d{8}\z/), tzid: p["TZID"] }
        else
          cur[name] = unescape(value)
        end
      end
    end
    events
  end

  def unescape(v)
    v.gsub(/\\([nN,;\\])/) { Regexp.last_match(1).casecmp?("n") ? "\n" : Regexp.last_match(1) }
  end

  # Google event id for an iCal UID: base32hex-safe and stable.
  def google_id(uid)
    "#{ID_PREFIX}#{Digest::SHA1.hexdigest(uid)[0, 32]}"
  end

  # @return [Hash{String=>Hash}] Google id → event body
  def desired_events(vevents)
    vevents.each_with_object({}) do |v, out|
      next unless v["UID"] && v["DTSTART"]
      body = {
        "id" => google_id(v["UID"]),
        "summary" => v["SUMMARY"].to_s,
        "description" => v["DESCRIPTION"].to_s,
        "location" => v["LOCATION"].to_s,
        "start" => g_time(v["DTSTART"]),
        "end" => g_time(v["DTEND"] || v["DTSTART"]),
        "status" => "confirmed"
      }
      body["source"] = { "title" => "Planning Center", "url" => v["URL"] } if v["URL"].to_s.start_with?("http")
      body["extendedProperties"] = { "private" => { "source" => "pco-ical", "uid" => v["UID"], "hash" => content_hash(body) } }
      out[body["id"]] = body
    end
  end

  def g_time(t)
    v = t[:value]
    return { "date" => "#{v[0, 4]}-#{v[4, 2]}-#{v[6, 2]}" } if t[:date]
    iso = "#{v[0, 4]}-#{v[4, 2]}-#{v[6, 2]}T#{v[9, 2]}:#{v[11, 2]}:#{v[13, 2]}"
    return { "dateTime" => "#{iso}Z" } if v.end_with?("Z")
    { "dateTime" => iso, "timeZone" => t[:tzid] || TIME_ZONE }
  end

  # Does the event in Google show exactly what the feed says? Compares what is
  # really in the event (not a note of what we last wrote), so an edit made by
  # hand in Google is put back on the next run.
  #
  # @param have [Hash] event as Google returns it
  # @param body [Hash] event as desired_events builds it
  # @return [Boolean]
  def same_content?(have, body)
    %w[summary description location].all? { |f| have[f].to_s == body[f].to_s } &&
      same_time?(have["start"], body["start"]) && same_time?(have["end"], body["end"]) &&
      have.dig("source", "url") == body.dig("source", "url") &&
      Array(have["attendees"]).empty? && have["recurrence"].nil?
  end

  # @param have [Hash, nil] Google start/end ({"date"} or {"dateTime" with offset})
  # @param want [Hash] desired start/end (local dateTime + timeZone, or date)
  # @return [Boolean]
  def same_time?(have, want)
    return false unless have
    return have["date"] == want["date"] if want["date"]
    return false unless have["dateTime"]
    w = want["dateTime"]
    w += central_offset(Time.parse("#{w}Z")) unless w.end_with?("Z")
    Time.parse(have["dateTime"]) == Time.parse(w)
  end

  def content_hash(body)
    Digest::SHA256.hexdigest(JSON.generate(body.slice("summary", "description", "location", "start", "end", "source")))[0, 16]
  end

  # ----------------------------------------------------------------------------
  # The plan
  # ----------------------------------------------------------------------------

  # @param desired [Hash{String=>Hash}]
  # @param current [Array<Hash>] Google events (singleEvents=false, showDeleted=true)
  # @param window_start [String] YYYY-MM-DD, the feed's first date
  # @return [Hash] :insert, :restore, :update, :keep, :delete, :end_series
  def plan(desired, current, window_start:)
    by_id = current.to_h { |e| [e["id"], e] }
    r = Hash.new { |h, k| h[k] = [] }

    desired.each do |id, body|
      have = by_id[id]
      if have.nil? then r[:insert] << body
      elsif have["status"] == "cancelled" then r[:restore] << body
      elsif !same_content?(have, body)
        r[:update] << body
      else r[:keep] << id
      end
    end

    current.each do |e|
      next if e["status"] == "cancelled" || desired.key?(e["id"])
      start = event_date(e["start"])
      next unless start
      if e["recurrence"] && !e["recurringEventId"]
        if start < window_start
          r[:end_series] << e if series_continues?(e, window_start)
        else
          r[:delete] << e
        end
      elsif start >= window_start
        r[:delete] << e
      end
    end
    r
  end

  # The feed lists past events back to the 1st of the previous month (Planning
  # Center's rule; a few long events, e.g. year-long reminders, start earlier
  # and are still copied). The mirror owns the calendar from that day on.
  #
  # @return [String] YYYY-MM-DD
  def window_start_for(now)
    today = now.getlocal(central_offset(now)).to_date
    (Date.new(today.year, today.month, 1) << 1).iso8601
  end

  # @return [String, nil] YYYY-MM-DD in Central time
  def event_date(start)
    return nil unless start
    return start["date"] if start["date"]
    t = Time.parse(start["dateTime"])
    t.getlocal(central_offset(t)).to_date.iso8601
  end

  def central_offset(t)
    t = t.utc
    y = t.year
    dst_start = Time.utc(y, 3, 8 + (7 - Time.utc(y, 3, 8).wday) % 7, 8)
    dst_end = Time.utc(y, 11, 1 + (7 - Time.utc(y, 11, 1).wday) % 7, 7)
    t >= dst_start && t < dst_end ? "-05:00" : "-06:00"
  end

  def series_continues?(e, from)
    rule = Array(e["recurrence"]).find { |r| r.start_with?("RRULE:") }
    return false unless rule
    until_m = rule[/UNTIL=(\d{8})/, 1]
    return true unless until_m
    Date.strptime(until_m, "%Y%m%d").iso8601 >= from
  end

  # The series' RRULE ended the day before `from` (local end of day, in UTC).
  def trimmed_recurrence(e, from)
    last_day = Date.parse(from) - 1
    until_value =
      if e.dig("start", "date")
        last_day.strftime("%Y%m%d")
      else
        Time.new(last_day.year, last_day.month, last_day.day, 23, 59, 59, central_offset(Time.parse(from))).utc.strftime("%Y%m%dT%H%M%SZ")
      end
    Array(e["recurrence"]).map do |r|
      next r unless r.start_with?("RRULE:")
      parts = r.sub("RRULE:", "").split(";").reject { |x| x.start_with?("UNTIL=", "COUNT=") }
      "RRULE:#{(parts + ["UNTIL=#{until_value}"]).join(';')}"
    end
  end

  # ----------------------------------------------------------------------------
  # HTTP
  # ----------------------------------------------------------------------------

  def fetch_feed(url)
    return File.read(ENV["ICAL_FIXTURE"]) if ENV["ICAL_FIXTURE"].to_s != ""
    uri = URI(url.sub(%r{\Awebcal://}, "https://"))
    res = Net::HTTP.start(uri.host, uri.port, use_ssl: true, open_timeout: 10, read_timeout: 60) do |h|
      h.request(Net::HTTP::Get.new(uri, "User-Agent" => "rol-website google-calendar-mirror"))
    end
    raise "iCal feed: HTTP #{res.code}" unless res.is_a?(Net::HTTPSuccess)
    res.body.force_encoding("UTF-8")
  end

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
    if ENV["GOOGLE_EVENTS_FIXTURE"].to_s != ""
      return File.readlines(ENV["GOOGLE_EVENTS_FIXTURE"]).map { |l| JSON.parse(l) }
    end
    items = []
    page = nil
    loop do
      q = "singleEvents=false&showDeleted=true&maxResults=2500#{page ? "&pageToken=#{URI.encode_www_form_component(page)}" : ''}"
      j = google(:get, "#{events_url(calendar_id)}?#{q}", token)
      items.concat(j["items"] || [])
      page = j["nextPageToken"]
      break unless page
    end
    items
  end

  def events_url(calendar_id)
    "#{GOOGLE}/calendars/#{URI.encode_www_form_component(calendar_id)}/events"
  end

  class HttpError < StandardError
    attr_reader :code

    def initialize(code, msg)
      @code = code
      super(msg)
    end
  end

  # Google API call with retries on rate limits and 5xx.
  def google(verb, url, token, body: nil)
    uri = URI(url)
    klass = { get: Net::HTTP::Get, post: Net::HTTP::Post, put: Net::HTTP::Put, patch: Net::HTTP::Patch, delete: Net::HTTP::Delete }[verb]
    6.times do |attempt|
      req = klass.new(uri)
      req["Authorization"] = "Bearer #{token}"
      req["Accept"] = "application/json"
      if body
        req["Content-Type"] = "application/json"
        req.body = JSON.generate(body)
      end
      res = Net::HTTP.start(uri.host, uri.port, use_ssl: true, open_timeout: 10, read_timeout: 30) { |h| h.request(req) }
      code = res.code.to_i
      return(res.body.to_s.empty? ? {} : JSON.parse(res.body)) if code.between?(200, 299)
      limited = code == 429 || code >= 500 || (code == 403 && res.body.to_s.match?(/rateLimitExceeded/))
      raise HttpError.new(code, "#{verb.upcase} #{uri.path} → #{code} #{res.body.to_s[0, 300]}") unless limited && attempt < 5
      sleep [(res["Retry-After"] || 2**(attempt + 1)).to_i, 30].min
    end
  end

  # ----------------------------------------------------------------------------
  # Run
  # ----------------------------------------------------------------------------

  def run(env = ENV, out: $stdout)
    live = env["GOOGLE_CALENDAR_SYNC"] == "live"
    bulk = env["GOOGLE_CALENDAR_ALLOW_BULK"] == "true"
    calendar_id = env["GOOGLE_CALENDAR_ID"].to_s.empty? ? CALENDAR_ID : env["GOOGLE_CALENDAR_ID"]
    feed_url = env["PCO_ICAL_FEED_URL"].to_s

    token = env["GOOGLE_EVENTS_FIXTURE"].to_s.empty? ? google_token : "fixture"
    if token.nil? || (feed_url.empty? && env["ICAL_FIXTURE"].to_s.empty?)
      out.puts "Google Calendar mirror: Google access or PCO_ICAL_FEED_URL not configured, skipping."
      return 0
    end

    vevents = parse_ics(fetch_feed(feed_url))
    raise "iCal feed has no events; refusing to mirror an empty calendar" if vevents.empty?
    desired = desired_events(vevents)
    window_start = window_start_for(Time.now.utc)

    current = fetch_google(token, calendar_id)
    r = plan(desired, current, window_start: window_start)

    out.puts "Google Calendar mirror (#{live ? 'LIVE' : 'dry run'}) — feed: #{vevents.size} events from #{window_start}"
    %i[insert restore update keep delete end_series].each { |k| out.puts "  #{k}: #{r[k].size}" }
    r[:delete].each { |e| out.puts "  DELETE #{event_date(e['start'])} #{e['summary']} | BACKUP #{JSON.generate(e)}" }
    r[:end_series].each { |e| out.puts "  END SERIES before #{window_start}: #{e['summary']} | BACKUP #{JSON.generate(e)}" }

    removals = r[:delete].size + r[:end_series].size
    if removals > MAX_REMOVALS && !bulk
      out.puts "ERROR: Google Calendar mirror would remove #{removals} events (limit #{MAX_REMOVALS}); stopping. " \
               "For the first hand-over run the sync with google_bulk=true."
      return 1
    end
    return 0 unless live

    base = events_url(calendar_id)
    errors = 0
    attempt = lambda do |label, &blk|
      blk.call
    rescue => e
      errors += 1
      out.puts "ERROR: Google Calendar mirror #{label}: #{e.message}"
    end

    r[:insert].each do |b|
      attempt.("insert #{b['summary']}") do
        google(:post, "#{base}?sendUpdates=none", token, body: b)
      rescue HttpError => e
        raise unless e.code == 409 # id exists (e.g. deleted earlier): update brings it back
        google(:put, "#{base}/#{b['id']}?sendUpdates=none", token, body: b)
      end
    end
    (r[:restore] + r[:update]).each do |b|
      attempt.("update #{b['summary']}") { google(:put, "#{base}/#{b['id']}?sendUpdates=none", token, body: b) }
    end
    r[:delete].each do |e|
      attempt.("delete #{e['summary']}") do
        google(:delete, "#{base}/#{URI.encode_www_form_component(e['id'])}?sendUpdates=none", token)
      rescue HttpError => err
        raise unless [404, 410].include?(err.code)
      end
    end
    r[:end_series].each do |e|
      attempt.("end series #{e['summary']}") do
        google(:patch, "#{base}/#{URI.encode_www_form_component(e['id'])}?sendUpdates=none", token,
               body: { "recurrence" => trimmed_recurrence(e, window_start) })
      end
    end
    out.puts "  applied with #{errors} error(s)"
    errors.zero? ? 0 : 1
  end
end

exit(GoogleCalendarMirror.run) if $PROGRAM_NAME == __FILE__
