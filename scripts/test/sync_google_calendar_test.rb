# frozen_string_literal: true

# Tests for the Planning Center → Google Calendar mirror's pure logic.
# Run: ruby scripts/test/sync_google_calendar_test.rb
require "minitest/autorun"
require_relative "../sync_google_calendar"

class SyncGoogleCalendarTest < Minitest::Test
  M = GoogleCalendarMirror

  def inst(id, name:, starts:, ends:, all_day: false, cal: "137221", pub: true, status: "approved", canceled: nil, event: "e#{id}")
    [{ "id" => id.to_s, "attributes" => { "name" => name, "starts_at" => starts, "ends_at" => ends, "all_day_event" => all_day,
                                          "status" => status, "canceled_at" => canceled, "location" => "Henry",
                                          "event_visible_in_church_center" => pub },
       "relationships" => { "event" => { "data" => { "id" => event } } } },
     { event => { "id" => event, "attributes" => { "summary" => "Bring a friend" },
                  "relationships" => { "calendar" => { "data" => { "id" => cal } } } } }]
  end

  def desired(*pairs, **cfg)
    instances = pairs.map(&:first)
    events = pairs.map(&:last).reduce({}, :merge)
    M.desired_events(instances, events, M::CONFIG.merge(cfg))
  end

  def test_timed_event_body
    d = desired(inst(1, name: " Worship Service ", starts: "2026-12-13T17:00:00Z", ends: "2026-12-13T18:30:00Z"))
    b = d.fetch("pco1")
    assert_equal "Worship Service", b["summary"]
    assert_equal({ "dateTime" => "2026-12-13T17:00:00Z", "timeZone" => "America/Chicago" }, b["start"])
    assert_includes b["description"], "https://rolhenry.churchcenter.com/calendar/event/1"
    assert_includes b["description"], "Bring a friend"
    assert_equal "pco", b.dig("extendedProperties", "private", "source")
  end

  def test_all_day_uses_local_dates_and_exclusive_end
    # PCO all-day: local midnight (06:00Z in CST) → 23:59:59 local next day (2-day event)
    b = desired(inst(2, name: "Camp", starts: "2026-12-12T06:00:00Z", ends: "2026-12-14T05:59:59Z", all_day: true))["pco2"]
    assert_equal({ "date" => "2026-12-12" }, b["start"])
    assert_equal({ "date" => "2026-12-14" }, b["end"])
    # Summer (CDT): midnight is 05:00Z
    b = desired(inst(3, name: "Camp", starts: "2027-07-12T05:00:00Z", ends: "2027-07-13T04:59:59Z", all_day: true))["pco3"]
    assert_equal({ "date" => "2027-07-12" }, b["start"])
    assert_equal({ "date" => "2027-07-13" }, b["end"])
  end

  def test_filters
    d = desired(inst(1, name: "A", starts: "2026-12-13T17:00:00Z", ends: "2026-12-13T18:00:00Z", cal: "714"),
                inst(2, name: "B", starts: "2026-12-13T17:00:00Z", ends: "2026-12-13T18:00:00Z", status: "pending"),
                inst(3, name: "C", starts: "2026-12-13T17:00:00Z", ends: "2026-12-13T18:00:00Z", canceled: "2026-12-01T00:00:00Z"),
                inst(4, name: "D", starts: "2026-12-13T17:00:00Z", ends: "2026-12-13T18:00:00Z", pub: false),
                inst(5, name: "E", starts: "2026-12-13T17:00:00Z", ends: "2026-12-13T18:00:00Z", cal: "954"))
    assert_equal %w[pco4 pco5], d.keys.sort
    assert_equal %w[pco5], desired(*[inst(4, name: "D", starts: "2026-12-13T17:00:00Z", ends: "2026-12-13T18:00:00Z", pub: false),
                                     inst(5, name: "E", starts: "2026-12-13T17:00:00Z", ends: "2026-12-13T18:00:00Z", cal: "954")],
                                   published_only: true).keys
    # unpublished events get no Church Center link
    refute_includes d["pco4"]["description"], "churchcenter"
  end

  def plan(desired, current, **kw)
    M.plan(desired, current, cutoff: "2026-12-07", window_start: "2026-12-06", **kw)
  end

  def test_insert_update_keep_restore
    d = desired(inst(1, name: "A", starts: "2026-12-13T17:00:00Z", ends: "2026-12-13T18:00:00Z"),
                inst(2, name: "B", starts: "2026-12-14T17:00:00Z", ends: "2026-12-14T18:00:00Z"),
                inst(3, name: "C", starts: "2026-12-15T17:00:00Z", ends: "2026-12-15T18:00:00Z"),
                inst(4, name: "D", starts: "2026-12-16T17:00:00Z", ends: "2026-12-16T18:00:00Z"))
    current = [d["pco1"], d["pco2"].merge("summary" => "old", "extendedProperties" => { "private" => { "source" => "pco", "hash" => "x" } }),
               { "id" => "pco3", "status" => "cancelled" }]
    r = plan(d, current)
    assert_equal ["pco4"], r[:insert].map { |b| b["id"] }
    assert_equal ["pco2"], r[:update].map { |b| b["id"] }
    assert_equal ["pco3"], r[:restore].map { |b| b["id"] }
    assert_equal ["pco1"], r[:keep]
  end

  def test_owned_event_gone_from_pco_is_removed_but_past_is_kept
    current = [{ "id" => "pco9", "status" => "confirmed", "start" => { "date" => "2026-12-20" } },
               { "id" => "pco8", "status" => "confirmed", "start" => { "date" => "2026-11-01" } }]
    r = plan({}, current)
    assert_equal ["pco9"], r[:delete_owned].map { |e| e["id"] }
  end

  def test_foreign_events_left_alone_on_normal_runs
    current = [{ "id" => "abc", "status" => "confirmed", "summary" => "Manual", "start" => { "date" => "2026-12-20" } }]
    assert_empty plan({}, current)[:delete_foreign]
    assert_equal ["abc"], plan({}, current, strict: true)[:delete_foreign].map { |e| e["id"] }
  end

  def test_cutover
    current = [
      # past single: history, untouched
      { "id" => "past", "status" => "confirmed", "start" => { "dateTime" => "2026-12-01T18:00:00-06:00" } },
      # future single: deleted
      { "id" => "fut", "status" => "confirmed", "start" => { "date" => "2026-12-20" } },
      # series started 2023, still repeating: ended yesterday
      { "id" => "ser", "status" => "confirmed", "start" => { "dateTime" => "2023-09-17T09:00:00-05:00" },
        "recurrence" => ["RRULE:FREQ=WEEKLY;BYDAY=SU"] },
      # series that already ended: untouched
      { "id" => "done", "status" => "confirmed", "start" => { "dateTime" => "2023-09-17T09:00:00-05:00" },
        "recurrence" => ["RRULE:FREQ=WEEKLY;UNTIL=20240101T000000Z"] },
      # series starting in the future: deleted
      { "id" => "newser", "status" => "confirmed", "start" => { "date" => "2027-01-10" }, "recurrence" => ["RRULE:FREQ=MONTHLY"] },
      # future exception of a series: deleted
      { "id" => "ser_20261213", "recurringEventId" => "ser", "status" => "confirmed", "start" => { "dateTime" => "2026-12-13T09:00:00-06:00" } }
    ]
    r = plan({}, current, cutover: true)
    assert_equal %w[fut newser ser_20261213], r[:delete_foreign].map { |e| e["id"] }.sort
    assert_equal %w[ser], r[:trim_series].map { |e| e["id"] }
  end

  def test_trimmed_recurrence
    timed = { "start" => { "dateTime" => "2023-09-17T09:00:00-05:00" }, "recurrence" => ["RRULE:FREQ=WEEKLY;BYDAY=SU;COUNT=500", "EXDATE:20240101T150000Z"] }
    assert_equal ["RRULE:FREQ=WEEKLY;BYDAY=SU;UNTIL=20261207T055959Z", "EXDATE:20240101T150000Z"], M.trimmed_recurrence(timed, "2026-12-07")
    allday = { "start" => { "date" => "2024-01-01" }, "recurrence" => ["RRULE:FREQ=MONTHLY;UNTIL=20271231"] }
    assert_equal ["RRULE:FREQ=MONTHLY;UNTIL=20261206"], M.trimmed_recurrence(allday, "2026-12-07")
  end

  def test_google_ids_are_valid_base32hex
    assert_match(/\A[a-v0-9]{5,1024}\z/, "pco206976857")
  end
end
