# frozen_string_literal: true

require "time"
require "date"

module GoogleCalendarMirror
  # Central-time helpers that never depend on the machine's own time zone
  # (GitHub's runners are UTC; a Mac may be anything).
  module CentralTime
    ZONE = "America/Chicago"

    module_function

    # @param t [Time] any moment
    # @return [String] "-05:00" (CDT) or "-06:00" (CST) at that moment
    def offset(t)
      t = t.utc
      y = t.year
      dst_start = Time.utc(y, 3, 8 + (7 - Time.utc(y, 3, 8).wday) % 7, 8)
      dst_end = Time.utc(y, 11, 1 + (7 - Time.utc(y, 11, 1).wday) % 7, 7)
      t >= dst_start && t < dst_end ? "-05:00" : "-06:00"
    end

    # A dateTime string as a moment; one without an offset is Central.
    #
    # @param dt [String] "2026-11-03T19:00:00", "...-06:00" or "...Z"
    # @return [Time]
    def instant(dt)
      dt += offset(Time.parse("#{dt}Z")) unless dt.match?(/(Z|[+-]\d\d:\d\d)\z/)
      Time.parse(dt)
    end

    # @param start [Hash, nil] Google start ({"date"} or {"dateTime"})
    # @return [String, nil] its Central calendar day, YYYY-MM-DD
    def date_of(start)
      return nil unless start
      return start["date"] if start["date"]
      t = instant(start["dateTime"])
      t.getlocal(offset(t)).to_date.iso8601
    end

    # The feed lists events back to the 1st of the previous month (Planning
    # Center's rule), so the mirror owns the calendar from that day on.
    #
    # @param now [Time]
    # @return [String] YYYY-MM-DD
    def window_start(now)
      today = now.getlocal(offset(now)).to_date
      (Date.new(today.year, today.month, 1) << 1).iso8601
    end
  end
end
