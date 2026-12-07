# frozen_string_literal: true

# In-memory stand-ins for the AWS clients SyncQueue / ChangeWatch use, so the
# debounce logic can be tested (and replayed over real webhook history)
# without AWS. They implement only the calls and expressions our code makes.

require "set"
require "json"

module Aws
  module DynamoDB
    module Errors
      class ConditionalCheckFailedException < StandardError; end
      class ServiceError < StandardError; end
    end
  end
end

Result = Struct.new(:item)

class FakeDynamoDB
  attr_reader :items

  def initialize
    @items = {}
  end

  def get_item(table_name:, key:, consistent_read: false)
    item = @items[key["id"]]
    Result.new(item && Marshal.load(Marshal.dump(item)))
  end

  def put_item(table_name:, item:)
    @items[item["id"]] = Marshal.load(Marshal.dump(item))
  end

  def update_item(table_name:, key:, update_expression:, expression_attribute_values: {}, condition_expression: nil)
    id = key["id"]
    item = @items[id] ||= { "id" => id }
    v = expression_attribute_values
    if condition_expression == "last_at = :seen" && item["last_at"] != v[":seen"]
      raise Aws::DynamoDB::Errors::ConditionalCheckFailedException, "condition"
    end
    case update_expression
    when /\ASET last_at = :now, first_at = if_not_exists/
      item["last_at"] = v[":now"]
      item["first_at"] ||= v[":now"]
      item["signals"] = (item["signals"] || 0) + 1
      item["sources"] = (item["sources"] || Set.new) | v[":src"]
      item["reasons"] = (item["reasons"] || Set.new) | v[":why"]
    when "REMOVE first_at, sources, reasons, signals"
      %w[first_at sources reasons signals].each { |k| item.delete(k) }
    when "SET first_at = :now"
      item["first_at"] = v[":now"]
    else
      raise "FakeDynamoDB: unsupported update #{update_expression}"
    end
    nil
  end
end

class FakeSQS
  attr_reader :messages

  def initialize(clock)
    @clock = clock
    @messages = [] # [deliver_at_ms, body]
  end

  def send_message(queue_url:, message_body:, delay_seconds: 0)
    @messages << [@clock.call + delay_seconds * 1000, message_body]
  end

  # Messages due by now (removed from the queue)
  def due
    ready, @messages = @messages.partition { |at, _| at <= @clock.call }
    ready.sort_by(&:first)
  end

  def next_at
    @messages.map(&:first).min
  end
end

class FakeGithub
  attr_reader :calls
  attr_accessor :fail_next

  def initialize(clock)
    @clock = clock
    @calls = []
    @fail_next = 0
  end

  def dispatch_sync_workflow(triggered_by:, sync_source:)
    if @fail_next.positive?
      @fail_next -= 1
      return { success: false, error: "GitHub API error: 500" }
    end
    @calls << { at: @clock.call, sync_source: sync_source, triggered_by: triggered_by }
    { success: true }
  end
end

class FakeClock
  attr_accessor :ms

  def initialize(ms = 1_700_000_000_000)
    @ms = ms
  end

  def call
    @ms
  end

  def advance(seconds)
    @ms += (seconds * 1000).to_i
  end
end
