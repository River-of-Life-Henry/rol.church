#!/usr/bin/env ruby
# frozen_string_literal: true

# Monthly calendar email: two weeks before the end of each month, email Pastor
# next month's printable calendar as two PDFs:
#
#   1. "<Month> <Year> Calendar.pdf"        the public copy, ready to print
#                                           (/print/calendar/<yyyy-mm>/)
#   2. "<Month> <Year> Calendar - CHECK.pdf" the same calendar with every event
#                                           missing a time, location or group in
#                                           red, plus a page saying where to fix
#                                           each in Planning Center
#                                           (/print/calendar/<yyyy-mm>/check/)
#
# Both pages are built by the website (dev.rol.church) from the synced Planning
# Center events; this script prints them to PDF with headless Chrome and sends
# them with AWS SES. Run by .github/workflows/monthly-calendar.yml.
# Docs: docs/printable-calendar.md.
#
# Usage:
#   ruby scripts/monthly_calendar_email.rb                 # scheduled: sends only on the send day
#   MODE=dry-run FORCE=1 ruby scripts/monthly_calendar_email.rb
#
# Environment:
#   MODE        dry-run (default): write the PDFs and the .eml to OUT_DIR, send nothing
#               david:   send to David only (testing)
#               send:    email RECIPIENTS (Pastor, David copied) and text Pastor + David (PCO SMS)
#   FORCE       1 = ignore the send-day check (manual runs)
#   MONTH       yyyy-mm to print (default: next month, Central time)
#   TODAY       yyyy-mm-dd to pretend it is (tests the send-day rule)
#   BASE_URL    site to print from (default https://dev.rol.church)
#   OUT_DIR     where PDFs and the .eml go (default tmp/monthly-calendar)
#   CHROME_BIN  Chrome/Chromium binary (default: found on PATH or in /Applications)
#   SES_FROM_EMAIL, AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, AWS_REGION  (MODE david/send)
#   ROL_PLANNING_CENTER_CLIENT_ID, ROL_PLANNING_CENTER_SECRET                (the text; MODE david/send)

ENV['TZ'] = 'America/Chicago'

require 'date'
require 'time'
require 'base64'
require 'fileutils'
require 'securerandom'
require 'open3'
require 'cgi'

# Who gets the monthly calendar email. THE one place to change it.
# Pastor Andrew Coffield (his address in Gmail and his email signature); David
# copied so he sees what went out. Testing uses MODE=david (DAVID only).
RECIPIENTS = {
  to: ['andrew.coffield@yahoo.com'],
  cc: ['david@davidplappert.com'],
}.freeze
DAVID = 'david@davidplappert.com'

# The monthly calendar TEXT (Planning Center People SMS, the same way the daily calendar
# check texts David): the ONLY calendar text Pastor gets (David, 2026-12-18; the daily
# check in phonelive/pco-calendar-all-day-check texts David only). PCO person ids.
TEXT_PASTOR = 140_403_632 # Andrew Coffield
TEXT_DAVID = 13_451_237   # David Plappert
REPLY_TO = 'david@davidplappert.com'

# Days before the end of the month the email goes out. 14 = "2 weeks before the
# end of the month" (David, 2026-12-18): the 14th of February (15th in a leap
# year), the 16th of 30-day months, the 17th of 31-day months. The workflow's
# cron runs on the 14th-17th; this rule picks the one day.
DAYS_BEFORE_MONTH_END = 14

# @param today [Date]
# @return [Date] the day this month's email goes out
def send_day(today)
  Date.new(today.year, today.month, -1) - DAYS_BEFORE_MONTH_END
end

# @param today [Date]
# @return [String] next month, "yyyy-mm"
def next_month_key(today)
  (today >> 1).strftime('%Y-%m')
end

def chrome_bin
  return ENV['CHROME_BIN'] if ENV['CHROME_BIN'].to_s != ''
  %w[google-chrome google-chrome-stable chromium chromium-browser].each do |c|
    path, status = Open3.capture2('which', c)
    return path.strip if status.success? && !path.strip.empty?
  end
  mac = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
  return mac if File.exist?(mac)
  abort 'ERROR: no Chrome/Chromium found (set CHROME_BIN)'
end

def chrome_args
  # --virtual-time-budget lets the page's text-fitting script run before printing
  ['--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars',
   '--run-all-compositor-stages-before-draw', '--virtual-time-budget=10000']
end

# @return [String] the page's DOM after its scripts ran
def dump_dom(url)
  out, err, status = Open3.capture3(chrome_bin, *chrome_args, '--dump-dom', url)
  abort "ERROR: Chrome could not load #{url}: #{err[-500..]}" unless status.success?
  out
end

def print_pdf(url, path)
  _out, err, status = Open3.capture3(chrome_bin, *chrome_args, '--no-pdf-header-footer', "--print-to-pdf=#{path}", url)
  abort "ERROR: Chrome could not print #{url}: #{err[-500..]}" unless status.success? && File.size?(path)
end

# Reads and checks a printable page: right month, text fits, rows of problems.
# @return [Hash] :updated, :events, :problems (Array of [name, dates, missing])
def inspect_page(url, month)
  html = dump_dom(url)
  abort "ERROR: #{url} is not the #{month} calendar (not built yet? 404?)" unless html.include?(%(data-month="#{month}"))
  fitted = html[/data-fitted="([^"]*)"/, 1]
  abort "ERROR: #{url}: event names do not fit (data-fitted=#{fitted.inspect})" unless fitted == 'yes'
  rows = html.scan(%r{<tr>\s*<td>(.*?)</td>\s*<td>(.*?)</td>\s*<td>(.*?)</td>\s*</tr>}m).map { |r| r.map { |c| CGI.unescapeHTML(c.gsub(/<[^>]+>/, '').strip) } }
  { updated: html[/data-updated="([^"]*)"/, 1], events: html[/data-events="(\d+)"/, 1].to_i,
    size: html[/data-name-size="([^"]*)"/, 1], problems: rows }
end

# "Dec 18, 10:35 AM" (Central) from the page's ISO time; the raw value if it won't parse
def as_of(iso)
  Time.parse(iso.to_s).localtime.strftime('%b %-d, %-I:%M %p')
rescue ArgumentError
  iso.to_s
end

def email_body(title, public_url, check_url, info)
  lines = []
  lines << 'Pastor,'
  lines << ''
  lines << "Here is the #{title} calendar, two weeks ahead, from Planning Center:"
  lines << ''
  lines << "  1. #{title} Calendar.pdf: ready to print (event names only, no times or locations)."
  if info[:problems].empty?
    lines << "  2. #{title} Calendar - CHECK.pdf: nothing is missing this month."
  else
    lines << "  2. #{title} Calendar - CHECK.pdf: #{info[:problems].size} event(s) in red are missing something in Planning Center:"
    lines << ''
    info[:problems].each { |name, dates, missing| lines << "     - #{name} (#{dates}): #{missing}" }
    lines << ''
    lines << '     Page 2 of the CHECK copy says where to fix each one. Fixes show up on the'
    lines << '     website and the printable calendar within minutes.'
  end
  lines << ''
  lines << "#{info[:events]} event(s) in all. Anything missing from the calendar? Add it in Planning Center"
  lines << 'Calendar (River of Life calendar, published), or reply and David will help.'
  lines << ''
  lines << "Print it any time: #{public_url}"
  lines << "Check copy online: #{check_url}"
  lines << ''
  lines << "(Sent automatically #{DAYS_BEFORE_MONTH_END} days before the end of each month. Planning Center data as of #{as_of(info[:updated])}.)"
  lines.join("\n")
end

# @return [String] a MIME message with the PDFs attached
def mime_message(from:, to:, cc:, subject:, body:, attachments:)
  boundary = "rol-#{SecureRandom.hex(12)}"
  parts = []
  parts << "From: #{from}"
  parts << "To: #{to.join(', ')}"
  parts << "Cc: #{cc.join(', ')}" unless cc.empty?
  parts << "Reply-To: #{REPLY_TO}"
  parts << "Subject: #{subject}"
  parts << "Date: #{Time.now.rfc2822}"
  parts << 'MIME-Version: 1.0'
  parts << %(Content-Type: multipart/mixed; boundary="#{boundary}")
  parts << ''
  parts << "--#{boundary}"
  parts << 'Content-Type: text/plain; charset=UTF-8'
  parts << 'Content-Transfer-Encoding: 8bit'
  parts << ''
  parts << body
  attachments.each do |name, path|
    parts << "--#{boundary}"
    parts << %(Content-Type: application/pdf; name="#{name}")
    parts << %(Content-Disposition: attachment; filename="#{name}")
    parts << 'Content-Transfer-Encoding: base64'
    parts << ''
    parts << Base64.encode64(File.binread(path))
  end
  parts << "--#{boundary}--"
  parts.join("\r\n")
end

def main
  mode = (ENV['MODE'] || 'dry-run').strip
  abort "ERROR: MODE must be dry-run, david or send (got #{mode.inspect})" unless %w[dry-run david send].include?(mode)
  today = ENV['TODAY'].to_s.empty? ? Date.today : Date.parse(ENV['TODAY'])
  force = ENV['FORCE'].to_s == '1' || ENV['FORCE'].to_s == 'true'

  unless force || today == send_day(today)
    puts "Not the send day: today is #{today}, this month's email goes out #{send_day(today)} " \
         "(#{DAYS_BEFORE_MONTH_END} days before the end of the month). Nothing to do."
    return
  end

  month = ENV['MONTH'].to_s.empty? ? next_month_key(today) : ENV['MONTH']
  title = Date.strptime(month, '%Y-%m').strftime('%B %Y')
  base = (ENV['BASE_URL'] || 'https://dev.rol.church').chomp('/')
  public_url = "#{base}/print/calendar/#{month}/?noprint"
  check_url = "#{base}/print/calendar/#{month}/check/?noprint"
  out_dir = ENV['OUT_DIR'] || File.expand_path('../tmp/monthly-calendar', __dir__)
  FileUtils.mkdir_p(out_dir)

  puts "Printing #{title} (mode #{mode}) from #{base}"
  inspect_page(public_url, month)
  info = inspect_page(check_url, month)
  puts "  #{info[:events]} events, #{info[:problems].size} with something missing; name size #{info[:size]}px; data as of #{info[:updated]}"

  public_pdf = File.join(out_dir, "#{title} Calendar.pdf")
  check_pdf = File.join(out_dir, "#{title} Calendar - CHECK.pdf")
  print_pdf(public_url, public_pdf)
  print_pdf(check_url, check_pdf)
  puts "  wrote #{public_pdf} (#{File.size(public_pdf)} bytes)"
  puts "  wrote #{check_pdf} (#{File.size(check_pdf)} bytes)"

  to, cc = mode == 'send' ? [RECIPIENTS[:to], RECIPIENTS[:cc]] : [[DAVID], []]
  subject = "#{title} church calendar (print copy + what's missing)"
  subject = "[TEST] #{subject}" unless mode == 'send'
  from = ENV['SES_FROM_EMAIL'].to_s.empty? ? 'River of Life <info@rol.church>' : ENV['SES_FROM_EMAIL']
  raw = mime_message(from: from, to: to, cc: cc, subject: subject,
                     body: email_body(title, public_url, check_url, info),
                     attachments: [["#{title} Calendar.pdf", public_pdf], ["#{title} Calendar - CHECK.pdf", check_pdf]])
  eml = File.join(out_dir, "#{month}-email.eml")
  File.write(eml, raw)
  puts "  wrote #{eml}"

  if mode == 'dry-run'
    puts "DRY RUN text:\n#{text_body(month, title, base, info)}"
    puts "DRY RUN: nothing sent (would go to #{(RECIPIENTS[:to] + RECIPIENTS[:cc]).join(', ')} in MODE=send)"
    return
  end

  send_text(month, title, base, info, mode)

  abort 'ERROR: SES_FROM_EMAIL is not set' if ENV['SES_FROM_EMAIL'].to_s.empty?
  require 'aws-sdk-ses'
  ses = Aws::SES::Client.new(region: ENV['AWS_REGION'] || 'us-east-1')
  ses.send_raw_email(source: from, destinations: to + cc, raw_message: { data: raw })
  puts "SENT to #{(to + cc).join(', ')}"
end

# The text: next month's calendar on the site, the red check copy first (what to approve/fix).
def text_body(month, title, base, info)
  missing = info[:problems].size
  [
    "[ROL] #{title} calendar is ready for your OK.",
    missing.zero? ? 'Nothing is missing.' : "#{missing} event#{missing == 1 ? '' : 's'} need a fix in Planning Center (in red):",
    "#{base}/print/calendar/#{month}/check/",
    'Print copy:',
    "#{base}/print/calendar/#{month}/",
  ].join("\n")
end

# Sends the text through Planning Center People (POST people/v2/messaging_campaigns), to
# Pastor and David in MODE=send, David only in MODE=david. Needs ROL_PLANNING_CENTER_CLIENT_ID
# and ROL_PLANNING_CENTER_SECRET (repo secrets the syncs already use).
def send_text(month, title, base, info, mode)
  id = ENV['ROL_PLANNING_CENTER_CLIENT_ID'].to_s
  secret = ENV['ROL_PLANNING_CENTER_SECRET'].to_s
  if id.empty? || secret.empty?
    warn 'WARN: Planning Center credentials not set; text not sent'
    return
  end
  require 'net/http'
  require 'json'
  recipients = mode == 'send' ? [TEXT_PASTOR, TEXT_DAVID] : [TEXT_DAVID]
  body = text_body(month, title, base, info)
  uri = URI('https://api.planningcenteronline.com/people/v2/messaging_campaigns')
  req = Net::HTTP::Post.new(uri, 'Content-Type' => 'application/json')
  req.basic_auth(id, secret)
  req.body = { data: { attributes: { body: body, recipient_ids: recipients.map(&:to_s) } } }.to_json
  res = Net::HTTP.start(uri.host, uri.port, use_ssl: true) { |http| http.request(req) }
  abort "ERROR: text not sent (#{res.code}): #{res.body[0, 300]}" unless res.is_a?(Net::HTTPSuccess)
  puts "TEXT SENT to PCO people #{recipients.join(', ')}"
end

main if $PROGRAM_NAME == __FILE__
