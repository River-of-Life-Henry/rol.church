# frozen_string_literal: true

require "json"
require "time"
require_relative "central_time"

module GoogleCalendarMirror
  # Backup, restore (all or part) and wipe for the mirrored Google calendar.
  # Run by scripts/google_calendar_maintenance.rb from
  # .github/workflows/calendar-maintenance.yml. Docs: docs/google-calendar.md
  # ("Backup, restore and wipe").
  #
  # A backup is one JSON file:
  #   { "format" => "rol-google-calendar-backup/1", "calendar_id", "taken_at",
  #     "count" (events not deleted), "events" => [every event exactly as Google returned it] }
  module Backup
    FORMAT = "rol-google-calendar-backup/1"

    # Fields Google sets itself; they are dropped when an event is written back.
    READ_ONLY = %w[kind etag htmlLink created updated creator organizer iCalUID sequence
                   hangoutLink conferenceData privateCopy locked recurringEventId originalStartTime].freeze

    module_function

    # @param calendar [GoogleCalendar]
    # @param calendar_id [String]
    # @param now [Time]
    # @return [Hash] the backup document
    def take(calendar, calendar_id, now: Time.now)
      events = calendar.events
      { "format" => FORMAT, "calendar_id" => calendar_id, "taken_at" => now.utc.iso8601,
        "count" => live_events(events).size, "events" => events }
    end

    # @param path [String]
    # @return [Hash] the backup document
    def load(path)
      doc = JSON.parse(File.read(path))
      raise "#{path} is not a calendar backup (format #{doc['format'].inspect})" unless doc["format"] == FORMAT
      doc
    end

    # Events that exist (Google keeps deleted ones as status "cancelled").
    #
    # @param events [Array<Hash>]
    # @return [Array<Hash>]
    def live_events(events)
      events.reject { |e| e["status"] == "cancelled" }
    end

    # Pick the events to restore. Every filter given must match; none given = all.
    #
    # @param events [Array<Hash>] from a backup
    # @param ids [Array<String>] Google event ids
    # @param from [String, nil] YYYY-MM-DD, first start date (Central) to include
    # @param to [String, nil] YYYY-MM-DD, last start date (Central) to include
    # @param match [String, nil] text the title must contain (case-insensitive)
    # @return [Array<Hash>]
    def select(events, ids: [], from: nil, to: nil, match: nil)
      live_events(events).select do |e|
        day = CentralTime.date_of(e["start"])
        (ids.empty? || ids.include?(e["id"])) &&
          (from.to_s.empty? || (day && day >= from)) &&
          (to.to_s.empty? || (day && day <= to)) &&
          (match.to_s.empty? || e["summary"].to_s.downcase.include?(match.downcase))
      end
    end

    # The body that writes a backed-up event back exactly (same id, so the
    # mirror recognizes it).
    #
    # @param event [Hash]
    # @return [Hash]
    def restorable(event)
      event.reject { |k, _| READ_ONLY.include?(k) }.merge("status" => "confirmed")
    end

    # Write events back. Insert overwrites an id Google already knows (also a deleted one).
    # Afterwards every restored id is read back and checked.
    #
    # @param calendar [GoogleCalendar]
    # @param events [Array<Hash>]
    # @param live [Boolean]
    # @param out [IO]
    # @return [Integer] failures (0 = all restored and verified)
    def restore(calendar, events, live:, out: $stdout)
      out.puts "Restore (#{live ? 'LIVE' : 'dry run'}): #{events.size} event(s)"
      events.each { |e| out.puts "  RESTORE #{CentralTime.date_of(e['start'])} #{e['summary']} (#{e['id']})" }
      return 0 unless live

      failed = 0
      events.each do |e|
        calendar.insert(restorable(e))
      rescue StandardError => err
        failed += 1
        out.puts "ERROR: restore #{e['summary']} (#{e['id']}): #{err.message}"
      end
      failed + verify(calendar, events, out: out)
    end

    # Check every event is in the calendar, not deleted, with the backed-up title and start.
    #
    # @param calendar [GoogleCalendar]
    # @param events [Array<Hash>]
    # @param out [IO]
    # @return [Integer] events missing or different
    def verify(calendar, events, out: $stdout)
      now = calendar.events.to_h { |e| [e["id"], e] }
      bad = events.reject do |e|
        have = now[e["id"]]
        have && have["status"] != "cancelled" && have["summary"].to_s == e["summary"].to_s &&
          CentralTime.date_of(have["start"]) == CentralTime.date_of(e["start"])
      end
      bad.each { |e| out.puts "ERROR: not restored: #{CentralTime.date_of(e['start'])} #{e['summary']} (#{e['id']})" }
      out.puts "  verified #{events.size - bad.size} of #{events.size} restored"
      bad.size
    end

    # Delete every event in the calendar. Only with a backup of this calendar
    # that holds exactly the events there now (so nothing is lost unrecorded).
    #
    # @param calendar [GoogleCalendar]
    # @param backup [Hash] from {take} or {load}
    # @param calendar_id [String]
    # @param live [Boolean]
    # @param out [IO]
    # @return [Integer] failures
    def wipe(calendar, backup, calendar_id, live:, out: $stdout)
      raise "backup is of #{backup['calendar_id']}, not #{calendar_id}" unless backup["calendar_id"] == calendar_id
      current = live_events(calendar.events)
      backed = live_events(backup["events"]).map { |e| e["id"] }
      missing = current.map { |e| e["id"] } - backed
      raise "#{missing.size} event(s) in the calendar are not in the backup; take a new backup first" if missing.any?

      # Exceptions of a repeating series go with their series.
      targets = current.reject { |e| e["recurringEventId"] }
      out.puts "Wipe (#{live ? 'LIVE' : 'dry run'}): #{targets.size} event(s) to delete (all backed up)"
      return 0 unless live

      failed = 0
      targets.each do |e|
        calendar.delete(e["id"])
      rescue StandardError => err
        failed += 1
        out.puts "ERROR: delete #{e['summary']} (#{e['id']}): #{err.message}"
      end
      left = live_events(calendar.events).size
      out.puts "  deleted #{targets.size - failed}; #{left} event(s) left"
      failed + left
    end
  end
end
