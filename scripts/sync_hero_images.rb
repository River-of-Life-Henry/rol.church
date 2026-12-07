#!/usr/bin/env ruby
# frozen_string_literal: true

# ==============================================================================
# Sync Hero Images from Planning Center Media
# ==============================================================================
#
# Purpose:
#   Downloads hero slider and page header images from Planning Center Services
#   Media. Optimizes images for web and generates JSON manifest for the website.
#
# Usage:
#   ruby sync_hero_images.rb
#   bundle exec ruby sync_hero_images.rb
#
# Output Files:
#   src/data/hero_images.json  - Image manifest with slider paths and header mapping
#   public/hero/*.jpg          - Optimized hero images (1920x1080)
#   public/hero/*.webp         - WebP versions of all images
#
# Image Naming Convention:
#   header_<pagename>.jpg  - Page-specific hero backgrounds
#                            The pagename maps to URL path with underscores
#                            Examples:
#                              header_pastor.jpg       -> /pastor/
#                              header_next_steps_visit.jpg -> /next-steps/visit/
#
#   1.jpg, 2.jpg, etc.     - Home page hero slider images (numbered sequentially)
#
#   fb_*.jpg               - Facebook-sourced images (preserved, not deleted)
#                            Created by sync_facebook_photos.rb
#
# No duplicate photos (the same picture never shows twice):
#   1. By origin: sync_facebook_photos.rb uploads each Facebook photo to the
#      same Planning Center Media item (so staff can see and use it). Those
#      come back as attachments named fb_*.jpg; we already have that photo
#      (as public/hero/fb_*.jpg, face-cropped), so they are never downloaded.
#   2. By look: every photo in the pool gets a fingerprint (PhotoFingerprint,
#      cached in src/data/photo_fingerprints.json). Copies of one photo (the
#      same picture posted twice on Facebook, or uploaded to Planning Center
#      under another name) keep only the newest, or the one a page names by
#      hand (src/**: e.g. utils/pagePhotos.ts). Planning Center copies that
#      lose are deleted; Facebook copies are only left out of the pool.
#
# Performance:
#   - Reuses images it already has: src/data/hero_sources.json records which
#     Planning Center attachment (id, updated_at, file_size, filename) each
#     file came from. An unchanged attachment is copied from the existing
#     file (even if its slider number moved), so only new or changed images
#     cost a Planning Center request + download + resize. The image selection
#     and file names are exactly the same as a full download.
#   - Downloads images in parallel (4 threads)
#   - Optimizes via ImageUtils module (sips on macOS, ImageMagick on Linux)
#   - Validates file sizes to reject HTML error responses
#   - Typical runtime: 5-15 seconds depending on image count
#
# Dependencies:
#   - Runs AFTER sync_facebook_photos.rb (preserves fb_* files)
#   - Uses PCO_WEBSITE_HERO_MEDIA_ID to locate media in Planning Center
#
# Environment Variables:
#   ROL_PLANNING_CENTER_CLIENT_ID  - Planning Center API token ID
#   ROL_PLANNING_CENTER_SECRET     - Planning Center API token secret
#   PCO_WEBSITE_HERO_MEDIA_ID      - Planning Center Media ID for hero images
#
# ==============================================================================

require_relative "pco_client"
require_relative "data_file"
require_relative "image_utils"
require_relative "photo_fingerprint"
require "json"
require "net/http"
require "uri"
require "openssl"
require "time"
require "parallel"
require "fileutils"
require "tmpdir"

# Set timezone to Central Time
ENV['TZ'] = 'America/Chicago'
Time.zone = 'America/Chicago' if Time.respond_to?(:zone=)

# Force immediate output
$stdout.sync = true
$stderr.sync = true

HERO_DIR = File.join(__dir__, "..", "public", "hero")
MEDIA_ID = ENV["PCO_WEBSITE_HERO_MEDIA_ID"]

# Parallel threads for downloads
PARALLEL_THREADS = 4

# Which Planning Center attachment each PCO hero file came from (not deployed)
SOURCES_FILE = File.join(__dir__, "..", "src", "data", "hero_sources.json")

# What identifies one version of an attachment: a new upload or an edit
# changes updated_at (and usually file_size).
#
# @param attachment [Hash] Planning Center Services attachment
# @return [Hash]
def attachment_version(attachment)
  a = attachment["attributes"] || {}
  { "id" => attachment["id"], "updated_at" => a["updated_at"], "file_size" => a["file_size"], "filename" => a["filename"] }
end

# @return [Hash{String=>Hash}] hero filename -> attachment_version
def load_hero_sources
  File.exist?(SOURCES_FILE) ? JSON.parse(File.read(SOURCES_FILE)) : {}
rescue JSON::ParserError
  {}
end

# The image and its WebP twin, e.g. ["3.jpg", "3.webp"]
#
# @param filename [String]
# @return [Array<String>]
def hero_pair(filename)
  [filename, filename.sub(/\.(jpg|jpeg|png)\z/i, ".webp")]
end

# Helper method to download a single attachment
def download_attachment(api, attachment_id, filename)
  begin
    open_response = api.services.v2.attachments[attachment_id].open.post
    download_url = open_response.dig('data', 'attributes', 'attachment_url')

    unless download_url
      return { success: false, error: "No download URL returned" }
    end

    # Download the file from the authenticated URL
    uri = URI(download_url)
    redirect_limit = 5

    redirect_limit.times do |redirect_count|
      http = Net::HTTP.new(uri.host, uri.port)
      http.use_ssl = (uri.scheme == 'https')
      http.verify_mode = OpenSSL::SSL::VERIFY_NONE
      http.open_timeout = 30
      http.read_timeout = 60

      request = Net::HTTP::Get.new(uri.request_uri)
      response = http.request(request)

      case response
      when Net::HTTPSuccess
        content_type = response['content-type'] || ''
        if content_type.include?('text/html')
          return { success: false, error: "Got HTML instead of image" }
        end

        # Save to temp file first
        temp_path = File.join(HERO_DIR, "#{filename}.tmp")
        File.binwrite(temp_path, response.body)

        # Optimize the image for web
        file_path = File.join(HERO_DIR, filename)
        ImageUtils.optimize_image(temp_path, file_path, ImageUtils::HERO_MAX_WIDTH, ImageUtils::HERO_MAX_HEIGHT)

        # Clean up temp file
        File.delete(temp_path) if File.exist?(temp_path)
        return { success: true }
      when Net::HTTPRedirection
        uri = URI(response['location'])
      else
        return { success: false, error: "HTTP #{response.code}" }
      end
    end

    { success: false, error: "Too many redirects" }
  rescue => e
    { success: false, error: e.message }
  end
end

# Hero photos the site's code names by hand (e.g. src/utils/pagePhotos.ts):
# when two files are the same photo, keep the one a page asks for.
#
# @return [Set<String>] file names like "fb_2025….jpg"
def photos_named_in_source
  src = File.join(__dir__, "..", "src")
  Dir.glob(File.join(src, "**", "*.{ts,astro,mdx,md}")).each_with_object(Set.new) do |file, names|
    File.read(file).scan(%r{/hero/([\w.-]+\.jpg)|fb\('(fb_\w+)'\)}) { |a, b| names << (a || "#{b}.jpg") }
  end
end

def download_hero_images
  puts "INFO: Starting download_hero_images function"

  unless MEDIA_ID
    puts "ERROR: PCO_WEBSITE_HERO_MEDIA_ID environment variable not set"
    return false
  end

  # Create hero directory if it doesn't exist
  Dir.mkdir(HERO_DIR) unless Dir.exist?(HERO_DIR)

  # Clear existing PCO-sourced hero images (numbered and header_* files)
  # Preserve fb_* files (Facebook-sourced photos synced via sync_facebook_photos.rb)
  # and stream_* files (frames of service recordings added by hand, e.g. the
  # /live share card and the Church Center "Watch Live" tile use
  # stream_20261206_pulpit.jpg; deleting it broke the build)
  # (done below, after unchanged images are set aside for reuse)

  puts "INFO: Fetching hero images from Planning Center Media ID: #{MEDIA_ID}"

  begin
    api = PCO::Client.api
    errors = []

    # Fetch media attachments
    attachments_response = api.services.v2.media[MEDIA_ID].attachments.get(per_page: 100)
    attachments = attachments_response['data'] || []

    puts "INFO: Found #{attachments.length} total images"

    if attachments.empty?
      puts "INFO: No PCO attachments, checking for Facebook-sourced images..."
    end

    # Separate header images from slider images
    header_attachments = []
    slider_attachments = []

    attachments.each do |attachment|
      original_filename = attachment.dig('attributes', 'filename') || ""
      if original_filename.downcase.start_with?('header_')
        header_attachments << attachment
      else
        slider_attachments << attachment
      end
    end

    puts "INFO: Found #{header_attachments.length} page header images and #{slider_attachments.length} slider images"

    # Prepare download jobs for parallel processing
    download_jobs = []

    # Header images (keep original filename like header_pastor.jpg)
    header_attachments.each do |attachment|
      attachment_id = attachment['id']
      original_filename = attachment.dig('attributes', 'filename')
      extension = File.extname(original_filename).downcase
      extension = '.jpg' if extension.empty?
      basename = File.basename(original_filename, '.*').downcase
      filename = "#{basename}#{extension}"
      download_jobs << { id: attachment_id, filename: filename, type: :header, version: attachment_version(attachment) }
    end

    # Slider images (numbered 1.jpg, 2.jpg, etc.)
    # Our own Facebook uploads: we already have each one (rule 1 above)
    from_facebook, slider_attachments = slider_attachments.partition do |attachment|
      name = attachment.dig('attributes', 'filename').to_s
      name.start_with?('fb_') && File.exist?(File.join(HERO_DIR, name))
    end
    puts "INFO: Skipping #{from_facebook.length} Planning Center copies of Facebook photos we already have" if from_facebook.any?

    slider_attachments.each_with_index do |attachment, index|
      attachment_id = attachment['id']
      original_filename = attachment.dig('attributes', 'filename') || "hero-#{index}.jpg"
      extension = File.extname(original_filename).downcase
      extension = '.jpg' if extension.empty?
      filename = "#{index + 1}#{extension}"
      download_jobs << { id: attachment_id, filename: filename, type: :slider, version: attachment_version(attachment) }
    end

    # Set aside every image we already have in the same version (under its
    # NEW name), then clear the old PCO files and put the kept ones back.
    previous = load_hero_sources
    have = previous.each_with_object({}) do |(file, version), h|
      h[version] = file if hero_pair(file).all? { |f| File.exist?(File.join(HERO_DIR, f)) }
    end
    results = { header: [], slider: [] }
    sources = {}
    to_download = []
    Dir.mktmpdir("hero-keep") do |keep_dir|
      download_jobs.each do |job|
        old_file = have[job[:version]]
        if old_file && File.extname(old_file) == File.extname(job[:filename])
          hero_pair(old_file).zip(hero_pair(job[:filename])).each do |from, to|
            FileUtils.cp(File.join(HERO_DIR, from), File.join(keep_dir, to))
          end
          results[job[:type]] << job[:filename]
          sources[job[:filename]] = job[:version]
        else
          to_download << job
        end
      end

      # Clear existing PCO-sourced hero images (numbered and header_* files)
      # Preserve fb_* files (Facebook-sourced photos synced via sync_facebook_photos.rb)
      # and stream_* files (frames of service recordings added by hand, e.g. the
      # /live share card and the Church Center "Watch Live" tile use
      # stream_20261206_pulpit.jpg; deleting it broke the build)
      Dir.glob(File.join(HERO_DIR, '*.{jpg,png,webp}')).each do |f|
        basename = File.basename(f)
        File.delete(f) unless basename.start_with?('fb_', 'stream_')
      end
      Dir.children(keep_dir).each { |f| FileUtils.mv(File.join(keep_dir, f), File.join(HERO_DIR, f)) }
    end
    puts "INFO: Reused #{download_jobs.length - to_download.length} unchanged images; downloading #{to_download.length} new or changed"

    # Download the new or changed images in parallel
    mutex = Mutex.new

    Parallel.each(to_download, in_threads: PARALLEL_THREADS) do |job|
      result = download_attachment(api, job[:id], job[:filename])
      mutex.synchronize do
        if result[:success]
          results[job[:type]] << job[:filename]
          sources[job[:filename]] = job[:version]
        else
          errors << "#{job[:filename]}: #{result[:error]}"
        end
      end
    end

    puts "SUCCESS: Have #{results[:header].length} header and #{results[:slider].length} slider images"

    # Report errors
    if errors.any?
      puts "WARN: #{errors.length} download errors:"
      errors.first(5).each { |e| puts "  - #{e}" }
    end

    # Validate downloaded PCO images and remove small files
    all_files = Dir.glob(File.join(HERO_DIR, '*.{jpg,png}')).sort
    valid_slider_files = []
    valid_header_files = []

    all_files.each do |file|
      file_size = File.size(file)
      basename = File.basename(file)

      # Skip Facebook-sourced files and hand-added stream frames
      if basename.start_with?('fb_', 'stream_')
        next
      end

      # Skip files that are too small (likely HTML error pages)
      if file_size < 20000
        puts "WARN: Removing #{basename} - file too small (#{file_size} bytes)"
        File.delete(file)
        next
      end

      if basename.start_with?('header_')
        valid_header_files << basename
      else
        valid_slider_files << basename
      end
    end

    puts "INFO: Validated #{valid_slider_files.length} PCO slider images and #{valid_header_files.length} header images"

    # Check if we have Facebook-sourced images even if PCO is empty
    fb_files = Dir.glob(File.join(HERO_DIR, 'fb_*.jpg')).map { |f| File.basename(f) }

    if valid_slider_files.empty? && valid_header_files.empty? && fb_files.empty?
      puts "ERROR: No valid hero images were downloaded and no Facebook images exist!"
      return false
    elsif valid_slider_files.empty? && valid_header_files.empty?
      puts "INFO: No PCO images, but found #{fb_files.length} Facebook-sourced images"
    end

    # Generate hero_images.json for the HeroSlider component
    hero_json_path = File.join(__dir__, "..", "src", "data", "hero_images.json")

    # Header files mapping for PageHero component
    header_mapping = {}
    valid_header_files.each do |f|
      page_key = f.sub(/^header_/, '').sub(/\.(jpg|png)$/, '')
      header_mapping[page_key] = "/hero/#{f}"
    end

    # Include Facebook-sourced photos (fb_*.jpg files)
    fb_files.sort! { |a, b| b <=> a }  # Descending sort (newest first)
    fb_slider_paths = fb_files.map { |f| "/hero/#{f}" }

    # PCO-sourced slider images (numbered 1.jpg, 2.jpg, etc.)
    pco_slider_paths = valid_slider_files.sort_by { |f| f.scan(/\d+/).first.to_i }.map { |f| "/hero/#{f}" }

    # Combine: Facebook photos first (newest), then PCO photos; one of each
    # photo (rule 2 above)
    referenced = photos_named_in_source
    kept, dropped = PhotoFingerprint.unique(
      (fb_slider_paths + pco_slider_paths).map { |p| File.join(HERO_DIR, File.basename(p)) },
      prefer: ->(path) { referenced.include?(File.basename(path)) },
    )
    dropped.each do |copy, original|
      puts "INFO: Duplicate photo #{File.basename(copy)} = #{File.basename(original)}; left out"
      next if File.basename(copy).start_with?('fb_')
      hero_pair(File.basename(copy)).each { |f| FileUtils.rm_f(File.join(HERO_DIR, f)) }
      valid_slider_files.delete(File.basename(copy))
    end
    all_slider_paths = kept.map { |p| "/hero/#{File.basename(p)}" }
    pco_slider_paths -= dropped.keys.map { |p| "/hero/#{File.basename(p)}" }
    fb_slider_paths -= dropped.keys.map { |p| "/hero/#{File.basename(p)}" }
    PhotoFingerprint.save!(dirs: [HERO_DIR])

    # Remember where each kept PCO file came from (only files that passed checks)
    kept = valid_slider_files + valid_header_files
    File.write(SOURCES_FILE, JSON.pretty_generate(sources.select { |f, _| kept.include?(f) }.sort.to_h) + "\n")

    DataFile.write_json(hero_json_path, {
      updated_at: Time.now.iso8601,
      images: all_slider_paths,
      headers: header_mapping
    })

    puts "INFO: Generated hero_images.json with #{all_slider_paths.length} slider images (#{fb_slider_paths.length} FB, #{pco_slider_paths.length} PCO)"

    return true
  rescue => e
    puts "ERROR downloading hero images: #{e.message}"
    puts "ERROR class: #{e.class}"
    puts e.backtrace.first(5).join("\n")
    return false
  end
end

if __FILE__ == $0
  puts "Syncing hero images from Planning Center..."
  success = download_hero_images
  if success
    puts "Done!"
    exit 0
  else
    puts "Failed to sync hero images"
    exit 1
  end
end
