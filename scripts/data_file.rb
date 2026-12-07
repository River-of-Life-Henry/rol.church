# frozen_string_literal: true

require "json"

# ==============================================================================
# DataFile: write the synced JSON files (src/data/*.json) only when they change
# ==============================================================================
#
# Every sync script stamps its file with "updated_at". Writing a fresh stamp on
# every run made each sync commit and redeploy the whole site even when nothing
# else changed (2026-12-07: 13 of the last 36 automated commits were
# timestamp-only). DataFile keeps the previous stamp when the rest of the data
# is identical, so an unchanged sync leaves the file byte-for-byte as it was.
#
# It also refuses to replace a list that had items with an empty one
# (`never_empty:`): an empty result almost always means a failed fetch, and
# writing it would blank that page on the live site. The old file is kept and
# an ERROR line marks the sync as failed.
#
# Usage:
#   DataFile.write_json(OUTPUT_PATH, { updated_at: Time.now.iso8601, events: events }, never_empty: "events")
# ==============================================================================
module DataFile
  STAMP_KEYS = %w[updated_at].freeze

  module_function

  # @param path [String]
  # @param data [Hash, Array] symbol or string keys
  # @param never_empty [String, nil] key whose list must not go from items to none
  # @return [Boolean] true when the file's contents changed
  def write_json(path, data, never_empty: nil)
    data = JSON.parse(JSON.generate(data)) # string keys, same as the file
    old = read(path)
    if never_empty && Array(data[never_empty]).empty? && old.is_a?(Hash) && Array(old[never_empty]).any?
      puts "ERROR: #{File.basename(path)}: got no #{never_empty} (had #{old[never_empty].size}); kept the previous file"
      return false
    end
    if old.is_a?(Hash) && data.is_a?(Hash) && without_stamps(old) == without_stamps(data)
      STAMP_KEYS.each { |k| data[k] = old[k] if old.key?(k) && data.key?(k) }
    end
    text = JSON.pretty_generate(data)
    return false if File.exist?(path) && File.read(path) == text
    File.write(path, text)
    true
  end

  # @return [Object, nil] parsed JSON, nil when missing or unreadable
  def read(path)
    File.exist?(path) ? JSON.parse(File.read(path)) : nil
  rescue JSON::ParserError
    nil
  end

  def without_stamps(hash) = hash.reject { |k, _| STAMP_KEYS.include?(k) }
end
