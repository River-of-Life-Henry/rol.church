# frozen_string_literal: true

require "net/http"
require "json"
require "uri"
require_relative "caller"

# Planning Center People: find or add the person, save the note, open the workflow card.
class Pco
  class Error < StandardError; end
  BASE = "https://api.planningcenteronline.com/people/v2"
  # New people we couldn't name yet: "New Contact (309) 555-1234"
  PLACEHOLDER_FIRST = "New Contact"

  def initialize(id:, secret:, workflow_id:, note_category_id:, assignee_id:)
    @id = id
    @secret = secret
    @workflow_id = workflow_id
    @note_category_id = note_category_id
    @assignee_id = assignee_id
  end

  # → { id:, first:, name:, created:, others: [names sharing the number], placeholder: }
  def find_or_create(number, caller_id_name = nil, known_id: nil)
    found = number.to_s.start_with?("+") ? search(number) : search_short(number)
    found = [by_id(known_id)].compact if found.empty? && known_id
    if found.any?
      person = pick(found)
      a = person["attributes"]
      placeholder = a["first_name"] == PLACEHOLDER_FIRST
      if placeholder && (named = Caller.name_from_caller_id(caller_id_name))
        call(:patch, "/people/#{person['id']}", data("Person", first_name: named[0], last_name: named[1]))
        return { id: person["id"], first: named[0], name: named.join(" "), created: false, others: [], placeholder: false }
      end
      return { id: person["id"], first: a["nickname"].to_s.empty? ? a["first_name"] : a["nickname"], name: a["name"], created: false,
               others: found.reject { |p| p["id"] == person["id"] }.map { |p| p["attributes"]["name"] }, placeholder: placeholder }
    end
    create(number, caller_id_name)
  end

  def add_note(person_id, text)
    call(:post, "/people/#{person_id}/notes", data("Note", note: text, note_category_id: @note_category_id))["data"]["id"]
  end

  def update_note(note_id, text)
    call(:patch, "/notes/#{note_id}", data("Note", note: text))
  end

  # One open card per person: a new message joins the open card, or opens a new one
  def add_card(person_id, text)
    cards = call(:get, "/people/#{person_id}/workflow_cards?include=workflow&per_page=100")["data"]
    open_card = cards.find do |c|
      c.dig("relationships", "workflow", "data", "id") == @workflow_id.to_s &&
        c["attributes"]["completed_at"].nil? && c["attributes"]["removed_at"].nil?
    end
    card_id = open_card ? open_card["id"] : call(:post, "/workflows/#{@workflow_id}/cards", data("WorkflowCard", person_id: person_id, assignee_id: @assignee_id))["data"]["id"]
    call(:post, "/people/#{person_id}/workflow_cards/#{card_id}/notes", data("WorkflowCardNote", note: text))
    { id: card_id, new: open_card.nil? }
  end

  private

  # By digits, then checked exactly. (The e164 search misses people added recently: seen 2026-12-21.)
  def search(number)
    digits = number.sub(/\A\+1(?=\d{10}\z)/, "").delete("+")
    result = call(:get, "/people?where[search_phone_number]=#{digits}&include=phone_numbers&per_page=25")
    exact = (result["included"] || []).select { |i| i["type"] == "PhoneNumber" && i["attributes"]["e164"] == number }.to_h { |i| [i["id"], true] }
    result["data"].select { |p| (p.dig("relationships", "phone_numbers", "data") || []).any? { |n| exact[n["id"]] } }
  end

  # nil when the person was deleted or merged since
  def by_id(id)
    call(:get, "/people/#{id}")["data"]
  rescue Error
    nil
  end

  # Short codes ("72975") can't be saved as phone numbers: they are found by the last name we gave them
  def search_short(number)
    call(:get, "/people?where[first_name]=#{URI.encode_www_form_component(PLACEHOLDER_FIRST)}&where[last_name]=#{URI.encode_www_form_component(number.to_s)}&per_page=5")["data"]
  end

  # A family can share a number: adults first, then active, then the oldest record
  def pick(people)
    people.min_by { |p| a = p["attributes"]; [a["child"] ? 1 : 0, a["status"] == "active" ? 0 : 1, a["created_at"].to_s] }
  end

  def create(number, caller_id_name)
    named = Caller.name_from_caller_id(caller_id_name)
    first, last = named || [PLACEHOLDER_FIRST, Caller.pretty(number)]
    id = call(:post, "/people", data("Person", first_name: first, last_name: last))["data"]["id"]
    if number.start_with?("+")
      begin
        call(:post, "/people/#{id}/phone_numbers", data("PhoneNumber", number: Caller.pretty(number), location: "Mobile", primary: true))
      rescue StandardError
        call(:delete, "/people/#{id}") # never leave a person nobody can find by number (the retry would add another)
        raise
      end
    end
    { id: id, first: first, name: "#{first} #{last}", created: true, others: [], placeholder: named.nil? }
  end

  def data(type, attributes)
    { data: { type: type, attributes: attributes } }
  end

  def call(method, path, body = nil, tries: 3)
    uri = URI(BASE + path)
    request = Net::HTTP.const_get(method.to_s.capitalize).new(uri)
    request.basic_auth(@id, @secret)
    request["Content-Type"] = "application/json"
    request["User-Agent"] = "River of Life phone service"
    request.body = body.to_json if body
    response = Net::HTTP.start(uri.host, uri.port, use_ssl: true, open_timeout: 5, read_timeout: 15) { |http| http.request(request) }
    if response.code == "429" && tries > 1
      sleep([response["Retry-After"].to_i, 1].max)
      return call(method, path, body, tries: tries - 1)
    end
    # Never put the body in an error: it can hold someone's private message
    raise Error, "Planning Center #{method.upcase} #{path.sub(/\?.*/, '')} → #{response.code}" unless response.code.start_with?("2")
    response.body.to_s.empty? ? {} : JSON.parse(response.body)
  end
end
