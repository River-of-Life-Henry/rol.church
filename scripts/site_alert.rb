#!/usr/bin/env ruby
# frozen_string_literal: true

# ==============================================================================
# Site alerts: a Church Center push that says exactly what went wrong
# ==============================================================================
#
# Purpose:
#   .github/workflows/alerts.yml runs this after every run of the site's other
#   workflows. It reads that run's jobs and logs from GitHub and tells David:
#     - FAILED:  which site or job, at which step, the exact errors, how to fix it
#     - WARNING: it worked, but the build checks noticed something new in the
#                synced content (scripts/check-report.mjs)
#     - FIXED:   it works again after a failure
#
#   Alerts are Church Center pushes (Planning Center People,
#   church_center_announcements), with a button that opens the run (David,
#   2027-01-02: no texts, no emails). If Planning Center refuses the push, the
#   longer email goes out through AWS SES instead, so an outage there can't
#   hide a problem here.
#
# Not a nuisance: the run before it is the memory (nothing is stored). The same
#   failure alerts once a day, the same warning once. Anything only about
#   dev.rol.church starts with [DEV]. Cancelled runs are ignored.
#
# Usage:
#   ruby scripts/site_alert.rb RUN_ID             print the alert, send nothing
#   ruby scripts/site_alert.rb RUN_ID --send      send it
#   ruby scripts/site_alert.rb RUN_ID --send --test   send it even if it is a
#                                                 repeat, marked TEST
#
# Standard library and the aws command only (both are on GitHub's runners): a
#   broken gem must not silence the alert about it.
#
# Environment: GH_TOKEN, GITHUB_REPOSITORY; to send: ROL_PLANNING_CENTER_CLIENT_ID,
#   ROL_PLANNING_CENTER_SECRET, SES_FROM_EMAIL, AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY
# Docs: docs/alerts.md. Tests: ruby scripts/test/site_alert_test.rb
# ==============================================================================

require "json"
require "net/http"
require "open3"
require "tempfile"
require "time"

ENV["TZ"] = "America/Chicago"
$stdout.sync = true

module SiteAlert
  # Planning Center person who gets the pushes (David Plappert)
  PUSH_TO = [13_451_237].freeze
  # Church Center's limits for a push's title and button label
  TITLE_MAX = 70
  BUTTON_MAX = 25
  EMAIL_TO = ENV["ALERT_EMAIL"] || "david.plappert@rol.church"

  # The sync's last step. When it failed because the deploy failed (DEPLOY_FAILED, printed by
  # deploy-and-wait.sh), the Deploy site run sends the alert; a deploy that never started or
  # never finished is the sync's to tell.
  WAIT_STEP = "Deploy and wait for the result"
  DEPLOY_FAILED = "ERROR: the website did not update"
  # sync_all.rb already pushed its own report when this step fails: no email fallback needed
  SYNC_REPORT_STEP = "Fail run if any sync script failed"

  # Job name → [what it is, what a failure means]
  JOBS = {
    "prod" => ["rol.church", "rol.church did NOT update. Visitors still see the last good version."],
    "dev" => ["dev.rol.church", "dev.rol.church did NOT update."],
    "sync" => ["Website sync", "The website sync had errors: some Planning Center, Facebook or video changes may not be on the site."],
    "calendar-mirror / mirror" => ["Google calendar copy", "The Google calendar copy did not update."]
  }.freeze

  # Pattern in an error → how to fix it. First match wins.
  FIXES = [
    [/<h1> elements/, "Planning Center: change \"Heading\" text in that event or group's description to bold."],
    [/no face data/, "On the Mac: python3 scripts/update-photo-faces.py, then commit. Until then the photo shows centered."],
    [/our own wording says "Apostolic"/, "Change it to \"Pentecostal\" in that file (Planning Center text may say Apostolic)."],
    [/mentions Chillicothe/, "Change the wording in Planning Center (event, group or bio on that page)."],
    [/older than \d+ years/, "Pick a newer photo in src/utils/pagePhotos.ts."],
    [/same <title>|same description/, "Two pages have the same name: rename one of the events or groups in Planning Center."],
    [/leader's bio/, "Private text would be public: a page or script uses a bio. Fix the code before deploying."],
    [/mentions dev\.rol\.church/, "Someone typed a dev.rol.church link: change it to rol.church in Planning Center."],
    [/Asset check/, "A picture or file is missing. Run the Daily Website Sync again; if it stays, check that page."],
    [/None of calendar\(s\)/, "Did the River of Life calendar change in Planning Center? See CHURCH_CALENDAR_ID in scripts/sync_events.rb."],
    [/access token|OAuth/i, "The Facebook token probably expired: renew FB_PAGE_ACCESS_TOKEN in the GitHub secrets."],
    [/\b401\b|unauthorized/i, "A password or key was refused: check that service's GitHub secret."],
    [/\b(429|50[0234])\b|timed? ?out|rate limit/i, "Usually temporary: the next sync tries again."],
    [/Failed to push/, "GitHub was busy with other changes: the next sync tries again."]
  ].freeze

  # One job of a run that needs telling about
  Item = Struct.new(:kind, :job, :step, :problems, :repeat, :log, keyword_init: true)

  module_function

  # ---- Reading a job's log -----------------------------------------------------

  def clean(log)
    log.to_s.dup.force_encoding("UTF-8").scrub("?").delete("\uFEFF").gsub(/\e\[[0-9;]*[A-Za-z]/, "")
       .lines.map { |l| l.chomp.sub(/\A\d{4}-\d\d-\d\dT[\d:.]+Z ?/, "") }
  end

  # The exact errors in a failed job's log, most specific kind first
  def problems_in(lines)
    checks = lines.filter_map { |l| l[/\A##\[error\]([\w -]+ check: .+)/, 1] }
    return checks.uniq if checks.any?

    # "✗ SEO check: 2 problem(s):" and its indented lines (releases before v1.0.9)
    listed = []
    title = nil
    lines.each do |l|
      if (m = l.match(/\A✗ (.+?)(?:: \d+ problem\(s\))?:?\s*\z/)) then title = m[1]
      elsif title && l =~ /\A\s+\S/ then listed << "#{title}: #{l.strip}"
      else title = nil
      end
    end
    return listed.uniq if listed.any?

    errors = lines.filter_map { |l| l.strip if l =~ /\A(\[\w+\] )?(ERROR|FATAL|Error|fatal)\b[: ]/ }
    return errors.uniq if errors.any?

    marked = lines.filter_map { |l| l[/\A##\[error\](.+)/, 1]&.strip }
    specific = marked.grep_v(/\AProcess completed with exit code/)
    return specific.uniq if specific.any?

    # Nothing says what's wrong: the last lines before it stopped
    stop = lines.index { |l| l.start_with?("##[error]") } || lines.length
    tail = lines[0...stop].map(&:strip).reject { |l| l.empty? || l.start_with?("##[") }.last(3)
    tail.empty? ? ["No error message in the log"] : tail
  end

  # What the build checks noticed without stopping the deploy
  def warnings_in(lines)
    lines.filter_map { |l| l[/\A##\[warning\]([\w -]+ check: .+)/, 1] }.uniq
  end

  # The part of the log around the first error, for the email
  def excerpt(lines, size = 40)
    stop = lines.index { |l| l.start_with?("##[error]") } || lines.length - 1
    lines[[stop - size, 0].max..stop].to_a.join("\n")
  end

  # Same failure? Run ids, times and counts may differ; the build checks' lines may not.
  def signature(problems)
    problems.map { |p| p =~ / check: / ? p : p.gsub(/\d+/, "#") }.sort
  end

  # ---- Deciding ----------------------------------------------------------------

  def failed_steps(job)
    (job["steps"] || []).select { |s| %w[failure timed_out].include?(s["conclusion"]) }.map { |s| s["name"] }
  end

  def failed?(job)
    %w[failure timed_out startup_failure].include?(job["conclusion"])
  end

  # Failed only because the deploy it waited for failed
  def left_to_deploy?(job, log)
    failed?(job) && failed_steps(job) == [WAIT_STEP] && log.call(job).any? { |l| l.start_with?(DEPLOY_FAILED) }
  end

  def day(time)
    Time.parse(time.to_s).getlocal.to_date
  end

  # @param job [Hash] a finished job; prev [Hash, nil] the same job in the run before
  # @param log [Proc] job → its cleaned log lines
  # @return [Item, nil]
  def decide(job, prev, log)
    return if left_to_deploy?(job, log)

    prev = nil if prev && left_to_deploy?(prev, log)
    if failed?(job)
      lines = log.call(job)
      problems = problems_in(lines)
      problems = ["Took too long and was stopped"] + problems if job["conclusion"] == "timed_out"
      same = prev && failed?(prev) && signature(problems_in(log.call(prev))) == signature(problems)
      # The same failure again on the same day: already told
      repeat = same ? (day(prev["completed_at"]) == day(job["completed_at"]) ? :today : :earlier) : nil
      return Item.new(kind: :failed, job: job, step: failed_steps(job).first, problems: problems, repeat: repeat, log: excerpt(lines))
    end
    return unless job["conclusion"] == "success"

    warnings = warnings_in(log.call(job))
    known = warnings.any? && prev && !failed?(prev) ? warnings_in(log.call(prev)) : []
    new = warnings - known
    return Item.new(kind: :fixed, job: job, problems: warnings) if prev && failed?(prev)

    Item.new(kind: :warning, job: job, problems: new) if new.any?
  end

  # ---- Wording -----------------------------------------------------------------

  def site(job)
    JOBS.dig(job["name"], 0) || job["name"]
  end

  def meaning(job, workflow)
    JOBS.dig(job["name"], 1) || "#{workflow} (#{job['name']}) failed."
  end

  def fixes(problems)
    problems.filter_map { |p| FIXES.find { |re, _| p =~ re }&.last }.uniq
  end

  def trigger(run)
    case run["event"]
    when "push"
      "#{run['head_branch'] =~ /\Av?\d/ ? 'release' : 'code pushed to'} #{run['head_branch']}: #{run['display_title']}"
    when "schedule" then "scheduled run"
    when "workflow_dispatch" then run["actor"].to_h["login"] == "github-actions[bot]" ? "new data from the website sync" : "started by hand or by a Planning Center change"
    else run["event"].to_s
    end
  end

  def retries(run, items)
    names = items.map { |i| i.job["name"] }
    if (names & %w[prod dev]).any? then "Tries again within 6 hours."
    elsif names.include?("sync") then "Tries again within 6 hours."
    end
  end

  def clip(text, max)
    text.length <= max ? text : "#{text[0, max - 3]}..."
  end

  def list(names)
    names.length < 3 ? names.join(" and ") : "#{names[0..-2].join(', ')} and #{names.last}"
  end

  # One alert when dev and the rest have the same news, otherwise one each, so [DEV] is always right
  def split_dev(items)
    dev, rest = items.partition { |i| i.job["name"] == "dev" }
    news = ->(list) { list.map { |i| [i.kind, i.repeat, signature(i.problems)] }.uniq }
    return [items] if dev.any? && rest.any? && news.call(dev) == news.call(rest)

    [rest, dev].reject(&:empty?)
  end

  # @return [Hash, nil] :subject (push title), :text (push body), :link, :email
  #   (sent only if the push is refused; nil = no fallback)
  def compose(run, items, test: false)
    items = items.reject { |i| i.repeat == :today } unless test
    return if items.empty?

    failed, fixed, warned = %i[failed fixed warning].map { |k| items.select { |i| i.kind == k } }
    mark = "#{'[DEV] ' if items.all? { |i| i.job['name'] == 'dev' }}#{'TEST ' if test}"
    at = Time.parse(run["updated_at"]).getlocal.strftime("%a %b %-d, %-l:%M %p")
    main = [failed, fixed, warned].find(&:any?)
    sites = list(main.map { |i| site(i.job) }.uniq)
    deploys = failed.any? && failed.all? { |i| %w[prod dev].include?(i.job["name"]) }
    headline = if failed.any? then "#{sites} #{deploys ? 'did NOT update' : 'FAILED'}#{' (same problem again)' if failed.all?(&:repeat)}"
               elsif fixed.any? then "#{sites} FIXED: working again"
               else "#{sites} updated, with a warning"
               end
    icon = failed.any? ? "🚨" : (fixed.any? ? "✅" : "⚠️")
    subject = "#{icon} #{mark}#{headline}"

    problems = main.flat_map(&:problems).uniq
    how = fixes(problems)

    # The push: the actual problem, not "something failed", in as few parts as possible
    # (phones can show the parts out of order). Everything else is in the email.
    sms = [at]
    sms.concat(failed.map { |i| meaning(i.job, run["name"]) }.uniq) unless deploys
    # A build check names itself; any other error needs its step
    sms << "Step: #{failed.map(&:step).compact.uniq.first(2).map { |s| s.sub(/ \(.*/, '') }.join(', ')}" if failed.any?(&:step) && problems.grep(/ check: /).empty?
    sms.concat(problems.first(3).map { |p| "- #{clip(p, 180)}" })
    sms << "+#{problems.length - 3} more in the log" if problems.length > 3
    sms.concat(how.first(2).map { |f| "Fix: #{f}" })
    sms << retries(run, failed) if failed.any?

    email = [headline, "=" * headline.length, "", "When:     #{at} Central", "Workflow: #{run['name']} (run #{run['run_number']})",
             "Why it ran: #{trigger(run)}", "Commit:   #{run['head_sha'].to_s[0, 8]}", "Log:      #{run['html_url']}", ""]
    items.each do |i|
      email << "#{site(i.job)}: #{i.kind.to_s.upcase}" << "-" * 40
      email << meaning(i.job, run["name"]) if i.kind == :failed
      email << "Stopped at step: #{i.step}" if i.step
      email << "" << (i.kind == :failed ? "What went wrong:" : "Noticed in the content (the site did update):") if i.problems.any?
      email.concat(i.problems.first(50).map { |p| "  - #{p}" })
      email << "  ... and #{i.problems.length - 50} more" if i.problems.length > 50
      hints = fixes(i.problems)
      email.concat(["", "How to fix it:"] + hints.map { |f| "  - #{f}" }) if hints.any?
      email.concat(["", "Log up to the error:", i.log]) if i.log
      email << ""
    end
    email << retries(run, failed).to_s if failed.any?
    email << "Sent by .github/workflows/alerts.yml (docs/alerts.md)"

    already_emailed = failed.any? && failed.all? { |i| i.step == SYNC_REPORT_STEP }
    { subject: subject, text: sms.compact.join("\n"), link: run["html_url"], email: (already_emailed ? nil : email.join("\n")) }
  end

  # Push bodies of at most 300 characters (Planning Center), split between lines
  def split_text(body, max = 300)
    return [body] if body.length <= max

    room = max - 6 # " [1/9]"
    parts = [+""]
    body.split("\n").flat_map { |l| l.scan(/\S.{0,#{room - 1}}(?=\s|\z)|\S{1,#{room}}/) }.each do |line|
      if parts.last.empty? then parts.last << line
      elsif parts.last.length + line.length + 1 <= room then parts.last << "\n" << line
      else parts << +line
      end
    end
    parts.each_with_index.map { |p, i| "#{p} [#{i + 1}/#{parts.length}]" }
  end

  # ---- GitHub ------------------------------------------------------------------

  def http(uri, request)
    Net::HTTP.start(uri.host, uri.port, use_ssl: true, open_timeout: 15, read_timeout: 60) { |h| h.request(request) }
  end

  def with_retry(what, tries: 3)
    attempt = 0
    begin
      attempt += 1
      yield
    rescue StandardError => e
      raise if attempt >= tries

      puts "WARN: #{what}: #{e.message} (try #{attempt} of #{tries})"
      sleep attempt * 3
      retry
    end
  end

  def github(path, raw: false, tries: 3)
    with_retry("GitHub #{path}", tries: tries) do
      uri = URI("https://api.github.com/repos/#{ENV.fetch('GITHUB_REPOSITORY')}/#{path}")
      req = Net::HTTP::Get.new(uri, "Authorization" => "Bearer #{ENV.fetch('GH_TOKEN')}", "Accept" => "application/vnd.github+json", "User-Agent" => "site-alert")
      res = http(uri, req)
      if res.is_a?(Net::HTTPRedirection) # logs: a signed storage address (no token there)
        to = URI(res["location"])
        res = http(to, Net::HTTP::Get.new(to))
      end
      raise "HTTP #{res.code}" unless res.is_a?(Net::HTTPSuccess)

      raw ? res.body : JSON.parse(res.body)
    end
  end

  # A log that can't be read must not stop the alert. Just after a run ends GitHub answers 404
  # for its log for a few seconds: 6 tries wait 45 seconds in all.
  def job_log(job)
    @logs ||= {}
    @logs[job["id"]] ||= clean(github("actions/jobs/#{job['id']}/logs", raw: true, tries: 6))
  rescue StandardError => e
    @logs[job["id"]] = ["##[error]The log could not be read (#{e.message})"]
  end

  # The same job the last time it really ran (not skipped or cancelled)
  def previous_job(run, name)
    ran = ->(jobs) { jobs.find { |j| j["name"] == name && %w[success failure timed_out].include?(j["conclusion"]) } }
    if run["run_attempt"].to_i > 1
      job = ran.call(github("actions/runs/#{run['id']}/attempts/#{run['run_attempt'] - 1}/jobs?per_page=100")["jobs"])
      return job if job
    end
    @earlier ||= github("actions/workflows/#{run['workflow_id']}/runs?status=completed&per_page=15&created=#{URI.encode_www_form_component("<=#{run['created_at']}")}")["workflow_runs"]
                 .reject { |r| r["id"] == run["id"] || r["conclusion"] == "cancelled" }
    @earlier_jobs ||= {}
    @earlier.each do |r|
      job = ran.call(@earlier_jobs[r["id"]] ||= github("actions/runs/#{r['id']}/jobs?per_page=100")["jobs"])
      return job if job
    end
    nil
  end

  # ---- Sending -----------------------------------------------------------------

  # Push to David, in numbered parts when it is long. Each part is tried 3
  # times and must come back with an ID, or this raises.
  #
  # @param title [String] cut at TITLE_MAX
  # @param body [String]
  # @param link [String] what the button opens
  # @param button [String] the button's label
  def send_push(title, body, link, button = "Open the run")
    # Last part first: Church Center lists the newest on top, so they then read in order
    split_text(body).reverse.each_with_index do |part, i|
      sleep 2 if i.positive?
      with_retry("Push") do
        uri = URI("https://api.planningcenteronline.com/people/v2/church_center_announcements")
        req = Net::HTTP::Post.new(uri, "Content-Type" => "application/json", "User-Agent" => "site-alert")
        req.basic_auth(ENV.fetch("ROL_PLANNING_CENTER_CLIENT_ID"), ENV.fetch("ROL_PLANNING_CENTER_SECRET"))
        req.body = JSON.generate(data: { attributes: { title: title[0, TITLE_MAX], body: part, recipient_ids: PUSH_TO, link: link, link_text: button[0, BUTTON_MAX], auto_read_time: "1_week" } })
        res = http(uri, req)
        raise "Planning Center said #{res.code}: #{res.body.to_s[0, 200]}" unless res.is_a?(Net::HTTPSuccess)
        raise "Planning Center gave no announcement id" unless JSON.parse(res.body).dig("data", "id")
      end
    end
  end

  def send_email(subject, body)
    message = { Source: ENV.fetch("SES_FROM_EMAIL"), Destination: { ToAddresses: [EMAIL_TO] },
                Message: { Subject: { Data: subject, Charset: "UTF-8" }, Body: { Text: { Data: body, Charset: "UTF-8" } } } }
    Tempfile.create("alert") do |f|
      f.write(JSON.generate(message))
      f.flush
      with_retry("Email") do
        out, status = Open3.capture2e("aws", "ses", "send-email", "--region", "us-east-1", "--cli-input-json", "file://#{f.path}")
        raise out.strip unless status.success?
      end
    end
  end

  # ---- Main --------------------------------------------------------------------

  # A run that asked for this alert itself (its "alert" job) is still finishing
  def finished_run(id)
    40.times do
      run = github("actions/runs/#{id}")
      return run if run["status"] == "completed"

      sleep 5
    end
    raise "Run #{id} was still not finished"
  end

  def main(args)
    test = args.delete("--test")
    sending = args.delete("--send")
    run_id = args.first.to_s
    abort "usage: site_alert.rb RUN_ID [--send] [--test]" unless run_id =~ /\A\d+\z/

    run = finished_run(run_id)
    jobs = github("actions/runs/#{run_id}/jobs?per_page=100")["jobs"]
    puts "#{run['name']} run #{run['run_number']}: #{run['conclusion']} (#{jobs.map { |j| "#{j['name']} #{j['conclusion']}" }.join(', ')})"

    items = jobs.filter_map { |job| decide(job, previous_job(run, job["name"]), method(:job_log)) }
    if jobs.empty? && failed?(run) # an invalid workflow file: nothing even started
      items << Item.new(kind: :failed, job: { "name" => run["name"] }, problems: ["The workflow could not start: its file in .github/workflows is probably invalid"])
    end
    alerts = split_dev(items).filter_map { |group| compose(run, group, test: test) }
    if alerts.empty?
      puts items.any? ? "The same problem was already reported today: no alert" : "Nothing to report"
      return
    end

    alerts.each { |alert| puts "", "PUSH", alert[:subject], alert[:text], "Button: #{alert[:link]}", "", "EMAIL, only if the push is refused#{' (none)' unless alert[:email]}", alert[:email].to_s }
    return puts("", "Not sent (no --send)") unless sending

    # Push first; the email is the fallback. This run goes red only when an
    # alert reached David neither way, and GitHub then emails about that.
    broken = []
    alerts.each do |a|
      send_push(a[:subject], a[:text], a[:link])
      puts "SENT: push"
    rescue StandardError => e
      puts "::warning::The push was refused (#{e.message.to_s.lines.first.to_s.strip}); trying email"
      begin
        send_email(a[:subject], a[:email] || a[:text])
        puts "SENT: email"
      rescue StandardError => e2
        broken << a[:subject]
        puts "::error::The alert was not sent: #{e2.message.to_s.lines.first.to_s.strip}"
      end
    end
    exit 1 if broken.any?
  end
end

SiteAlert.main(ARGV.dup) if __FILE__ == $PROGRAM_NAME
