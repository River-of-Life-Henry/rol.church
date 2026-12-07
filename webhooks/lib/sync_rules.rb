# frozen_string_literal: true

# ==============================================================================
# Sync Rules: which incoming events should re-sync the website
# ==============================================================================
#
# One place that answers "does this webhook change anything the website
# shows?" Everything the site reads (scripts/sync_*.rb) maps to a source here:
#
#   Website data (file)               Read from                    Change signal
#   --------------------------------  ---------------------------  ---------------------------------
#   events.json, featured_event.json  PCO Calendar                 ChangeWatch poll (Calendar has
#                                                                  no event webhooks) + event_request.*
#   groups.json, public/groups/       PCO Groups (+ leaders' info) groups.v2 group.* / membership.*
#   team.json, public/team/           PCO People                   people.v2 person.* / field_datum.*
#   hero_images.json, public/hero/    PCO Services Media           ChangeWatch poll (no webhook)
#   cloudflare_video.json, live.astro Cloudflare Stream (+ plans)  Stream "video ready" webhook;
#                                                                  live input disconnected
#   reviews.json, facebook photos     Google / Facebook            6-hourly schedule only
#
# Facts behind this table (verified 2026-12-07):
#   - PCO's webhook catalog (/webhooks/v2/available_events, 107 events) has
#     NO Calendar event/instance events, only calendar event_request.*
#   - 90 days of logged deliveries (9,556 PCO webhooks) were ~85% noise for
#     the site: people list.refreshed, workflow_*, list_result.*, Services
#     plan/plan_item churn. Those are not subscribed any more.
#
# Each relevant event returns a SOURCE:
#   "pco"        -> the GitHub sync runs every Planning Center script
#   "cloudflare" -> the GitHub sync runs only the Cloudflare video script
# A batch that mixes both runs the full sync ("all").
# ==============================================================================

module SyncRules
  # Planning Center webhook events the site cares about. The webhook setup
  # script (scripts/verify_and_setup_webhooks.rb) subscribes to exactly these.
  PCO_EVENTS = %w[
    calendar.v2.events.event_request.approved
    calendar.v2.events.event_request.created
    calendar.v2.events.event_request.destroyed
    calendar.v2.events.event_request.updated
    groups.v2.events.group.created
    groups.v2.events.group.destroyed
    groups.v2.events.group.updated
    groups.v2.events.membership.created
    groups.v2.events.membership.destroyed
    groups.v2.events.membership.updated
    people.v2.events.person.created
    people.v2.events.person.destroyed
    people.v2.events.person.updated
    people.v2.events.field_datum.created
    people.v2.events.field_datum.destroyed
    people.v2.events.field_datum.updated
  ].freeze

  # Cloudflare Stream Live Input notification events (Notifications webhook)
  LIVE_CONNECTED = "live_input.connected"
  LIVE_DISCONNECTED = "live_input.disconnected"

  class << self
    # The event name of a Planning Center delivery. Verified on a real
    # delivery (2026-12-07): X-PCO-Webhooks-Name is the event name
    # ("people.v2.events.person.updated"); X-PCO-Webhooks-Event is the
    # delivery's UUID, NOT the name. The body's data[0].attributes.name is
    # the fallback.
    #
    # @param headers [Hash] lowercase keys
    # @param payload [Hash]
    # @return [String, nil]
    def pco_event_name(headers, payload)
      headers["x-pco-webhooks-name"] || payload.dig("data", 0, "attributes", "name")
    end

    # @param source [String] "pco", "cloudflare" or "cloudflare-live"
    # @param event_type [String] e.g. "groups.v2.events.group.updated"
    # @param payload [Hash] parsed body
    # @return [String, nil] sync source ("pco"/"cloudflare") or nil = ignore
    def sync_source_for(source, event_type, payload = {})
      case source
      when "pco"
        PCO_EVENTS.include?(event_type) ? "pco" : nil
      when "cloudflare"
        # Stream video webhook: only a finished, playable video matters
        payload["readyToStream"] == true || payload.dig("status", "state") == "ready" ? "cloudflare" : nil
      when "cloudflare-live"
        # Going live needs no rebuild (the site checks the live input itself);
        # stopping does: the recording replaces "latest service" once ready.
        event_type == LIVE_DISCONNECTED ? "cloudflare" : nil
      end
    end

    # Combine the sources of every event in one debounced batch.
    #
    # @param sources [Array<String>]
    # @return [String] "pco", "cloudflare" or "all"
    def combine(sources)
      uniq = sources.compact.uniq
      return uniq.first if uniq.length == 1
      "all"
    end
  end
end
