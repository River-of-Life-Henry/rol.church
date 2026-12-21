#!/usr/bin/env ruby
# frozen_string_literal: true

# ==============================================================================
# Sync Events from Planning Center Calendar
# ==============================================================================
#
# Purpose:
#   Fetches events from Planning Center Calendar API, from PAST_DAYS (90)
#   days ago to 12 weeks ahead, and generates JSON data files for the
#   website: upcoming events, and the past 90 days ("Past Events" on /events
#   and group pages: shows a busy church with something for everyone). Also
#   identifies the next "Featured" event for the hello bar notification.
#
# Usage:
#   ruby sync_events.rb
#   bundle exec ruby sync_events.rb
#
# Output Files:
#   src/data/events.json          - Events from 90 days ago to 12 weeks ahead
#                                   (the site splits past/upcoming by end time
#                                   at build: utils/eventFilters.ts)
#   src/data/featured_event.json  - Next featured event for hello bar
#
# Performance:
#   - Fetches event instances first (paginated, 100 per page)
#   - Deduplicates event IDs to minimize API calls
#   - Fetches event details in parallel (8 threads)
#   - Asks only for the window (where[starts_at][gte]/[lte]): ~2-3 pages of instances
#   - Typical runtime: a few seconds (was ~22s when every future instance was paged)
#
# Filtering:
#   - Only events from the "River of Life" calendar (CHURCH_CALENDAR_ID 137221);
#     every other calendar (Regular Services, Reminders, Admin, new ones) is dropped
#   - Only Church Center-visible events
#   - Excludes events with "Hidden" tag
#   - Limited to next 12 weeks
#
# Alerts:
#   - Outputs ALERT: prefix for issues that need attention
#   - Missing featured event
#   - Featured event without description or image
#
# Environment Variables:
#   ROL_PLANNING_CENTER_CLIENT_ID  - Planning Center API token ID
#   ROL_PLANNING_CENTER_SECRET     - Planning Center API token secret
#
# ==============================================================================

require_relative "pco_client"
require_relative "data_file"
require "json"
require "time"
require "parallel"

# Set timezone to Central Time
ENV['TZ'] = 'America/Chicago'
Time.zone = 'America/Chicago' if Time.respond_to?(:zone=)

# Force immediate output
$stdout.sync = true
$stderr.sync = true

OUTPUT_PATH = File.join(__dir__, "..", "src", "data", "events.json")
FEATURED_OUTPUT_PATH = File.join(__dir__, "..", "src", "data", "featured_event.json")

# Parallel threads for API calls
PARALLEL_THREADS = 8

# Lowest public price in dollars from a signup's selection types (nil = unknown)
def lowest_price(selection_types)
  cents = selection_types.filter_map do |t|
    a = t["attributes"] || {}
    a["price_cents"] if a["publicly_available"] != false
  end
  return nil if cents.empty?
  dollars = cents.min / 100.0
  dollars == dollars.to_i ? dollars.to_i : dollars
end

# Convert ISO8601 time to Chicago timezone with offset
def to_chicago_time(iso_string)
  return nil if iso_string.nil?
  # Parse the time and convert to local (Chicago) timezone
  time = Time.parse(iso_string)
  chicago_time = time.getlocal
  # Include offset in output for proper JavaScript parsing
  chicago_time.strftime("%Y-%m-%dT%H:%M:%S%:z")
end

# The ONLY Planning Center calendar the website shows: the main "River of Life"
# calendar (David, 2026-12-20). Regular Services (954), Reminders (714), Admin
# (217921) and any new calendar never reach the events page, the print calendar
# or the home page. The daily PCO calendar checker (phonelive/pco-calendar-all-day-check,
# config.rb calendar_ids) checks the same calendar: change both together.
CHURCH_CALENDAR_ID = "137221"

# Decide which Planning Center calendars feed the website: River of Life only.
# Override with PCO_EVENT_CALENDAR_IDS="137221" only if Planning Center gives the
# calendar a new id. There is no name guessing and no fallback to other calendars:
# if River of Life has no events in the window but other calendars do, the sync
# fails (the last good events.json stays) instead of publishing the wrong calendar.
def select_church_calendars(calendar_counts)
  ids = ENV["PCO_EVENT_CALENDAR_IDS"].to_s.split(",").map(&:strip).reject(&:empty?)
  ids = [CHURCH_CALENDAR_ID] if ids.empty?
  puts "INFO: Calendars with events in the window: #{calendar_counts.map { |id, n| "#{id}=#{n}" }.join(', ')}"
  puts "INFO: Using calendar(s) #{ids.join(', ')} (River of Life only)"
  if calendar_counts.any? && (calendar_counts.keys & ids).empty?
    raise "None of calendar(s) #{ids.join(', ')} (River of Life) has events in the window, but " \
          "#{calendar_counts.keys.compact.join(', ')} do. Has the calendar's id changed? " \
          "Set PCO_EVENT_CALENDAR_IDS and update CHURCH_CALENDAR_ID."
  end
  ids
end

# How far back past events go (the site shows them under the upcoming ones)
PAST_DAYS = 90

def sync_events
  puts "INFO: Starting events sync from Planning Center Calendar"

  api = PCO::Client.api
  events = []
  errors = []

  begin
    now = Time.now
    twelve_weeks_later = now + (12 * 7 * 24 * 60 * 60)
    window_start = now - (PAST_DAYS * 24 * 60 * 60)

    puts "INFO: Fetching events (past #{PAST_DAYS} days and next 12 weeks)..."

    # Step 1: Fetch all event instances with included event data (paginated)
    # Include event data so we can filter by calendar
    all_instances = []
    included_events = {}
    tag_names = {}
    calendar_counts = Hash.new(0)
    candidates = []
    offset = 0
    loop do
      begin
        response = api.calendar.v2.event_instances.get(
          per_page: 100,
          offset: offset,
          filter: "church_center_visible",
          # Only the window the site shows: PAST_DAYS back (Past Events) to
          # 12 weeks ahead. Without the upper bound every future instance
          # (recurring events run years out) was paged through and thrown
          # away: ~20s of the sync.
          "where[starts_at][gte]": window_start.utc.iso8601,
          "where[starts_at][lte]": twelve_weeks_later.utc.iso8601,
          order: "starts_at",
          # Event (description, image, featured, ...) and tags come with the
          # page: no extra request per event (verified 2026-12-07: an
          # instance's tags are its event's tags)
          include: "event,tags"
        )

        instances = response["data"] || []
        puts "INFO: Page at offset #{offset}: #{instances.length} instances from API" if offset.zero? || instances.empty?
        break if instances.empty?

        # Build a lookup of included events by ID
        (response["included"] || []).each do |item|
          included_events[item["id"]] = item if item["type"] == "Event"
          tag_names[item["id"]] = item.dig("attributes", "name") if item["type"] == "Tag"
        end

        # Filter to 12 weeks, default calendar only
        instances.each do |instance|
          attrs = instance["attributes"]
          starts_at = attrs["starts_at"]
          next if starts_at.nil?

          event_time = Time.parse(starts_at) rescue nil
          next if event_time.nil?
          break if event_time > twelve_weeks_later # ordered by starts_at

          # Filter by calendar - only the "River of Life" calendar is kept (select_church_calendars)
          event_id = instance.dig("relationships", "event", "data", "id")
          event_data = included_events[event_id]
          calendar_id = event_data&.dig("relationships", "calendar", "data", "id")
          calendar_counts[calendar_id] += 1
          candidates << [calendar_id, instance]
        end

        offset += 100
        break unless response.dig("links", "next")
        break if candidates.length >= 900 # Limit
      rescue => e
        # A missing page would publish a partial list: fail the whole sync
        # instead (the previous events.json stays as it is).
        raise "Fetching instances page #{offset}: #{e.message}"
      end
    end

    # Keep only the River of Life calendar (CHURCH_CALENDAR_ID).
    keep_calendars = select_church_calendars(calendar_counts)
    candidates.each do |calendar_id, instance|
      all_instances << instance if keep_calendars.include?(calendar_id)
    end
    all_instances = all_instances.first(400)
    puts "INFO: Found #{all_instances.length} event instances, fetching details in parallel..."

    # Step 2: Get unique event IDs to fetch (avoid duplicate API calls)
    event_ids = all_instances.map { |i| i.dig("relationships", "event", "data", "id") }.compact.uniq
    puts "INFO: Fetching details for #{event_ids.length} unique events..."

    # Step 3: Fetch each event's connected groups in parallel (connections
    # can't be included in the page request)
    event_connections = {}
    mutex = Mutex.new

    Parallel.each(event_ids, in_threads: PARALLEL_THREADS) do |event_id|
      connections = api.calendar.v2.events[event_id].event_connections.get["data"] || []
      mutex.synchronize { event_connections[event_id] = connections }
    rescue => e
      mutex.synchronize { errors << "Fetching connections for event #{event_id}: #{e.message}" }
    end

    # Lowest price of each event's Registrations signup, in dollars (search
    # markup: utils/eventSchema.ts). Not fatal: nil = unknown, and the site
    # then says nothing about the cost.
    registration_urls = event_ids.filter_map { |id| included_events[id]&.dig("attributes", "registration_url") }.uniq
    registration_prices = {}
    Parallel.each(registration_urls, in_threads: PARALLEL_THREADS) do |url|
      signup_id = url.to_s[%r{/registrations/events/(\d+)}, 1] or next
      types = api.registrations.v2.signups[signup_id].selection_types.get(per_page: 100)["data"] || []
      price = lowest_price(types)
      mutex.synchronize { registration_prices[url] = price }
    rescue => e
      mutex.synchronize { errors << "Fetching prices for #{url}: #{e.message}" }
    end

    # Step 4: Build events array using cached details
    all_instances.each do |instance|
      attrs = instance["attributes"]
      starts_at = attrs["starts_at"]
      ends_at = attrs["ends_at"]
      all_day = attrs["all_day_event"] || false

      event_id = instance.dig("relationships", "event", "data", "id")
      tags = []
      visible_in_church_center = true
      is_featured = false
      event_image_url = nil
      registration_url = nil
      created_at = nil
      summary = nil
      description = ""

      if event_id && included_events[event_id]
        event_attrs = included_events[event_id]["attributes"] || {}
        visible_in_church_center = event_attrs["visible_in_church_center"] != false

        is_featured = event_attrs["featured"] == true

        # Description lives on the Event, not the EventInstance (instances have no description field)
        description = event_attrs["description"].to_s.strip
        # PCO returns "<div>   </div>" for blank descriptions — treat HTML with no text as empty
        description = "" if description.gsub(/<[^>]*>/, "").gsub("&nbsp;", " ").strip.empty?

        # Get registration URL for ALL events (not just featured)
        registration_url = event_attrs["registration_url"]
        created_at = to_chicago_time(event_attrs["created_at"])

        # Header image for every event: cards show it, and fall back to the group photo without one
        event_image_url = event_attrs["image_url"].to_s.strip
        event_image_url = nil if event_image_url.empty?

        summary = event_attrs["summary"] if is_featured

        tags = (instance.dig("relationships", "tags", "data") || []).filter_map { |t| tag_names[t["id"]] }
      end

      # Connected Planning Center groups (nil = couldn't fetch, so the site falls back to name matching)
      connected_groups = event_connections[event_id]&.filter_map do |conn|
        c = conn["attributes"] || {}
        next unless c["product_name"].to_s.downcase == "groups" || c["connected_to_type"].to_s.downcase == "group"
        { id: c["connected_to_id"].to_s, name: c["connected_to_name"] }
      end

      # Skip events not visible in Church Center or with Hidden tag
      next unless visible_in_church_center
      next if tags.any? { |t| t.downcase.include?("hidden") }

      event_name = attrs["name"] || "Untitled Event"
      slug = event_name.downcase.gsub(/[^a-z0-9\s-]/, '').gsub(/\s+/, '-').gsub(/-+/, '-').gsub(/^-|-$/, '')

      events << {
        id: instance["id"],
        name: event_name,
        slug: slug,
        description: description,
        summary: summary,
        startsAt: to_chicago_time(starts_at),
        endsAt: to_chicago_time(ends_at),
        location: attrs["location"] || "",
        allDay: all_day,
        tags: tags,
        groups: connected_groups,
        featured: is_featured,
        imageUrl: event_image_url,
        registrationUrl: registration_url,
        registrationPrice: registration_prices[registration_url],
        createdAt: created_at
      }
    end

    # Sort by start date
    events.sort_by! { |e| e[:startsAt] }

    upcoming = events.count { |e| Time.parse(e[:endsAt] || e[:startsAt]) >= now }
    puts "SUCCESS: Found #{upcoming} upcoming events and #{events.length - upcoming} from the past #{PAST_DAYS} days"

    # Report any errors encountered
    if errors.any?
      puts "WARN: #{errors.length} non-fatal errors during sync:"
      errors.first(5).each { |e| puts "  - #{e}" }
    end

    # Find the next featured event (first one in sorted list that is featured)
    # (upcoming only: events.json now also holds the past PAST_DAYS days)
    featured_event = events.find { |e| e[:featured] && Time.parse(e[:endsAt] || e[:startsAt]) >= now }
    if featured_event
      puts "INFO: Featured event found: #{featured_event[:name]}"

      # Validate featured event has required content - output as ALERT for email
      alerts = []

      desc = featured_event[:description] || ""
      summary_text = featured_event[:summary] || ""
      combined_text = (desc + summary_text).gsub(/<[^>]*>/, '').strip
      if combined_text.empty?
        alerts << "no description"
      elsif combined_text.length < 50
        alerts << "very short description (#{combined_text.length} chars)"
      end

      if featured_event[:imageUrl].nil? || featured_event[:imageUrl].strip.empty?
        alerts << "no header image"
      end

      if alerts.any?
        # Output as ALERT: prefix so sync_all.rb can capture it for email
        puts "ALERT: Featured event '#{featured_event[:name]}' has issues: #{alerts.join(', ')}. Please update in Planning Center Calendar."
      end
    else
      # Output as ALERT: prefix so sync_all.rb can capture it for email
      puts "ALERT: No featured event is set in Planning Center. The hello bar will be empty. Please mark an upcoming event as 'Featured' in Calendar."
    end

    # Write events data JSON
    data_dir = File.dirname(OUTPUT_PATH)
    Dir.mkdir(data_dir) unless Dir.exist?(data_dir)

    DataFile.write_json(OUTPUT_PATH, {
      updated_at: Time.now.iso8601,
      events: events
    }, never_empty: "events")
    puts "INFO: Generated events.json"

    # Write featured event JSON (for hello bar)
    DataFile.write_json(FEATURED_OUTPUT_PATH, {
      updated_at: Time.now.iso8601,
      event: featured_event
    })
    puts "INFO: Generated featured_event.json"

    return events.any?

  rescue => e
    puts "ERROR syncing events: #{e.message}"
    puts "ERROR class: #{e.class}"
    puts e.backtrace.first(10).join("\n")
    return false
  end
end

if __FILE__ == $0
  puts "Syncing events from Planning Center Calendar..."
  success = sync_events
  if success
    puts "Done!"
    exit 0
  else
    puts "Failed to sync events (or no events found)"
    exit 1
  end
end
