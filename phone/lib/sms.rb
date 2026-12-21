# frozen_string_literal: true

require "net/http"
require "json"
require_relative "caller"

# Sends texts through Plivo. `allow` is the safety switch: "all", "none", or a list of numbers (test mode).
class Sms
  def initialize(auth_id:, token:, from:, allow:)
    @auth_id = auth_id
    @token = token
    @from = from
    @allow = allow.to_s
  end

  def allowed?(to)
    return true if @allow == "all"
    @allow.split(",").map { |n| Caller.e164(n) }.include?(to)
  end

  # :sent, or :held when the safety switch blocks it
  def send_text(to, text)
    return :held unless allowed?(to)
    uri = URI("https://api.plivo.com/v1/Account/#{@auth_id}/Message/")
    request = Net::HTTP::Post.new(uri, "Content-Type" => "application/json")
    request.basic_auth(@auth_id, @token)
    request.body = { src: @from, dst: to, text: text }.to_json
    response = Net::HTTP.start(uri.host, uri.port, use_ssl: true, open_timeout: 5, read_timeout: 15) { |h| h.request(request) }
    raise "Plivo send failed: #{response.code}" unless response.code.start_with?("2")
    :sent
  end
end
