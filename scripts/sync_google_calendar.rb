#!/usr/bin/env ruby
# frozen_string_literal: true

# ==============================================================================
# Google Calendar Mirror: Planning Center iCal feed → shared Google calendar
# ==============================================================================
#
# Planning Center Calendar is the ONE place events are edited. This makes a
# Google calendar an EXACT copy of Planning Center's "River of Life" iCal feed:
# same events, titles, times, all-day dates, locations, descriptions, links.
# No rules of our own. Docs: docs/google-calendar.md.
#
# Code (scripts/google_calendar_mirror/):
#   IcalFeed        reads the feed, builds the Google event bodies
#   GoogleCalendar  the Google Calendar API (list, insert, update, delete)
#   Plan            what must change so Google matches the feed
#   Mirror          runs it: report, safety limits, apply
#   CentralTime     time-zone helpers that ignore the machine's zone
#
# When it runs:
#   .github/workflows/calendar-mirror.yml, on its own or as a separate job of
#   the Daily Website Sync (every 6 hours and after Planning Center changes).
#
# Environment:
#   PCO_ICAL_FEED_URL           the Planning Center feed (secret; webcal:// ok)
#   GOOGLE_CALENDAR_ID          the calendar to write (required)
#   GOOGLE_ACCESS_TOKEN         token from keyless sign-in, or
#   GOOGLE_SERVICE_ACCOUNT_JSON a service account key (fallback)
#   GOOGLE_CALENDAR_SYNC        "live" to write (otherwise a dry run)
#   GOOGLE_CALENDAR_ALLOW_BULK  "true" to allow a large first hand-over
# ==============================================================================

require_relative "google_calendar_mirror/mirror"

if $PROGRAM_NAME == __FILE__
  mirror = GoogleCalendarMirror::Mirror.from_env
  if mirror.nil?
    puts "Google Calendar mirror: Google access, PCO_ICAL_FEED_URL or GOOGLE_CALENDAR_ID not configured, skipping."
    exit 0
  end
  exit mirror.run
end
