# frozen_string_literal: true

require "json"
require "net/http"
require "uri"
require "openssl"
require "base64"

module GoogleCalendarMirror
  # One Google calendar, through the Calendar API v3. Never invites or emails
  # anyone (sendUpdates=none). Retries rate limits and server errors.
  class GoogleCalendar
    API = "https://www.googleapis.com/calendar/v3"
    SCOPE = "https://www.googleapis.com/auth/calendar"

    # A Google API error with its HTTP status.
    class HttpError < StandardError
      # @return [Integer]
      attr_reader :code

      # @param code [Integer]
      # @param msg [String]
      def initialize(code, msg)
        @code = code
        super(msg)
      end
    end

    # @param id [String] calendar id
    # @param token [String] OAuth access token
    def initialize(id, token)
      @id = id
      @token = token
    end

    # A token from GOOGLE_ACCESS_TOKEN (keyless sign-in in GitHub Actions) or a
    # service-account key in GOOGLE_SERVICE_ACCOUNT_JSON.
    #
    # @param env [Hash]
    # @return [String, nil] nil when neither is set
    def self.token_from(env)
      return env["GOOGLE_ACCESS_TOKEN"] unless env["GOOGLE_ACCESS_TOKEN"].to_s.empty?
      json = env["GOOGLE_SERVICE_ACCOUNT_JSON"].to_s
      return nil if json.empty?
      sa = JSON.parse(json)
      now = Time.now.to_i
      b64 = ->(s) { Base64.urlsafe_encode64(s, padding: false) }
      head = b64.(JSON.generate({ alg: "RS256", typ: "JWT" }))
      claims = b64.(JSON.generate({ iss: sa["client_email"], scope: SCOPE, aud: "https://oauth2.googleapis.com/token",
                                    iat: now, exp: now + 3600 }))
      sig = b64.(OpenSSL::PKey::RSA.new(sa["private_key"]).sign("SHA256", "#{head}.#{claims}"))
      res = Net::HTTP.post_form(URI("https://oauth2.googleapis.com/token"),
                                grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: "#{head}.#{claims}.#{sig}")
      raise "Google token: #{res.code} #{res.body[0, 200]}" unless res.is_a?(Net::HTTPSuccess)
      JSON.parse(res.body)["access_token"]
    end

    # Every event, including deleted ones (their ids can't be reused) and
    # repeating series as one master each.
    #
    # @return [Array<Hash>]
    def events
      items = []
      page = nil
      loop do
        q = "singleEvents=false&showDeleted=true&maxResults=2500"
        q += "&pageToken=#{URI.encode_www_form_component(page)}" if page
        j = request(:get, "#{events_url}?#{q}")
        items.concat(j["items"] || [])
        page = j["nextPageToken"]
        break unless page
      end
      items
    end

    # Adds the event; an id Google already knows (deleted earlier) is overwritten.
    # @param body [Hash]
    def insert(body)
      request(:post, "#{events_url}?sendUpdates=none", body)
    rescue HttpError => e
      raise unless e.code == 409
      update(body)
    end

    # @param body [Hash] full event (replaces it)
    def update(body)
      request(:put, "#{event_url(body['id'])}?sendUpdates=none", body)
    end

    # @param id [String]
    def delete(id)
      request(:delete, "#{event_url(id)}?sendUpdates=none")
    rescue HttpError => e
      raise unless [404, 410].include?(e.code)
    end

    # @param id [String]
    # @param recurrence [Array<String>]
    def set_recurrence(id, recurrence)
      request(:patch, "#{event_url(id)}?sendUpdates=none", { "recurrence" => recurrence })
    end

    private

    def events_url = "#{API}/calendars/#{URI.encode_www_form_component(@id)}/events"

    def event_url(id) = "#{events_url}/#{URI.encode_www_form_component(id)}"

    def request(verb, url, body = nil)
      uri = URI(url)
      klass = { get: Net::HTTP::Get, post: Net::HTTP::Post, put: Net::HTTP::Put,
                patch: Net::HTTP::Patch, delete: Net::HTTP::Delete }.fetch(verb)
      6.times do |attempt|
        req = klass.new(uri)
        req["Authorization"] = "Bearer #{@token}"
        req["Accept"] = "application/json"
        if body
          req["Content-Type"] = "application/json"
          req.body = JSON.generate(body)
        end
        res = Net::HTTP.start(uri.host, uri.port, use_ssl: true, open_timeout: 10, read_timeout: 30) { |h| h.request(req) }
        code = res.code.to_i
        return(res.body.to_s.empty? ? {} : JSON.parse(res.body)) if code.between?(200, 299)
        limited = code == 429 || code >= 500 || (code == 403 && res.body.to_s.include?("rateLimitExceeded"))
        raise HttpError.new(code, "#{verb.upcase} #{uri.path} → #{code} #{res.body.to_s[0, 300]}") unless limited && attempt < 5
        sleep [(res["Retry-After"] || 2**(attempt + 1)).to_i, 30].min
      end
    end
  end
end
