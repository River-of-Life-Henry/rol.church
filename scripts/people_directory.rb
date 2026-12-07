# frozen_string_literal: true

# ==============================================================================
# PeopleDirectory: people from Planning Center People, one request each
# ==============================================================================
#
# Used by sync_groups.rb (group leaders) and sync_team.rb (staff). Each person
# is fetched once per run with their custom fields included
# (people/{id}?include=field_data), and remembered, so a leader of several
# groups costs one request. Before (2026-12-07): two requests per leader per
# group (person + field_data), ~42 calls a sync; Planning Center allows 100
# per 20s across every script, and going over made every script wait ~20s.
#
# Website fields live on the People tab "Website - ROL.Church" (WEBSITE_TAB_ID);
# their ids are looked up once per run by name ("Bio", "Position Title").
#
#   people = PeopleDirectory.new(PCO::Client.api)
#   p = people.person("13451237")
#   p.attributes["first_name"]; p.field("bio"); p.field("position title")
# ==============================================================================
class PeopleDirectory
  WEBSITE_TAB_ID = "239509"

  # One person: their People attributes and Website-tab field values
  Person = Struct.new(:id, :attributes, :fields) do
    # @param name [String] field name, case-insensitive ("bio", "position title")
    # @return [String, nil]
    def field(name) = fields[name.downcase]
  end

  # @param api [PCO::API]
  def initialize(api)
    @api = api
    @people = {}
    @mutex = Mutex.new
  end

  # @param id [String, Integer]
  # @return [Person] (raises if Planning Center fails)
  def person(id)
    id = id.to_s
    @mutex.synchronize { return @people[id] if @people.key?(id) }
    response = @api.people.v2.people[id].get(include: "field_data")
    values = (response["included"] || []).select { |i| i["type"] == "FieldDatum" }.to_h do |fd|
      [fd.dig("relationships", "field_definition", "data", "id"), fd.dig("attributes", "value")]
    end
    fields = website_field_ids.to_h { |name, def_id| [name, values[def_id]] }
    found = Person.new(id, response.dig("data", "attributes") || {}, fields)
    @mutex.synchronize { @people[id] = found }
  end

  private

  # @return [Hash{String=>String}] lowercase field name -> field definition id
  def website_field_ids
    @mutex.synchronize do
      @website_field_ids ||= begin
        defs = @api.people.v2.tabs[WEBSITE_TAB_ID].field_definitions.get(per_page: 100)["data"] || []
        defs.to_h { |d| [d.dig("attributes", "name").to_s.downcase, d["id"]] }
      end
    end
  end
end
