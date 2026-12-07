# frozen_string_literal: true

# Unit tests for scripts/photo_fingerprint.rb (no image tools needed)
#   ruby scripts/test/photo_fingerprint_test.rb

require "minitest/autorun"
require_relative "../photo_fingerprint"

class PhotoFingerprintTest < Minitest::Test
  # Fingerprints by path, instead of reading images
  def with_hashes(hashes)
    original = PhotoFingerprint.method(:of)
    PhotoFingerprint.define_singleton_method(:of) { |path| hashes[path] }
    yield
  ensure
    PhotoFingerprint.define_singleton_method(:of, original)
  end

  def test_distance_counts_differing_bits
    assert_equal 0, PhotoFingerprint.distance("ffff000000000000", "ffff000000000000")
    assert_equal 3, PhotoFingerprint.distance("0000000000000000", "0000000000000007")
  end

  def test_unique_keeps_first_copy_and_different_photos
    with_hashes("new.jpg" => "00000000000000ff", "old.jpg" => "00000000000000fe", "other.jpg" => "ffffffff00000000") do
      kept, dropped = PhotoFingerprint.unique(%w[new.jpg old.jpg other.jpg])
      assert_equal %w[new.jpg other.jpg], kept
      assert_equal({ "old.jpg" => "new.jpg" }, dropped)
    end
  end

  def test_unique_prefers_a_photo_a_page_names
    with_hashes("new.jpg" => "00000000000000ff", "named.jpg" => "00000000000000ff") do
      kept, dropped = PhotoFingerprint.unique(%w[new.jpg named.jpg], prefer: ->(p) { p == "named.jpg" })
      assert_equal %w[named.jpg], kept
      assert_equal({ "new.jpg" => "named.jpg" }, dropped)
    end
  end

  def test_photos_just_past_the_threshold_are_different
    far = format("%016x", (1 << (PhotoFingerprint::MAX_DISTANCE + 1)) - 1)
    with_hashes("a.jpg" => "0000000000000000", "b.jpg" => far) do
      kept, = PhotoFingerprint.unique(%w[a.jpg b.jpg])
      assert_equal 2, kept.size
    end
  end

  def test_unreadable_images_are_kept
    with_hashes("a.jpg" => nil, "b.jpg" => nil) do
      kept, dropped = PhotoFingerprint.unique(%w[a.jpg b.jpg])
      assert_equal 2, kept.size
      assert_empty dropped
    end
  end
end
