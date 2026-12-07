# frozen_string_literal: true

# Run: ruby webhooks/test/sync_queue_test.rb   (no gems, no AWS)
# These tests use a 3-minute quiet period (their timings are written for it);
# production uses SyncQueue's default (60 s).
ENV["SYNC_QUIET_SECONDS"] = "180"

require "minitest/autorun"
require_relative "fakes"
require_relative "../lib/sync_queue"
require_relative "../lib/change_watch"
require_relative "../lib/webhook_verifier"

class SyncQueueTest < Minitest::Test
  def setup
    @clock = FakeClock.new
    @db = FakeDynamoDB.new
    @sqs = FakeSQS.new(@clock)
    @gh = FakeGithub.new(@clock)
    @q = SyncQueue.new(dynamodb: @db, sqs: @sqs, github: @gh, table: "t", queue_url: "q", clock: @clock)
  end

  # Advance time, delivering due SQS messages like the Lambda trigger would
  # (a raised error puts the message back, retried 60 s later).
  def run_for(seconds)
    stop = @clock.ms + seconds * 1000
    loop do
      nxt = @sqs.next_at
      break if nxt.nil? || nxt > stop
      @clock.ms = [nxt, @clock.ms].max
      @sqs.due.each do |_, body|
        @q.process(at: JSON.parse(body)["at"])
      rescue RuntimeError
        @sqs.send_message(queue_url: "q", message_body: body, delay_seconds: 60)
      end
    end
    @clock.ms = stop
  end

  def test_single_signal_syncs_once_after_three_quiet_minutes
    @q.enqueue(source: "pco", reason: "groups.v2.events.group.updated")
    run_for(179)
    assert_empty @gh.calls, "must wait 3 minutes"
    run_for(5)
    assert_equal 1, @gh.calls.length
    assert_equal "pco", @gh.calls[0][:sync_source]
    assert_nil @q.read_pending["first_at"], "burst cleared"
  end

  def test_burst_of_ten_makes_one_sync_after_the_last
    10.times do |i|
      @q.enqueue(source: "pco", reason: "membership.created #{i}")
      run_for(12)
    end
    last = @clock.ms - 12_000
    run_for(600)
    assert_equal 1, @gh.calls.length
    assert_in_delta last + 180_000, @gh.calls[0][:at], 2_000
  end

  def test_steady_stream_is_capped_by_max_wait
    # A signal every 60 s for 40 minutes never goes quiet
    40.times do
      @q.enqueue(source: "pco", reason: "person.updated")
      run_for(60)
    end
    run_for(600)
    times = @gh.calls.map { |c| c[:at] }
    assert_operator times.length, :>=, 3
    assert_operator times.length, :<=, 4
    # While the stream lasts, syncs are ~15 min apart (the ceiling); the last
    # one comes 3 quiet minutes after the stream stops.
    times[0..-2].each_cons(2) { |a, b| assert_operator b - a, :>=, 14 * 60_000 }
  end

  def test_mixed_sources_run_the_full_sync
    @q.enqueue(source: "pco", reason: "a")
    @q.enqueue(source: "cloudflare", reason: "b")
    run_for(200)
    assert_equal "all", @gh.calls.last[:sync_source]
  end

  def test_failed_dispatch_is_retried_and_not_lost
    @gh.fail_next = 2
    @q.enqueue(source: "cloudflare", reason: "video.ready")
    run_for(185)
    assert_empty @gh.calls
    refute_nil @q.read_pending["first_at"], "still pending after a failure"
    run_for(200)
    assert_equal 1, @gh.calls.length
  end

  def test_signal_during_dispatch_starts_a_new_burst
    @q.enqueue(source: "pco", reason: "first")
    @clock.advance(181)
    # A new signal lands between reading "pending" and clearing it
    gh = @gh
    queue = @q
    def gh.dispatch_sync_workflow(**kw)
      @raced ||= (@q_ref.enqueue(source: "pco", reason: "during") && true)
      super
    end
    gh.instance_variable_set(:@q_ref, queue)
    @sqs.due.each { |_, body| @q.process(at: JSON.parse(body)["at"]) }
    assert_equal 1, @gh.calls.length
    refute_nil @q.read_pending["first_at"], "the new signal is still pending"
    run_for(200)
    assert_equal 2, @gh.calls.length
  end

  def test_early_delivery_is_rescheduled_not_dropped
    @q.enqueue(source: "pco", reason: "x")
    @sqs.messages.clear
    @clock.advance(100) # message for the latest signal arrives 80 s early
    assert_equal :rescheduled, @q.process(at: @q.read_pending["last_at"])
    run_for(120)
    assert_equal 1, @gh.calls.length
  end

  def test_flush_stale_recovers_lost_messages
    @q.enqueue(source: "pco", reason: "x")
    @sqs.messages.clear # every check message lost
    @clock.advance(200)
    assert_nil @q.flush_stale, "not stale yet"
    @clock.advance(120)
    assert_equal :dispatched, @q.flush_stale
    assert_equal 1, @gh.calls.length
  end

  def test_idle_when_nothing_pending
    assert_equal :idle, @q.process(at: 0)
  end
end

class PcoEventNameTest < Minitest::Test
  # Headers exactly as a real PCO delivery sent them (2026-12-07)
  def test_uses_the_name_header_not_the_delivery_uuid
    headers = { "x-pco-webhooks-event" => "c1d7e378-9e4d-4bd3-8d98-44bf8290812c",
                "x-pco-webhooks-name" => "people.v2.events.person.updated" }
    assert_equal "people.v2.events.person.updated", SyncRules.pco_event_name(headers, {})
    assert_equal "pco", SyncRules.sync_source_for("pco", SyncRules.pco_event_name(headers, {}))
  end

  def test_falls_back_to_the_body
    payload = { "data" => [{ "attributes" => { "name" => "groups.v2.events.group.updated" } }] }
    assert_equal "groups.v2.events.group.updated", SyncRules.pco_event_name({}, payload)
  end
end

class CloudflareLiveTest < Minitest::Test
  ID = "7b2cc63f97205c30dfa1b6c1ed7c8a93"

  def body(event, id = ID)
    JSON.generate({ data: { notification_name: "Stream Live Input", input_id: id, event_type: event } })
  end

  def verify(b, live:, headers: {})
    WebhookVerifier.send(:verify_cloudflare_live, b, headers, lifecycle: -> { { "live" => live } })
  end

  def setup
    ENV.delete("CLOUDFLARE_LIVE_WEBHOOK_SECRET")
    WebhookVerifier.define_singleton_method(:sleep) { |_| nil }
  end

  def test_confirmed_by_cloudflare_status
    assert verify(body("live_input.connected"), live: true)
    assert verify(body("live_input.disconnected"), live: false)
  end

  def test_forged_or_stale_is_rejected
    refute verify(body("live_input.connected"), live: false)
    refute verify(body("live_input.disconnected"), live: true)
    refute verify(body("live_input.connected", "someone-elses-input"), live: true)
  end

  def test_secret_mode_when_configured
    ENV["CLOUDFLARE_LIVE_WEBHOOK_SECRET"] = "s3cret"
    assert verify(body("live_input.connected"), live: false, headers: { "cf-webhook-auth" => "s3cret" })
    refute verify(body("live_input.connected"), live: true, headers: { "cf-webhook-auth" => "nope" })
  ensure
    ENV.delete("CLOUDFLARE_LIVE_WEBHOOK_SECRET")
  end
end

class ChangeWatchTest < Minitest::Test
  class Queue
    attr_reader :signals
    def initialize; @signals = []; end
    def enqueue(source:, reason:); @signals << [source, reason]; end
  end

  def setup
    @db = FakeDynamoDB.new
    @q = Queue.new
    @now = Time.utc(2026, 12, 7, 18, 0, 0)
    @state = {
      events_newest: "2026-12-06T13:24:22Z", instances_newest: "2026-12-06T13:24:22Z",
      events: 351, upcoming: 120, media: [["1", "2026-01-01T00:00:00Z"]]
    }
  end

  def pco
    lambda do |path|
      case path
      when %r{\A/calendar/v2/events\?per_page=25} then { "data" => [{ "attributes" => { "updated_at" => @state[:events_newest] } }] }
      when %r{\A/calendar/v2/event_instances\?per_page=25} then { "data" => [{ "attributes" => { "updated_at" => @state[:instances_newest] } }] }
      when %r{\A/calendar/v2/events\?per_page=1} then { "meta" => { "total_count" => @state[:events] } }
      when %r{\A/calendar/v2/event_instances\?per_page=1} then { "meta" => { "total_count" => @state[:upcoming] } }
      when %r{/attachments} then { "data" => @state[:media].map { |id, u| { "id" => id, "attributes" => { "updated_at" => u } } } }
      else raise "unexpected #{path}"
      end
    end
  end

  def watch(now = @now)
    ChangeWatch.new(dynamodb: @db, queue: @q, pco_get: pco, table: "t", media_id: "42", now: now)
  end

  def test_first_run_is_a_baseline
    r = watch.run
    assert r[:baseline]
    assert_empty @q.signals
  end

  def test_no_change_no_signal
    watch.run
    r = watch(@now + 300).run
    assert_empty r[:changed]
    assert_empty @q.signals
  end

  def test_each_kind_of_change_signals_once
    watch.run
    { events_newest: "2026-12-07T17:59:00Z", instances_newest: "2026-12-07T17:59:30Z",
      events: 350, upcoming: 121, media: [["1", "2026-01-01T00:00:00Z"], ["2", "2026-12-07T17:00:00Z"]] }.each do |k, v|
      @q.signals.clear
      @state[k] = v
      r = watch(@now + 300).run
      refute_empty r[:changed], "#{k} change not seen"
      assert_equal 1, @q.signals.length, "one signal per run (#{k})"
    end
  end

  def test_failing_check_keeps_old_value_and_does_not_signal
    watch.run
    broken = ->(path) { path.include?("attachments") ? raise("PCO 503") : pco.call(path) }
    r = ChangeWatch.new(dynamodb: @db, queue: @q, pco_get: broken, table: "t", media_id: "42", now: @now + 300).run
    assert_equal 1, r[:errors].length
    assert_empty @q.signals
    r = watch(@now + 600).run
    assert_empty r[:changed], "recovered without a false change"
  end

  def test_overnight_runs_every_15_minutes
    # 11:07 PM CST = 05:07 UTC
    refute ChangeWatch.new(dynamodb: @db, queue: @q, pco_get: pco, table: "t", now: Time.utc(2026, 12, 8, 5, 7)).due?
    assert ChangeWatch.new(dynamodb: @db, queue: @q, pco_get: pco, table: "t", now: Time.utc(2026, 12, 8, 5, 16)).due?
    assert ChangeWatch.new(dynamodb: @db, queue: @q, pco_get: pco, table: "t", now: Time.utc(2026, 12, 7, 18, 7)).due?
  end
end
