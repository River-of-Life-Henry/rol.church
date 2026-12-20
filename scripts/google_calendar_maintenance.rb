#!/usr/bin/env ruby
# frozen_string_literal: true

# ==============================================================================
# Google calendar maintenance: backup, restore (all or part), wipe
# ==============================================================================
#
# For the calendar the mirror writes (docs/google-calendar.md, "Backup, restore
# and wipe"). Run by .github/workflows/calendar-maintenance.yml, which takes a
# backup first every time and keeps it as a 90-day artifact.
#
#   ACTION=backup   BACKUP_OUT=path           write a backup of every event
#   ACTION=restore  BACKUP_FILE=path          write events from a backup back
#                   RESTORE_IDS=id,id         only these Google event ids
#                   RESTORE_FROM=YYYY-MM-DD   only events starting on/after
#                   RESTORE_TO=YYYY-MM-DD     only events starting on/before
#                   RESTORE_MATCH=text        only titles containing this
#                   (no filters = the whole backup)
#   ACTION=wipe     BACKUP_FILE=path          delete every event; refuses unless
#                                             the backup holds every event there now
#
# Writes only with GOOGLE_CALENDAR_SYNC=live (otherwise prints what it would do).
# Google access and GOOGLE_CALENDAR_ID as for scripts/sync_google_calendar.rb.
# ==============================================================================

require_relative "google_calendar_mirror/google_calendar"
require_relative "google_calendar_mirror/backup"

module GoogleCalendarMirror
  # Runs one maintenance action from the environment.
  module Maintenance
    module_function

    # @param env [Hash]
    # @param calendar [GoogleCalendar, nil] for tests
    # @param out [IO]
    # @return [Integer] exit code
    def run(env = ENV, calendar: nil, out: $stdout)
      id = env["GOOGLE_CALENDAR_ID"].to_s
      raise "GOOGLE_CALENDAR_ID is not set" if id.empty?
      calendar ||= GoogleCalendar.new(id, GoogleCalendar.token_from(env) || raise("no Google access token"))
      live = env["GOOGLE_CALENDAR_SYNC"] == "live"

      case env["ACTION"]
      when "backup"
        doc = Backup.take(calendar, id)
        File.write(env.fetch("BACKUP_OUT"), JSON.pretty_generate(doc))
        out.puts "Backup: #{doc['count']} event(s) (#{doc['events'].size} incl. deleted) of #{id} → #{env['BACKUP_OUT']}"
        0
      when "restore"
        doc = Backup.load(env.fetch("BACKUP_FILE"))
        raise "backup is of #{doc['calendar_id']}, not #{id}" unless doc["calendar_id"] == id
        picked = Backup.select(doc["events"], ids: env["RESTORE_IDS"].to_s.split(",").map(&:strip).reject(&:empty?),
                                              from: env["RESTORE_FROM"], to: env["RESTORE_TO"], match: env["RESTORE_MATCH"])
        out.puts "Backup taken #{doc['taken_at']}: #{doc['count']} event(s); #{picked.size} picked"
        raise "no events match the filters" if picked.empty?
        Backup.restore(calendar, picked, live: live, out: out).zero? ? 0 : 1
      when "wipe"
        Backup.wipe(calendar, Backup.load(env.fetch("BACKUP_FILE")), id, live: live, out: out).zero? ? 0 : 1
      else
        raise "ACTION must be backup, restore or wipe (got #{env['ACTION'].inspect})"
      end
    end
  end
end

exit GoogleCalendarMirror::Maintenance.run if $PROGRAM_NAME == __FILE__
