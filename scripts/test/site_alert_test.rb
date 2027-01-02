# frozen_string_literal: true

# Unit tests for scripts/site_alert.rb (no network, sends nothing)
#   ruby scripts/test/site_alert_test.rb

require "minitest/autorun"
require_relative "../site_alert"

class SiteAlertTest < Minitest::Test
  A = SiteAlert
  H1 = "##[error]SEO check: /events/x/: 8 <h1> elements (want 1)"
  WARN_LINE = "##[warning]Face check: /groups/a.jpg (on /groups/board/): no face data. Run: x"
  RUN = { "name" => "Deploy site", "run_number" => 7, "event" => "workflow_dispatch", "head_sha" => "abc", "html_url" => "https://x/1",
          "updated_at" => "2026-12-30T15:51:00Z", "actor" => { "login" => "github-actions[bot]" } }.freeze

  def job(name, conclusion, log, step: "Build", at: "2026-12-30T15:51:00Z")
    { "name" => name, "conclusion" => conclusion, "completed_at" => at, "log" => log,
      "steps" => conclusion == "success" ? [] : [{ "name" => step, "conclusion" => "failure" }] }
  end

  def decide(now, before = nil)
    A.decide(now, before, ->(j) { A.clean(j["log"]) })
  end

  def test_reads_check_errors_with_timestamps_and_colors
    log = "\uFEFF2026-12-30T15:51:45.58Z \e[2mbuild\e[22m\n2026-12-30T15:51:45.81Z #{H1}\n2026-12-30T15:51:45.82Z ##[error]Process completed with exit code 1."
    assert_equal ["SEO check: /events/x/: 8 <h1> elements (want 1)"], A.problems_in(A.clean(log))
  end

  def test_reads_the_old_list_format_and_plain_errors
    assert_equal ["Face check: /a.jpg: no face data", "Face check: /b.jpg: no face data"],
                 A.problems_in(["✗ Face check: 2 problem(s):", "  /a.jpg: no face data", "  /b.jpg: no face data", "##[error]Process completed with exit code 1."])
    assert_equal ["[sync_events] ERROR syncing events: HTTP 500"], A.problems_in(["  echo \"ERROR: not this\"", "[sync_events] ERROR syncing events: HTTP 500"])
  end

  def test_never_says_nothing
    assert_equal ["Uploading", "Killed"], A.problems_in(["Uploading", "Killed", "##[error]Process completed with exit code 137."])
    assert_equal ["No error message in the log"], A.problems_in([])
  end

  def test_same_failure_alerts_once_a_day
    now = job("prod", "failure", H1)
    assert_nil decide(now).repeat
    assert_equal :today, decide(now, job("prod", "failure", H1, at: "2026-12-30T06:30:00Z")).repeat
    assert_equal :earlier, decide(now, job("prod", "failure", H1, at: "2026-12-30T05:45:00Z")).repeat # 11:45 PM the day before
    assert_nil decide(now, job("prod", "failure", "##[error]SEO check: /: no <title>")).repeat
    assert_nil A.compose(RUN, [decide(now, job("prod", "failure", H1))])
  end

  def test_fixed_and_quiet_success
    assert_equal :fixed, decide(job("prod", "success", ""), job("prod", "failure", H1)).kind
    assert_nil decide(job("prod", "success", ""), job("prod", "success", ""))
    assert_nil decide(job("prod", "skipped", ""), job("prod", "failure", H1))
  end

  def test_a_warning_is_told_once
    now = job("prod", "success", WARN_LINE)
    assert_equal :warning, decide(now, job("prod", "success", "")).kind
    assert_nil decide(now, job("prod", "success", WARN_LINE))
  end

  def test_sync_leaves_a_failed_deploy_to_the_deploy_run
    waiting = job("sync", "failure", "#{A::DEPLOY_FAILED} (failure). See x", step: A::WAIT_STEP)
    assert_nil decide(waiting)
    assert_nil decide(job("sync", "success", ""), waiting)
    never = job("sync", "failure", "ERROR: the Deploy site run never started", step: A::WAIT_STEP)
    assert_equal ["ERROR: the Deploy site run never started"], decide(never).problems
    assert_includes File.read(File.expand_path("../deploy-and-wait.sh", __dir__)), A::DEPLOY_FAILED
  end

  def test_who_gets_a_text
    both = A.compose(RUN, [decide(job("prod", "failure", H1)), decide(job("dev", "failure", H1))])
    assert_equal "🚨 rol.church and dev.rol.church did NOT update", both[:subject]
    assert_equal "https://x/1", both[:link]
    assert_equal 1, both[:text].scan("8 <h1>").length
    assert_includes both[:text], "Fix: Planning Center"
    assert_operator A.split_text(both[:text]).length, :<=, 2
    dev = A.compose(RUN, [decide(job("dev", "failure", H1))])
    assert_equal "🚨 [DEV] dev.rol.church did NOT update", dev[:subject]
    refute_includes both[:text], "[DEV]"
    synced = A.compose(RUN, [decide(job("sync", "failure", "ERROR: x", step: A::SYNC_REPORT_STEP))])
    assert synced[:text]
    assert_nil synced[:email]
  end

  # Runs +main+'s sending part with fake channels. @return [Array] what was sent
  def deliver(push_ok:, email_ok: true)
    sent = []
    failed_job = job("prod", "failure", H1) # built here: the fakes run inside SiteAlert
    fake = { finished_run: ->(_id) { RUN.merge("id" => 1) }, github: ->(*) { { "jobs" => [failed_job] } }, previous_job: ->(*) { nil },
             job_log: ->(j) { A.clean(j["log"]) },
             send_push: ->(title, _body, link, *) { push_ok ? sent << [:push, title, link] : raise("down") },
             send_email: ->(subject, _body) { email_ok ? sent << [:email, subject] : raise("down too") } }
    fake.each { |name, body| A.singleton_class.send(:alias_method, "real_#{name}", name); A.define_singleton_method(name, &body) }
    status = 0
    capture_io { A.main(%w[1 --send]) rescue status = $!.is_a?(SystemExit) ? $!.status : raise }
    [sent, status]
  rescue SystemExit => e
    [sent, e.status]
  ensure
    fake.each_key { |name| A.singleton_class.send(:alias_method, name, "real_#{name}") }
  end

  def test_push_first_email_only_when_refused
    assert_equal [[[:push, "🚨 rol.church did NOT update", "https://x/1"]], 0], deliver(push_ok: true)
    assert_equal [[[:email, "🚨 rol.church did NOT update"]], 0], deliver(push_ok: false)
    assert_equal [[], 1], deliver(push_ok: false, email_ok: false)
  end

  def test_dev_is_told_apart_only_when_its_news_differs
    dev = decide(job("dev", "failure", H1))
    assert_equal 1, A.split_dev([decide(job("prod", "failure", H1)), dev]).length
    fixed = decide(job("prod", "success", ""), job("prod", "failure", H1))
    assert_equal ["✅ rol.church FIXED: working again", "🚨 [DEV] dev.rol.church did NOT update"],
                 A.split_dev([fixed, dev]).map { |g| A.compose(RUN, g)[:subject] }
    assert_empty A.split_dev([])
  end

  def test_text_parts_fit_and_lose_nothing
    body = (1..40).map { |i| "line #{i} #{'word ' * (i % 9)}".strip }.join("\n") + "\n" + "x" * 700
    parts = A.split_text(body)
    assert(parts.all? { |p| p.length <= 300 })
    assert_equal body.gsub(/\s/, ""), parts.map { |p| p.sub(/ \[\d+\/\d+\]\z/, "") }.join.gsub(/\s/, "")
    assert_equal ["short"], A.split_text("short")
  end

  # GitHub starts nothing after a run started with its own token: such a run must ask for the alert
  def test_workflows_the_bot_starts_ask_for_their_alert
    root = File.expand_path("../..", __dir__)
    text = Dir[File.join(root, "{.github/workflows/*.yml,scripts/*.sh}")].map { |f| File.read(f) }.join
    started = text.scan(/^\s*(?:- run: )?gh workflow run ([\w-]+\.yml)/).flatten.uniq - ["alerts.yml"]
    assert_includes started, "deploy.yml"
    started.each { |f| assert_match(/gh workflow run alerts\.yml .*live=true/, File.read(File.join(root, ".github/workflows", f)), f) }
  end

  # The names site_alert.rb relies on must match the workflow files
  def test_names_match_the_workflows
    dir = File.expand_path("../../.github/workflows", __dir__)
    sync = File.read(File.join(dir, "daily-sync.yml"))
    assert_includes sync, "name: #{A::WAIT_STEP}"
    assert_includes sync, "name: #{A::SYNC_REPORT_STEP}"
    watched = File.read(File.join(dir, "alerts.yml"))
    Dir[File.join(dir, "*.yml")].reject { |f| f.end_with?("alerts.yml") }.each do |f|
      assert_includes watched, "- #{File.read(f)[/^name: (.+)$/, 1]}\n", "#{File.basename(f)} is not in alerts.yml"
    end
  end
end
