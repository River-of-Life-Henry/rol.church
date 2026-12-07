# frozen_string_literal: true

# ==============================================================================
# Sync Queue: debounce many change signals into ONE website sync
# ==============================================================================
#
# Problem: one edit in Planning Center can fire a burst of webhooks (a group
# edit + 5 memberships, or a calendar poll seeing 3 events change), and a
# GitHub sync takes ~20 seconds plus ~1 minute to deploy. We want one sync
# after the burst, not ten.
#
# Rule ("trailing debounce with a ceiling"):
#   - Every signal is recorded, and a check is scheduled QUIET_SECONDS later.
#   - The sync starts once no new signal has arrived for QUIET_SECONDS (60 s;
#     was 3 min until 2026-12-07, when the sync itself got ~4x faster)
#   - ...or MAX_WAIT_SECONDS (15 min) after the first signal of the burst, so
#     a steady stream of edits can't postpone the sync forever.
#
# How (100% serverless, no servers or always-on processes):
#
#   signal ──► DynamoDB "pending" item         SQS delay queue (60 s)  
#              last_at = now                   message {at: now}
#              first_at = first_at || now                │
#              sources += [pco|cloudflare]               ▼  (60 s later) 
#                                                 SyncQueue#process
#                                                 quiet or overdue?
#                                                  ├─ no:  this message is stale
#                                                  │       (a newer one is coming) → drop
#                                                  └─ yes: GitHub workflow_dispatch,
#                                                          then clear "pending"
#
#   - The dispatcher Lambda runs with reserved concurrency 1, and every write
#     is conditional, so two checks can never both dispatch the same burst.
#   - A failed dispatch raises: SQS retries the message (5 times, then the
#     dead-letter queue), and "pending" stays, so ChangeWatch's 5-minute poll
#     (#flush_stale) also retries it. A burst can't be silently lost.
#   - GitHub's own concurrency group (daily-sync.yml) keeps at most one sync
#     running and one waiting, as a second safety net.
#
# Table item (rol-sync-state-<stage>, key id = "pending"):
#   first_at, last_at  Integer epoch ms
#   sources            String Set ("pco", "cloudflare")
#   reasons            String Set (event names, for the run's title/log)
#   signals            Integer count
# Item id = "last_dispatch" records the last sync started (for monitoring).
# ==============================================================================

require "json"
require_relative "sync_rules"

class SyncQueue
  QUIET_SECONDS = Integer(ENV.fetch("SYNC_QUIET_SECONDS", "60"))
  MAX_WAIT_SECONDS = Integer(ENV.fetch("SYNC_MAX_WAIT_SECONDS", "900"))
  # SQS may deliver a delayed message a moment early or late
  TOLERANCE_MS = 1_500
  PENDING = "pending"

  # @param dynamodb [Aws::DynamoDB::Client]
  # @param sqs [Aws::SQS::Client]
  # @param github [#dispatch_sync_workflow] (GithubTrigger)
  # @param table [String] state table name
  # @param queue_url [String] SQS delay queue URL
  # @param clock [#call] returns epoch ms (injectable for tests)
  def initialize(dynamodb:, sqs:, github:, table: ENV["SYNC_STATE_TABLE"], queue_url: ENV["SYNC_QUEUE_URL"], clock: -> { (Time.now.to_f * 1000).to_i })
    @db = dynamodb
    @sqs = sqs
    @github = github
    @table = table
    @queue_url = queue_url
    @clock = clock
  end

  # Record a change signal and schedule the debounce check.
  #
  # @param source [String] "pco" or "cloudflare" (SyncRules)
  # @param reason [String] short label, e.g. "groups.v2.events.group.updated"
  # @return [Integer] epoch ms of this signal
  def enqueue(source:, reason:)
    now = @clock.call
    @db.update_item(
      table_name: @table,
      key: { "id" => PENDING },
      update_expression: "SET last_at = :now, first_at = if_not_exists(first_at, :now), " \
                         "signals = if_not_exists(signals, :zero) + :one ADD sources :src, reasons :why",
      expression_attribute_values: {
        ":now" => now, ":zero" => 0, ":one" => 1,
        ":src" => Set[source], ":why" => Set[reason.to_s[0, 120]]
      }
    )
    schedule_check(now, QUIET_SECONDS)
    now
  end

  # Handle one delayed check message (SQS → Lambda).
  #
  # @param at [Integer] epoch ms the message was scheduled for
  # @return [Symbol] :idle, :stale, :rescheduled or :dispatched
  def process(at:)
    pending = read_pending
    return :idle unless pending&.key?("first_at")

    now = @clock.call
    last_at = pending["last_at"].to_i
    first_at = pending["first_at"].to_i
    quiet = now - last_at >= QUIET_SECONDS * 1000 - TOLERANCE_MS
    overdue = now - first_at >= MAX_WAIT_SECONDS * 1000 - TOLERANCE_MS

    unless quiet || overdue
      # Only the message for the LATEST signal keeps the burst alive. If it
      # arrived early (SQS delays are approximate), check again a bit later.
      return :stale unless at.to_i >= last_at
      schedule_check(last_at, [((last_at + QUIET_SECONDS * 1000 - now) / 1000.0).ceil, 1].max)
      return :rescheduled
    end

    dispatch(pending, now)
  end

  # Safety net, called by ChangeWatch every poll: dispatch a burst whose
  # checks were lost or kept failing.
  #
  # @return [Symbol, nil] :dispatched or nil
  def flush_stale
    pending = read_pending
    return nil unless pending&.key?("first_at")
    now = @clock.call
    return nil unless now - pending["last_at"].to_i >= (QUIET_SECONDS + 120) * 1000 ||
                      now - pending["first_at"].to_i >= (MAX_WAIT_SECONDS + 120) * 1000
    dispatch(pending, now)
  end

  # Current pending burst, for monitoring/tests.
  def read_pending
    @db.get_item(table_name: @table, key: { "id" => PENDING }, consistent_read: true).item
  end

  private

  def schedule_check(at, delay_seconds)
    @sqs.send_message(
      queue_url: @queue_url,
      message_body: JSON.generate({ at: at }),
      delay_seconds: [[delay_seconds, 0].max, 900].min
    )
  end

  def dispatch(pending, now)
    sources = Array(pending["sources"]).map(&:to_s)
    reasons = Array(pending["reasons"]).map(&:to_s).sort
    sync_source = SyncRules.combine(sources)
    label = "#{reasons.first(3).join(', ')}#{reasons.length > 3 ? " +#{reasons.length - 3}" : ''}"

    result = @github.dispatch_sync_workflow(triggered_by: "webhook: #{label}"[0, 100], sync_source: sync_source)
    raise "GitHub dispatch failed: #{result[:error]}" unless result[:success]

    clear_pending(pending, now)
    @db.put_item(table_name: @table, item: {
      "id" => "last_dispatch", "at" => now, "sync_source" => sync_source,
      "signals" => pending["signals"].to_i, "reasons" => reasons.first(50).join("\n"),
      "waited_ms" => now - pending["first_at"].to_i
    })
    puts "INFO: Sync dispatched (#{sync_source}) after #{pending["signals"].to_i} signal(s): #{label}"
    :dispatched
  end

  # Remove the burst we just synced. If a new signal arrived meanwhile, keep
  # it pending as a NEW burst (its own check message is already scheduled).
  def clear_pending(pending, now)
    @db.update_item(
      table_name: @table,
      key: { "id" => PENDING },
      update_expression: "REMOVE first_at, sources, reasons, signals",
      condition_expression: "last_at = :seen",
      expression_attribute_values: { ":seen" => pending["last_at"] }
    )
  rescue Aws::DynamoDB::Errors::ConditionalCheckFailedException
    @db.update_item(
      table_name: @table,
      key: { "id" => PENDING },
      update_expression: "SET first_at = :now",
      expression_attribute_values: { ":now" => now }
    )
  end
end
