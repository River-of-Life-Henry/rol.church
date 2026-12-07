# frozen_string_literal: true

require "json"
require "net/http"
require "uri"
require "digest"
require_relative "central_time"

module GoogleCalendarMirror
  # Planning Center's iCal feed, read and turned into Google event bodies.
  #
  # Only what that feed uses is handled: SUMMARY, DESCRIPTION, LOCATION, URL,
  # UID, DTSTART/DTEND as all-day DATEs or local DATE-TIMEs with a TZID
  # (one VEVENT per date, no repeat rules).
  class IcalFeed
    ID_PREFIX = "pco"

    # @param text [String] the .ics document
    def initialize(text)
      @text = text
    end

    # @param url [String] https:// or webcal://
    # @return [IcalFeed]
    def self.fetch(url)
      uri = URI(url.sub(%r{\Awebcal://}, "https://"))
      res = Net::HTTP.start(uri.host, uri.port, use_ssl: true, open_timeout: 10, read_timeout: 60) do |h|
        h.request(Net::HTTP::Get.new(uri, "User-Agent" => "rol-website google-calendar-mirror"))
      end
      raise "iCal feed: HTTP #{res.code}" unless res.is_a?(Net::HTTPSuccess)
      new(res.body.force_encoding("UTF-8"))
    end

    # Google event id for an iCal UID: stable and valid (base32hex characters).
    #
    # @param uid [String]
    # @return [String]
    def self.google_id(uid)
      "#{ID_PREFIX}#{Digest::SHA1.hexdigest(uid)[0, 32]}"
    end

    # @return [Array<Hash>] { "UID"=>..., "DTSTART"=>{value:, date:, tzid:}, ... }
    def vevents
      @vevents ||= parse
    end

    # @return [Hash{String=>Hash}] Google id → the event body Google should hold
    def google_events
      vevents.each_with_object({}) do |v, out|
        next unless v["UID"] && v["DTSTART"]
        body = {
          "id" => self.class.google_id(v["UID"]),
          "summary" => v["SUMMARY"].to_s,
          "description" => v["DESCRIPTION"].to_s,
          "location" => v["LOCATION"].to_s,
          "start" => google_time(v["DTSTART"]),
          "end" => google_time(v["DTEND"] || v["DTSTART"]),
          "status" => "confirmed"
        }
        body["source"] = { "title" => "Planning Center", "url" => v["URL"] } if v["URL"].to_s.start_with?("http")
        body["extendedProperties"] = { "private" => { "source" => "pco-ical", "uid" => v["UID"] } }
        out[body["id"]] = body
      end
    end

    private

    # RFC 5545 line unfolding + text unescaping.
    def parse
      events = []
      cur = nil
      @text.gsub("\r\n", "\n").gsub(/\n[ \t]/, "").split("\n").each do |line|
        case line
        when "BEGIN:VEVENT" then cur = {}
        when "END:VEVENT" then (events << cur) && (cur = nil)
        else
          next unless cur
          head, value = line.split(":", 2)
          next unless value
          name, *params = head.split(";")
          p = params.to_h { |kv| kv.split("=", 2) }
          cur[name] =
            if %w[DTSTART DTEND].include?(name)
              { value: value, date: p["VALUE"] == "DATE" || value.match?(/\A\d{8}\z/), tzid: p["TZID"] }
            else
              unescape(value)
            end
        end
      end
      events
    end

    def unescape(v)
      v.gsub(/\\([nN,;\\])/) { Regexp.last_match(1).casecmp?("n") ? "\n" : Regexp.last_match(1) }
    end

    # iCal DATE end is exclusive, the same as Google's, so dates copy as-is.
    def google_time(t)
      v = t[:value]
      return { "date" => "#{v[0, 4]}-#{v[4, 2]}-#{v[6, 2]}" } if t[:date]
      iso = "#{v[0, 4]}-#{v[4, 2]}-#{v[6, 2]}T#{v[9, 2]}:#{v[11, 2]}:#{v[13, 2]}"
      return { "dateTime" => "#{iso}Z" } if v.end_with?("Z")
      { "dateTime" => iso, "timeZone" => t[:tzid] || CentralTime::ZONE }
    end
  end
end
