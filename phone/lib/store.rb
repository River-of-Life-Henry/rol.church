# frozen_string_literal: true

require "aws-sdk-dynamodb"

# Short-lived memory (DynamoDB): one row per call or text, so a retry never saves or replies twice,
# and one row per number for "did we already auto-reply today?". Rows delete themselves after 14 days.
class Store
  KEEP = 14 * 86_400

  def initialize(table, client: Aws::DynamoDB::Client.new)
    @table = table
    @db = client
  end

  def get(key)
    @db.get_item(table_name: @table, key: { "pk" => key }, consistent_read: true).item || {}
  end

  def merge(key, fields)
    fields = fields.compact.transform_keys(&:to_s)
    return if fields.empty?
    names = { "#ttl" => "expires_at" }
    values = { ":ttl" => Time.now.to_i + KEEP }
    sets = ["#ttl = :ttl"]
    fields.each_with_index { |(k, v), i| names["#f#{i}"] = k; values[":v#{i}"] = v; sets << "#f#{i} = :v#{i}" }
    @db.update_item(table_name: @table, key: { "pk" => key }, update_expression: "SET #{sets.join(', ')}",
                    expression_attribute_names: names, expression_attribute_values: values)
  end

  # true for the first caller only, until `seconds` pass
  def claim(key, seconds)
    now = Time.now.to_i
    @db.put_item(table_name: @table, item: { "pk" => key, "until" => now + seconds, "expires_at" => now + seconds + 3600 },
                 condition_expression: "attribute_not_exists(pk) OR #u < :now",
                 expression_attribute_names: { "#u" => "until" }, expression_attribute_values: { ":now" => now })
    true
  rescue Aws::DynamoDB::Errors::ConditionalCheckFailedException
    false
  end

  def release(key)
    @db.delete_item(table_name: @table, key: { "pk" => key })
  end
end
