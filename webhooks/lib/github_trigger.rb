# frozen_string_literal: true

# ==============================================================================
# GitHub Actions Workflow Trigger
# ==============================================================================
#
# Triggers the daily-sync.yml workflow via GitHub's workflow_dispatch API.
# Passes the webhook source so the workflow can run targeted syncs:
#   - pco: Run all Planning Center syncs (events, groups, team, etc.)
#   - cloudflare: Run only Cloudflare video sync
#   - all: everything (a debounced batch with both)
# Called by SyncQueue (debounced), never straight from a webhook.
#
# ==============================================================================

require "net/http"
require "uri"
require "json"

module GithubTrigger
  GITHUB_API = "https://api.github.com"
  WORKFLOW_FILE = "daily-sync.yml"

  class << self
    # Trigger the sync workflow via workflow_dispatch
    #
    # @param triggered_by [String] what caused it (shown in the run's log)
    # @param sync_source [String] "pco", "cloudflare" or "all" (daily-sync.yml input)
    # @return [Hash] { success: Boolean, error: String (optional) }
    def dispatch_sync_workflow(triggered_by:, sync_source: triggered_by)
      result = post_dispatch(triggered_by, sync_source)
      # GitHub disables scheduled workflows after 60 days without commits in a
      # public repo; dispatching a disabled workflow fails with 422. Re-enable
      # it and try once more.
      if !result[:success] && result[:error].to_s.include?("disabled workflow")
        enabled = enable_workflow
        result = post_dispatch(triggered_by, sync_source) if enabled[:success]
      end
      result
    end

    # Re-enable daily-sync.yml if GitHub disabled it.
    #
    # @return [Hash] { success:, state:, enabled_now: }
    def ensure_workflow_enabled
      state = workflow_state
      return { success: false, error: state[:error] } unless state[:success]
      return { success: true, state: state[:state], enabled_now: false } if state[:state] == "active"
      enable_workflow.merge(state: state[:state], enabled_now: true)
    end

    private

    def workflow_state
      res = github(:get, "/repos/#{ENV['GITHUB_REPO']}/actions/workflows/#{WORKFLOW_FILE}")
      return { success: false, error: "GitHub #{res.code}" } unless res.code == "200"
      { success: true, state: JSON.parse(res.body)["state"] }
    end

    def enable_workflow
      res = github(:put, "/repos/#{ENV['GITHUB_REPO']}/actions/workflows/#{WORKFLOW_FILE}/enable")
      puts(res.code == "204" ? "WARN: daily-sync.yml was disabled; re-enabled it" : "ERROR: could not enable workflow: #{res.code}")
      { success: res.code == "204" }
    end

    def github(method, path, body = nil)
      uri = URI("#{GITHUB_API}#{path}")
      req = (method == :get ? Net::HTTP::Get : Net::HTTP::Put).new(uri)
      req["Authorization"] = "Bearer #{ENV['GITHUB_PAT']}"
      req["Accept"] = "application/vnd.github+json"
      req["X-GitHub-Api-Version"] = "2022-11-28"
      req["User-Agent"] = "rol-webhooks"
      req.body = JSON.generate(body) if body
      Net::HTTP.start(uri.hostname, uri.port, use_ssl: true, open_timeout: 10, read_timeout: 30) { |h| h.request(req) }
    end

    def post_dispatch(triggered_by, sync_source)
      repo = ENV["GITHUB_REPO"]
      token = ENV["GITHUB_PAT"]

      unless repo
        return { success: false, error: "GITHUB_REPO not configured" }
      end

      unless token
        return { success: false, error: "GITHUB_PAT not configured" }
      end

      uri = URI("#{GITHUB_API}/repos/#{repo}/actions/workflows/#{WORKFLOW_FILE}/dispatches")

      request = Net::HTTP::Post.new(uri)
      request["Authorization"] = "Bearer #{token}"
      request["Accept"] = "application/vnd.github+json"
      request["X-GitHub-Api-Version"] = "2022-11-28"
      request["User-Agent"] = "rol-webhooks"

      # Pass the source so workflow can run targeted sync
      request.body = JSON.generate({
        ref: "main",
        inputs: {
          triggered_by: triggered_by,
          sync_source: sync_source
        }
      })

      response = Net::HTTP.start(uri.hostname, uri.port, use_ssl: true) do |http|
        http.open_timeout = 10
        http.read_timeout = 30
        http.request(request)
      end

      # GitHub returns 204 No Content on success
      if response.code == "204"
        puts "INFO: Workflow dispatch successful (sync_source: #{sync_source})"
        { success: true }
      else
        error_body = JSON.parse(response.body) rescue { "message" => response.body }
        error_msg = "GitHub API error: #{response.code} - #{error_body['message']}"
        puts "ERROR: #{error_msg}"
        { success: false, error: error_msg }
      end
    rescue Net::OpenTimeout, Net::ReadTimeout => e
      { success: false, error: "GitHub API timeout: #{e.message}" }
    rescue => e
      { success: false, error: "GitHub API error: #{e.message}" }
    end
  end
end
