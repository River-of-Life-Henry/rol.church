# frozen_string_literal: true

# ==============================================================================
# PhotoFingerprint: is this photo one the site already has?
# ==============================================================================
#
# A "difference hash" (dHash): the photo shrunk to 9x8 grey blocks, one bit
# per pixel pair (is it brighter than its right-hand neighbour?). Copies of the
# same photo (re-saved, resized, re-compressed, a WebP twin, the same picture
# posted to Facebook twice) get the same or nearly the same 64 bits. Two
# photos within MAX_DISTANCE bits are the same photo.
#
# Measured on the 388 hero photos (2026-12-07): copies of one photo 0-2 bits
# apart (0-5 between a Mac and the GitHub runner, whose resizers differ);
# the closest two DIFFERENT photos were 12 bits apart.
#
# A different CROP of a photo is a different picture to dHash, so callers that
# know a file's origin (Planning Center copies of our own fb_* uploads) match
# by name first; see sync_hero_images.rb.
#
# Fingerprints are cached in src/data/photo_fingerprints.json (by file name
# and size), so each photo is read once, ever.
#
# Pixels come from ImageMagick (GitHub runner) or sips (macOS, built in).
#
#   PhotoFingerprint.of(path)                   # => "c3e1…" (16 hex) or nil
#   PhotoFingerprint.same?(a_path, b_path)
#   kept, dropped = PhotoFingerprint.unique(paths, prefer: ->(p) { … })
#   PhotoFingerprint.save!                      # write the cache
# ==============================================================================

require "json"
require "tmpdir"
require "open3"
require "set"

module PhotoFingerprint
  # Bits two copies of one photo may differ by (of 64); see the measurements above
  MAX_DISTANCE = 6

  CACHE_FILE = File.join(__dir__, "..", "src", "data", "photo_fingerprints.json")

  @mutex = Mutex.new
  @cache = nil
  @dirty = false

  class << self
    # @param path [String] image file
    # @return [String, nil] 16 hex digits, or nil if the image can't be read
    def of(path)
      return nil unless File.exist?(path)
      key = File.basename(path)
      size = File.size(path)
      hit = @mutex.synchronize { cache[key] }
      return hit["dhash"] if hit && hit["bytes"] == size

      dhash = compute(path)
      return nil unless dhash
      @mutex.synchronize do
        cache[key] = { "bytes" => size, "dhash" => dhash }
        @dirty = true
      end
      dhash
    end

    # @return [Integer] differing bits between two fingerprints
    def distance(a, b)
      (a.to_i(16) ^ b.to_i(16)).to_s(2).count("1")
    end

    # @return [Boolean] whether two image files are the same photo
    def same?(path_a, path_b)
      a = of(path_a)
      b = of(path_b)
      !!(a && b && distance(a, b) <= MAX_DISTANCE)
    end

    # Keep one photo of each set of copies.
    #
    # @param paths [Array<String>] image files, in order of preference
    # @param prefer [Proc, nil] path -> true to keep it over an earlier copy
    #   (e.g. a photo a page names by hand)
    # @return [Array(Array<String>, Hash{String=>String})] kept paths (input
    #   order), and each dropped path => the path kept instead
    def unique(paths, prefer: nil)
      kept = []        # [path, dhash]
      dropped = {}
      paths.each do |path|
        dhash = of(path)
        twin = dhash && kept.find { |_, h| distance(h, dhash) <= MAX_DISTANCE }
        if !twin
          kept << [path, dhash]
        elsif prefer&.call(path) && !prefer.call(twin[0])
          dropped[twin[0]] = path
          kept[kept.index(twin)] = [path, dhash]
        else
          dropped[path] = twin[0]
        end
      end
      [kept.map(&:first), dropped]
    end

    # Write the cache (only if something new was fingerprinted), dropping
    # entries for files that no longer exist in any of the given folders.
    #
    # @param dirs [Array<String>] folders whose files the cache describes
    def save!(dirs: [])
      @mutex.synchronize do
        if dirs.any?
          present = dirs.flat_map { |d| Dir.exist?(d) ? Dir.children(d) : [] }.to_set
          before = cache.size
          cache.select! { |name, _| present.include?(name) }
          @dirty ||= cache.size != before
        end
        return unless @dirty
        File.write(CACHE_FILE, JSON.pretty_generate(cache.sort.to_h) + "\n")
        @dirty = false
      end
    end

    private

    def cache
      @cache ||= File.exist?(CACHE_FILE) ? JSON.parse(File.read(CACHE_FILE)) : {}
    rescue JSON::ParserError
      @cache = {}
    end

    # @return [String, nil]
    def compute(path)
      grey = grey_9x8(path)
      return nil unless grey && grey.length == 72
      bits = 0
      8.times do |y|
        8.times { |x| bits = (bits << 1) | (grey[y * 9 + x] > grey[y * 9 + x + 1] ? 1 : 0) }
      end
      format("%016x", bits)
    end

    # The tool shrinks to SAMPLE_W x SAMPLE_H; we average blocks of BLOCK x
    # BLOCK pixels down to 9x8 ourselves. Shrinking straight to 9x8 depends
    # on each tool's resize filter (ImageMagick and sips differed by ~10 bits
    # on the same file); block averages agree, so a fingerprint made on a Mac
    # matches one made on GitHub's runner.
    BLOCK = 8
    SAMPLE_W = 9 * BLOCK
    SAMPLE_H = 8 * BLOCK

    # 72 grey values (9 wide, 8 high, row by row)
    def grey_9x8(path)
      grey = grey_sample(path)
      return nil unless grey && grey.length == SAMPLE_W * SAMPLE_H
      (0...8).flat_map do |by|
        (0...9).map do |bx|
          sum = 0
          BLOCK.times { |dy| BLOCK.times { |dx| sum += grey[(by * BLOCK + dy) * SAMPLE_W + bx * BLOCK + dx] } }
          sum / (BLOCK * BLOCK).to_f
        end
      end
    end

    def grey_sample(path)
      if (im = imagemagick)
        out, status = Open3.capture2(im, "#{path}[0]", "-auto-orient", "-colorspace", "Gray",
                                     "-resize", "#{SAMPLE_W}x#{SAMPLE_H}!", "-depth", "8", "gray:-", binmode: true)
        return out.bytes if status.success?
      end
      sips_grey(path) if RUBY_PLATFORM.include?("darwin")
    end

    def imagemagick
      return @imagemagick if defined?(@imagemagick)
      @imagemagick = %w[magick convert].find { |cmd| system("which #{cmd} >/dev/null 2>&1") }
    end

    # macOS: sips shrinks to a 9x8 BMP; read its pixels
    def sips_grey(path)
      Dir.mktmpdir("dhash") do |dir|
        bmp = File.join(dir, "p.bmp")
        ok = system("sips", "-s", "format", "bmp", "--resampleHeightWidth", SAMPLE_H.to_s, SAMPLE_W.to_s, path, "--out", bmp,
                    out: File::NULL, err: File::NULL)
        return nil unless ok && File.exist?(bmp)
        bmp_grey(File.binread(bmp))
      end
    end

    # Uncompressed 24/32-bit BMP -> grey values, top row first
    def bmp_grey(data)
      offset = data[10, 4].unpack1("V")
      width = data[18, 4].unpack1("l<")
      height = data[22, 4].unpack1("l<")
      bpp = data[28, 2].unpack1("v")
      return nil unless [24, 32].include?(bpp) && width == SAMPLE_W && height.abs == SAMPLE_H
      step = bpp / 8
      row_bytes = ((width * step + 3) / 4) * 4
      rows = (0...SAMPLE_H).map do |r|
        start = offset + r * row_bytes
        (0...SAMPLE_W).map do |x|
          b, g, rr = data[start + x * step, 3].bytes
          (0.299 * rr + 0.587 * g + 0.114 * b).round
        end
      end
      rows.reverse! if height.positive? # bottom-up
      rows.flatten
    end
  end
end
