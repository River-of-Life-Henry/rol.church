# frozen_string_literal: true

# Tests for the Planning Center iCal → Google Calendar mirror (no network).
# Run: ruby scripts/test/sync_google_calendar_test.rb
require "minitest/autorun"
require_relative "../sync_google_calendar"

class SyncGoogleCalendarTest < Minitest::Test
  M = GoogleCalendarMirror
  P = M::Plan

  ICS = <<~ICS.gsub("\n", "\r\n")
    BEGIN:VCALENDAR
    BEGIN:VTIMEZONE
    TZID:America/Chicago
    BEGIN:STANDARD
    DTSTART:20261101T020000
    END:STANDARD
    END:VTIMEZONE
    BEGIN:VEVENT
    DTEND;TZID=America/Chicago;VALUE=DATE-TIME:20261103T200000
    DTSTART;TZID=America/Chicago;VALUE=DATE-TIME:20261103T190000
    UID:ET-1-11@resources.planningcenteronline.com
    DESCRIPTION:\\nNotes: \\n\\n
    SUMMARY:Family Prayer
    LOCATION:River of Life - Henry - 425 University Ave\\, Henry\\, IL 61537
    END:VEVENT
    BEGIN:VEVENT
    DTEND;VALUE=DATE:20270731
    DTSTART;VALUE=DATE:20270728
    UID:ET-2-22@resources.planningcenteronline.com
    DESCRIPTION:Register: https://rolhenry.ch
     urchcenter.com/registrations/events/1\\n\\n
    URL:https://rolhenry.churchcenter.com/registrations/events/1
    SUMMARY:NAYC
    LOCATION:Lucas Oil Stadium\; Indianapolis
    END:VEVENT
    END:VCALENDAR
  ICS

  def feed = M::IcalFeed.new(ICS)
  def desired = feed.google_events

  def test_parses_and_copies_exactly
    d = desired.values
    assert_equal 2, d.size
    fp = d.find { |b| b["summary"] == "Family Prayer" }
    assert_equal "\nNotes: \n\n", fp["description"]
    assert_equal "River of Life - Henry - 425 University Ave, Henry, IL 61537", fp["location"]
    assert_equal({ "dateTime" => "2026-11-03T19:00:00", "timeZone" => "America/Chicago" }, fp["start"])
    assert_equal({ "dateTime" => "2026-11-03T20:00:00", "timeZone" => "America/Chicago" }, fp["end"])
    refute fp.key?("source")
    n = d.find { |b| b["summary"] == "NAYC" }
    assert_equal({ "date" => "2027-07-28" }, n["start"])
    assert_equal({ "date" => "2027-07-31" }, n["end"]) # iCal DATE end is exclusive, same as Google
    assert_equal "Register: https://rolhenry.churchcenter.com/registrations/events/1\n\n", n["description"] # unfolded
    assert_equal "Lucas Oil Stadium; Indianapolis", n["location"]
    assert_equal "https://rolhenry.churchcenter.com/registrations/events/1", n.dig("source", "url")
  end

  def test_ids_are_stable_and_valid
    id = M::IcalFeed.google_id("ET-1-11@resources.planningcenteronline.com")
    assert_equal id, M::IcalFeed.google_id("ET-1-11@resources.planningcenteronline.com")
    assert_match(/\A[a-v0-9]{5,1024}\z/, id)
  end

  def plan(desired, current) = P.new(desired, current, window_start: "2026-11-03")

  def test_insert_update_keep_restore
    d = desired
    fp, nayc = d.values
    assert_equal [fp["id"], nayc["id"]].sort, plan(d, []).insert.map { |b| b["id"] }.sort
    r = plan(d, [fp, nayc.merge("summary" => "old")])
    assert_equal [fp["id"]], r.keep
    assert_equal [nayc["id"]], r.update.map { |b| b["id"] }
    assert_equal [fp["id"]], plan(d, [{ "id" => fp["id"], "status" => "cancelled" }, nayc]).restore.map { |b| b["id"] }
  end

  # Google gives times back with an offset; a hand edit in Google is undone
  def test_compares_real_content_not_our_note
    fp, = desired.values
    as_google = lambda do |t|
      t["date"] ? t : { "dateTime" => t["dateTime"] + M::CentralTime.offset(Time.parse("#{t['dateTime']}Z")), "timeZone" => t["timeZone"] }
    end
    stored = fp.merge("start" => as_google.(fp["start"]), "end" => as_google.(fp["end"]))
    assert_equal [fp["id"]], plan({ fp["id"] => fp }, [stored]).keep
    [{ "summary" => "renamed by hand" }, { "location" => "" }, { "attendees" => [{ "email" => "a@b.c" }] },
     { "start" => { "dateTime" => "2020-01-01T00:00:00-06:00" } }].each do |edit|
      assert_equal [fp["id"]], plan({ fp["id"] => fp }, [stored.merge(edit)]).update.map { |b| b["id"] }, edit.inspect
    end
  end

  def test_everything_else_in_the_window_goes_history_stays
    current = [
      { "id" => "old", "status" => "confirmed", "start" => { "date" => "2026-10-01" } },                       # before window: kept
      { "id" => "manual", "status" => "confirmed", "start" => { "date" => "2026-12-20" } },                    # deleted
      { "id" => "ser", "status" => "confirmed", "start" => { "dateTime" => "2023-09-17T09:00:00-05:00" },
        "recurrence" => ["RRULE:FREQ=WEEKLY;BYDAY=SU"] },                                                     # ended
      { "id" => "done", "status" => "confirmed", "start" => { "dateTime" => "2023-09-17T09:00:00-05:00" },
        "recurrence" => ["RRULE:FREQ=WEEKLY;UNTIL=20240101T000000Z"] },                                       # kept
      { "id" => "newser", "status" => "confirmed", "start" => { "date" => "2027-01-10" }, "recurrence" => ["RRULE:FREQ=MONTHLY"] }, # deleted
      { "id" => "ser_x", "recurringEventId" => "ser", "status" => "confirmed",
        "start" => { "dateTime" => "2026-12-13T09:00:00-06:00" } },                                           # deleted
      { "id" => "gone", "status" => "cancelled", "start" => { "date" => "2026-12-20" } }                       # ignored
    ]
    r = plan({}, current)
    assert_equal %w[manual newser ser_x], r.delete.map { |e| e["id"] }.sort
    assert_equal %w[ser], r.end_series.map { |e| e["id"] }
  end

  def test_trimmed_recurrence
    timed = { "start" => { "dateTime" => "2023-09-17T09:00:00-05:00" }, "recurrence" => ["RRULE:FREQ=WEEKLY;BYDAY=SU;COUNT=500", "EXDATE:20240101T150000Z"] }
    assert_equal ["RRULE:FREQ=WEEKLY;BYDAY=SU;UNTIL=20261207T055959Z", "EXDATE:20240101T150000Z"], P.trimmed_recurrence(timed, "2026-12-07")
    allday = { "start" => { "date" => "2024-01-01" }, "recurrence" => ["RRULE:FREQ=MONTHLY;UNTIL=20271231"] }
    assert_equal ["RRULE:FREQ=MONTHLY;UNTIL=20261206"], P.trimmed_recurrence(allday, "2026-12-07")
  end

  def test_window_is_first_of_previous_month
    assert_equal "2026-11-01", M::CentralTime.window_start(Time.utc(2026, 12, 7, 15))
    assert_equal "2026-12-01", M::CentralTime.window_start(Time.utc(2027, 1, 1, 7)) # Jan 1 01:00 Central
    assert_equal "2026-11-01", M::CentralTime.window_start(Time.utc(2027, 1, 1, 5)) # still Dec 31 in Central
  end

  # Stands in for GoogleCalendar: records writes, never touches the network
  class FakeCalendar
    attr_reader :writes

    def initialize(events) = (@events = events) && (@writes = [])
    def events = @events
    def insert(b) = @writes << [:insert, b["id"]]
    def update(b) = @writes << [:update, b["id"]]
    def delete(id) = @writes << [:delete, id]
    def set_recurrence(id, _r) = @writes << [:end_series, id]
  end

  def mirror(cal, **opts)
    M::Mirror.new(feed: feed, calendar: cal, out: StringIO.new, now: Time.utc(2026, 12, 7, 15), **opts)
  end

  def test_dry_run_writes_nothing_live_writes_the_plan
    stray = { "id" => "stray", "status" => "confirmed", "summary" => "x", "start" => { "date" => "2026-12-20" } }
    cal = FakeCalendar.new([stray])
    assert_equal 0, mirror(cal).run
    assert_empty cal.writes
    assert_equal 0, mirror(cal, live: true).run
    assert_equal [:insert, :insert, :delete], cal.writes.map(&:first)
  end

  def test_too_many_removals_stops_unless_bulk
    many = (1..41).map { |i| { "id" => "s#{i}", "status" => "confirmed", "start" => { "date" => "2026-12-20" } } }
    cal = FakeCalendar.new(many)
    assert_equal 1, mirror(cal, live: true).run
    assert_empty cal.writes
    assert_equal 0, mirror(cal, live: true, bulk: true).run
    assert_equal 43, cal.writes.size
  end

  def test_one_failed_write_is_reported_and_the_rest_continue
    cal = FakeCalendar.new([])
    def cal.insert(b) = b["summary"] == "NAYC" ? raise("boom") : super
    out = StringIO.new
    assert_equal 1, M::Mirror.new(feed: feed, calendar: cal, live: true, out: out, now: Time.utc(2026, 12, 7)).run
    assert_equal 1, cal.writes.size
    assert_includes out.string, "ERROR: insert NAYC: boom"
  end

  def test_missing_settings_means_no_mirror
    assert_nil M::Mirror.from_env({})
    assert_nil M::Mirror.from_env({ "GOOGLE_ACCESS_TOKEN" => "t", "PCO_ICAL_FEED_URL" => "https://x" }) # no calendar id
  end
end
