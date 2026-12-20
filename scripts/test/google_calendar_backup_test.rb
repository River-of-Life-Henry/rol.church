# frozen_string_literal: true

# Tests for Google calendar backup / restore / wipe (no network).
# Run: ruby scripts/test/google_calendar_backup_test.rb
require "minitest/autorun"
require "tmpdir"
require "stringio"
require_relative "../google_calendar_maintenance"

class GoogleCalendarBackupTest < Minitest::Test
  B = GoogleCalendarMirror::Backup
  CAL = "test@group.calendar.google.com"

  # Behaves like Google: delete marks an event cancelled, insert of a known id is a 409 → update.
  class StoreCalendar
    attr_reader :store

    def initialize(events) = (@store = events.to_h { |e| [e["id"], e.dup] })
    def events = @store.values.map(&:dup)
    def insert(b) = (@store[b["id"]] = b.merge("etag" => "new"))
    def update(b) = insert(b)
    def delete(id) = @store[id] && (@store[id] = @store[id].merge("status" => "cancelled"))
    def live_ids = @store.values.reject { |e| e["status"] == "cancelled" }.map { |e| e["id"] }.sort
  end

  def ev(id, summary, day, **extra)
    { "id" => id, "summary" => summary, "status" => "confirmed", "start" => { "date" => day },
      "end" => { "date" => day }, "etag" => "\"1\"", "htmlLink" => "x", "creator" => { "email" => "robot" },
      "iCalUID" => "#{id}@google.com", "updated" => "2026-12-19T00:00:00Z" }.merge(extra)
  end

  def sample
    [ev("a1", "Midweek Bible Study", "2027-01-06"), ev("a2", "Midweek Bible Study", "2028-10-11"),
     ev("b1", "Christmas Program", "2026-12-20"), ev("c1", "Old thing", "2026-01-01", "status" => "cancelled")]
  end

  def run_env(cal, env)
    out = StringIO.new
    code = GoogleCalendarMirror::Maintenance.run({ "GOOGLE_CALENDAR_ID" => CAL }.merge(env), calendar: cal, out: out)
    [code, out.string]
  end

  def test_backup_holds_every_event_and_counts_live_ones
    doc = B.take(StoreCalendar.new(sample), CAL)
    assert_equal B::FORMAT, doc["format"]
    assert_equal 4, doc["events"].size
    assert_equal 3, doc["count"]
  end

  def test_select_filters_combine_and_skip_deleted
    all = sample
    assert_equal %w[a1 a2 b1], B.select(all).map { |e| e["id"] }
    assert_equal %w[a1 a2], B.select(all, match: "midweek").map { |e| e["id"] }
    assert_equal %w[a2], B.select(all, match: "Midweek", from: "2028-01-01").map { |e| e["id"] }
    assert_equal %w[b1], B.select(all, to: "2026-12-31").map { |e| e["id"] }
    assert_equal %w[b1], B.select(all, ids: %w[b1 c1]).map { |e| e["id"] }
  end

  def test_restorable_drops_google_fields_keeps_content
    body = B.restorable(ev("a1", "X", "2027-01-06", "extendedProperties" => { "private" => { "uid" => "u" } }))
    %w[etag htmlLink creator iCalUID updated].each { |k| refute body.key?(k), k }
    assert_equal "confirmed", body["status"]
    assert_equal "u", body.dig("extendedProperties", "private", "uid")
  end

  def test_full_cycle_wipe_then_restore_in_part_then_in_full
    cal = StoreCalendar.new(sample)
    Dir.mktmpdir do |dir|
      path = File.join(dir, "backup.json")
      assert_equal 0, run_env(cal, "ACTION" => "backup", "BACKUP_OUT" => path).first

      code, = run_env(cal, "ACTION" => "wipe", "BACKUP_FILE" => path) # dry run
      assert_equal 0, code
      assert_equal %w[a1 a2 b1], cal.live_ids

      assert_equal 0, run_env(cal, "ACTION" => "wipe", "BACKUP_FILE" => path, "GOOGLE_CALENDAR_SYNC" => "live").first
      assert_empty cal.live_ids

      code, log = run_env(cal, "ACTION" => "restore", "BACKUP_FILE" => path, "RESTORE_MATCH" => "christmas",
                               "GOOGLE_CALENDAR_SYNC" => "live")
      assert_equal 0, code
      assert_equal %w[b1], cal.live_ids
      assert_includes log, "verified 1 of 1"

      assert_equal 0, run_env(cal, "ACTION" => "restore", "BACKUP_FILE" => path, "GOOGLE_CALENDAR_SYNC" => "live").first
      assert_equal %w[a1 a2 b1], cal.live_ids
      assert_equal "Midweek Bible Study", cal.store["a2"]["summary"]
    end
  end

  def test_wipe_refuses_without_a_complete_backup
    cal = StoreCalendar.new(sample)
    doc = B.take(cal, CAL)
    cal.insert(ev("z9", "Added after the backup", "2027-02-01"))
    err = assert_raises(RuntimeError) { B.wipe(cal, doc, CAL, live: true, out: StringIO.new) }
    assert_match(/not in the backup/, err.message)
    assert_raises(RuntimeError) { B.wipe(cal, doc, "other@group.calendar.google.com", live: true, out: StringIO.new) }
    assert_includes cal.live_ids, "a1"
  end

  def test_restore_reports_what_did_not_come_back
    cal = StoreCalendar.new([])
    def cal.insert(b) = b["id"] == "a2" ? raise("boom") : super
    out = StringIO.new
    failed = B.restore(cal, B.select(sample), live: true, out: out)
    assert_equal 2, failed # the failed write + the verify miss
    assert_includes out.string, "not restored: 2028-10-11 Midweek Bible Study"
  end

  def test_restore_with_no_match_fails
    Dir.mktmpdir do |dir|
      path = File.join(dir, "b.json")
      File.write(path, JSON.generate(B.take(StoreCalendar.new(sample), CAL)))
      assert_raises(RuntimeError) { run_env(StoreCalendar.new([]), "ACTION" => "restore", "BACKUP_FILE" => path, "RESTORE_MATCH" => "nope") }
    end
  end
end
