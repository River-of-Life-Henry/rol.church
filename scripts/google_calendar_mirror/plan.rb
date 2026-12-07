# frozen_string_literal: true

require "date"
require_relative "central_time"

module GoogleCalendarMirror
  # What has to change in Google so it matches the feed exactly.
  #
  # From the window start (the feed's first day) on:
  #   - every feed event exists in Google with exactly the feed's contents
  #     (compared with what is really in Google, so hand edits are put back)
  #   - every other event is removed: single events deleted, repeating series
  #     that began before the window ended the day before it (their history
  #     stays), series that begin inside it deleted
  # Before the window nothing is touched.
  class Plan
    KINDS = %i[insert restore update keep delete end_series].freeze

    # @return [Array<Hash>] bodies to add
    attr_reader :insert
    # @return [Array<Hash>] bodies of events deleted in Google, to bring back
    attr_reader :restore
    # @return [Array<Hash>] bodies whose Google copy differs
    attr_reader :update
    # @return [Array<String>] ids already exact
    attr_reader :keep
    # @return [Array<Hash>] Google events to delete
    attr_reader :delete
    # @return [Array<Hash>] Google repeating series to end before the window
    attr_reader :end_series
    # @return [String] YYYY-MM-DD
    attr_reader :window_start

    # @param desired [Hash{String=>Hash}] IcalFeed#google_events
    # @param current [Array<Hash>] GoogleCalendar#events
    # @param window_start [String] YYYY-MM-DD
    def initialize(desired, current, window_start:)
      @window_start = window_start
      KINDS.each { |k| instance_variable_set("@#{k}", []) }
      compare_feed(desired, current.to_h { |e| [e["id"], e] })
      find_extras(desired, current)
    end

    # @return [Integer] events that would be deleted or ended
    def removals = @delete.size + @end_series.size

    # @return [Boolean] Google already matches
    def nothing_to_do? = (KINDS - [:keep]).all? { |k| public_send(k).empty? }

    # Does the Google event show exactly what the feed says?
    #
    # @param have [Hash] as Google returns it (times with an offset)
    # @param want [Hash] as IcalFeed builds it
    # @return [Boolean]
    def self.same_content?(have, want)
      %w[summary description location].all? { |f| have[f].to_s == want[f].to_s } &&
        same_time?(have["start"], want["start"]) && same_time?(have["end"], want["end"]) &&
        have.dig("source", "url") == want.dig("source", "url") &&
        Array(have["attendees"]).empty? && have["recurrence"].nil?
    end

    # @param have [Hash, nil]
    # @param want [Hash]
    # @return [Boolean]
    def self.same_time?(have, want)
      return false unless have
      return have["date"] == want["date"] if want["date"]
      !have["dateTime"].nil? && CentralTime.instant(have["dateTime"]) == CentralTime.instant(want["dateTime"])
    end

    # The series' repeat rule ended the day before `from` (local end of day).
    #
    # @param event [Hash] Google series master
    # @param from [String] YYYY-MM-DD
    # @return [Array<String>] new recurrence lines
    def self.trimmed_recurrence(event, from)
      last_day = Date.parse(from) - 1
      until_value =
        if event.dig("start", "date")
          last_day.strftime("%Y%m%d")
        else
          Time.new(last_day.year, last_day.month, last_day.day, 23, 59, 59, CentralTime.offset(Time.parse(from)))
              .utc.strftime("%Y%m%dT%H%M%SZ")
        end
      Array(event["recurrence"]).map do |r|
        next r unless r.start_with?("RRULE:")
        parts = r.delete_prefix("RRULE:").split(";").reject { |x| x.start_with?("UNTIL=", "COUNT=") }
        "RRULE:#{(parts + ["UNTIL=#{until_value}"]).join(';')}"
      end
    end

    private

    def compare_feed(desired, by_id)
      desired.each do |id, body|
        have = by_id[id]
        if have.nil? then @insert << body
        elsif have["status"] == "cancelled" then @restore << body
        elsif !self.class.same_content?(have, body) then @update << body
        else @keep << id
        end
      end
    end

    def find_extras(desired, current)
      current.each do |e|
        next if e["status"] == "cancelled" || desired.key?(e["id"])
        start = CentralTime.date_of(e["start"])
        next unless start
        if e["recurrence"] && !e["recurringEventId"]
          if start >= @window_start then @delete << e
          elsif continues_into_window?(e) then @end_series << e
          end
        elsif start >= @window_start
          @delete << e
        end
      end
    end

    def continues_into_window?(e)
      rule = Array(e["recurrence"]).find { |r| r.start_with?("RRULE:") }
      return false unless rule
      until_m = rule[/UNTIL=(\d{8})/, 1]
      until_m.nil? || Date.strptime(until_m, "%Y%m%d").iso8601 >= @window_start
    end
  end
end
