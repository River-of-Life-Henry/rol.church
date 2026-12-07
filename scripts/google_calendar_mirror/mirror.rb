# frozen_string_literal: true

require_relative "central_time"
require_relative "ical_feed"
require_relative "google_calendar"
require_relative "plan"

module GoogleCalendarMirror
  # Makes one Google calendar an exact copy of the Planning Center iCal feed.
  #
  # Safety:
  #   - dry run unless live: prints the plan, writes nothing
  #   - an empty feed stops the run (never mirrors "nothing")
  #   - more than MAX_REMOVALS removals stops the run unless bulk (first hand-over)
  #   - every removed event is printed as JSON first: the run log is the backup
  class Mirror
    MAX_REMOVALS = 40

    # Built from the environment (see scripts/sync_google_calendar.rb).
    #
    # @param env [Hash]
    # @param out [IO]
    # @return [Mirror, nil] nil when Google access, the feed or the calendar id is missing
    def self.from_env(env = ENV, out: $stdout)
      token = GoogleCalendar.token_from(env)
      url = env["PCO_ICAL_FEED_URL"].to_s
      calendar_id = env["GOOGLE_CALENDAR_ID"].to_s
      return nil if token.nil? || url.empty? || calendar_id.empty?
      new(feed: IcalFeed.fetch(url), calendar: GoogleCalendar.new(calendar_id, token),
          live: env["GOOGLE_CALENDAR_SYNC"] == "live", bulk: env["GOOGLE_CALENDAR_ALLOW_BULK"] == "true", out: out)
    end

    # @param feed [IcalFeed]
    # @param calendar [GoogleCalendar] (or anything with the same methods)
    # @param live [Boolean] write to Google
    # @param bulk [Boolean] allow more than MAX_REMOVALS removals
    # @param out [IO]
    # @param now [Time]
    def initialize(feed:, calendar:, live: false, bulk: false, out: $stdout, now: Time.now)
      @feed = feed
      @calendar = calendar
      @live = live
      @bulk = bulk
      @out = out
      @now = now
      @errors = 0
    end

    # @return [Plan]
    def plan
      raise "iCal feed has no events; refusing to mirror an empty calendar" if @feed.vevents.empty?
      @plan ||= Plan.new(@feed.google_events, @calendar.events, window_start: CentralTime.window_start(@now))
    end

    # @return [Integer] exit code: 0 ok, 1 stopped or some changes failed
    def run
      report
      if plan.removals > MAX_REMOVALS && !@bulk
        @out.puts "ERROR: would remove #{plan.removals} events (limit #{MAX_REMOVALS}); stopping. " \
                  "For the first hand-over run it once with bulk."
        return 1
      end
      return 0 unless @live
      apply
      @out.puts "  applied with #{@errors} error(s)"
      @errors.zero? ? 0 : 1
    end

    private

    def report
      @out.puts "Google Calendar mirror (#{@live ? 'LIVE' : 'dry run'}): feed has #{@feed.vevents.size} events from #{plan.window_start}"
      Plan::KINDS.each { |k| @out.puts "  #{k}: #{plan.public_send(k).size}" }
      plan.delete.each { |e| @out.puts "  DELETE #{CentralTime.date_of(e['start'])} #{e['summary']} | BACKUP #{JSON.generate(e)}" }
      plan.end_series.each { |e| @out.puts "  END SERIES before #{plan.window_start}: #{e['summary']} | BACKUP #{JSON.generate(e)}" }
    end

    def apply
      plan.insert.each { |b| attempt("insert #{b['summary']}") { @calendar.insert(b) } }
      (plan.restore + plan.update).each { |b| attempt("update #{b['summary']}") { @calendar.update(b) } }
      plan.delete.each { |e| attempt("delete #{e['summary']}") { @calendar.delete(e["id"]) } }
      plan.end_series.each do |e|
        attempt("end series #{e['summary']}") { @calendar.set_recurrence(e["id"], Plan.trimmed_recurrence(e, plan.window_start)) }
      end
    end

    # One failed event is reported and the rest still run.
    def attempt(label)
      yield
    rescue StandardError => e
      @errors += 1
      @out.puts "ERROR: #{label}: #{e.message}"
    end
  end
end
