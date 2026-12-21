# frozen_string_literal: true

# ruby test/phone_test.rb   (no network: fake Planning Center, texts and storage)
require "minitest/autorun"
require "rexml/document"
require_relative "../lib/recorder"
require_relative "../lib/xml"
require_relative "../lib/pco"

class FakeStore
  attr_reader :rows
  def initialize = (@rows = Hash.new { |h, k| h[k] = {} }; @locks = {})
  def get(key) = @rows[key].dup
  def merge(key, fields) = @rows[key].merge!(fields.compact.transform_keys(&:to_s))
  def claim(key, _s) = @locks[key] ? false : (@locks[key] = true)
  def release(key) = @locks.delete(key)
end

class FakePco
  attr_reader :notes, :cards, :lookups
  attr_accessor :person, :fail_cards
  def initialize(person = { id: "1", first: "Sam", others: [], placeholder: false, created: false }) = (@person = person; @notes = {}; @cards = []; @lookups = [])
  def find_or_create(number, name, known_id: nil) = (@lookups << [number, name]; (@known ||= []) << known_id; @person)
  def known = @known
  def add_note(id, text) = (n = "n#{@notes.size + 1}"; @notes[n] = text; n)
  def update_note(id, text) = @notes[id] = text
  def add_card(id, text)
    raise "card down" if fail_cards
    @cards << text
    { id: "c1", new: @cards.size == 1 }
  end
end

class FakeSms
  attr_reader :sent
  def initialize(result = :sent) = (@sent = []; @result = result)
  def send_text(to, text) = (@sent << [to, text]; @result)
end

class PhoneTest < Minitest::Test
  AT = Time.utc(2026, 12, 21, 16, 30)

  def setup
    @store = FakeStore.new; @pco = FakePco.new; @sms = FakeSms.new
    @r = Recorder.new(pco: @pco, sms: @sms, store: @store)
  end

  def text(uuid = "m1", body: "Hi, what time is church?", from: "13095551234", media: []) = @r.text(uuid: uuid, from: from, body: body, media: media, at: AT)

  def test_text_is_noted_carded_and_answered
    text
    assert_includes @pco.notes["n1"], "Hi, what time is church?"
    assert_includes @pco.notes["n1"], "Monday, December 21, 2026 at 10:30 AM" # Central, not UTC
    assert_includes @pco.notes["n1"], "(309) 555-1234"
    assert_includes @pco.notes["n1"], "We answered automatically"
    assert_equal 1, @pco.cards.size
    assert_equal "+13095551234", @sms.sent[0][0]
    assert_includes @sms.sent[0][1], "Hi Sam"
  end

  def test_second_text_same_day_is_saved_but_not_answered_again
    text("m1"); text("m2", body: "Thanks!")
    assert_equal 2, @pco.notes.size
    assert_equal 1, @sms.sent.size
  end

  def test_retry_never_saves_or_answers_twice
    text; text
    assert_equal [1, 1, 1], [@pco.notes.size, @pco.cards.size, @sms.sent.size]
  end

  def test_retry_after_a_failure_finishes_without_repeating
    @pco.fail_cards = true
    assert_raises(RuntimeError) { text }
    @pco.fail_cards = false
    text
    assert_equal [1, 1, 1], [@pco.notes.size, @pco.cards.size, @sms.sent.size]
  end

  def test_new_person_is_asked_their_name
    @pco.person = { id: "2", first: "New Contact", others: [], placeholder: true, created: true }
    text
    assert_includes @sms.sent[0][1], "What's your name?"
    refute_includes @sms.sent[0][1], "New Contact"
  end

  def test_crisis_is_urgent_and_always_answered
    text("m1"); text("m2", body: "I dont want to be here anymore")
    text("m3", body: "I want to die")
    assert_equal 2, @sms.sent.size
    assert_includes @sms.sent[1][1], "988"
    assert @pco.cards.last.start_with?("URGENT")
  end

  def test_crisis_words
    ["I'm suicidal", "going to kill myself", "I don't want to live", "I don’t want to be here anymore", "he is hitting me", "I overdosed"].each { |t| assert Words.crisis?(t), t }
    ["What time is church?", "This traffic is killing me", "My dog died", "I want to dine with you", "end of the year"].each { |t| refute Words.crisis?(t), t }
  end

  def test_robots_and_keywords_are_saved_but_not_answered
    text("a", from: "18334082602"); text("b", from: "72975"); text("c", body: "STOP"); text("d", from: "anonymous")
    assert_equal 4, @pco.notes.size
    assert_empty @sms.sent
  end

  def test_a_just_added_person_is_remembered
    text("m1"); text("m2")
    assert_equal [nil, "1"], @pco.known
  end

  def test_first_message_after_a_cold_start_is_central_time
    code = %(require "#{File.expand_path('../lib/recorder', __dir__)}"; require "time"; t = Time.parse("2026-12-21T17:09:08+00:00"); Time.now.to_s; puts Recorder.allocate.send(:stamp, t))
    out = IO.popen({ "TZ" => ":UTC" }, [RbConfig.ruby, "-e", code], &:read)
    assert_includes out, "11:09 AM"
  end

  # The real Pco class with canned Planning Center answers
  def test_search_only_accepts_an_exact_number
    pco = Pco.new(id: "a", secret: "b", workflow_id: 1, note_category_id: 1, assignee_id: 1)
    person = ->(id, name, n, child) { { "id" => id, "attributes" => { "first_name" => name, "name" => name, "child" => child, "status" => "active", "created_at" => id }, "relationships" => { "phone_numbers" => { "data" => [{ "id" => n }] } } } }
    number = ->(id, e) { { "type" => "PhoneNumber", "id" => id, "attributes" => { "e164" => e } } }
    pco.define_singleton_method(:call) { |*_a, **_k| { "data" => [person["1", "Kid", "n1", true], person["2", "Mom", "n2", false], person["3", "Wrong", "n3", false]], "included" => [number["n1", "+13095551234"], number["n2", "+13095551234"], number["n3", "+17735551234"]] } }
    found = pco.find_or_create("+13095551234")
    assert_equal "Mom", found[:first]
    assert_equal ["Kid"], found[:others]
  end

  def test_picture_only
    text(body: "", media: ["https://media.example/1.jpg"])
    assert_includes @pco.notes["n1"], "https://media.example/1.jpg"
  end

  def test_test_mode_says_so
    @sms = FakeSms.new(:held); @r = Recorder.new(pco: @pco, sms: @sms, store: @store)
    text
    assert_includes @pco.notes["n1"], "Test mode"
  end

  def test_voicemail
    @store.merge("call#c", from: "13095551234", caller_name: "SMITH JOHN", started_at: AT.iso8601, duration: "72", recording_url: "https://r/1.mp3", transcript: "Please pray for my mom")
    @r.call("c")
    note = @pco.notes["n1"]
    ["Voicemail", "Please pray for my mom", "https://r/1.mp3", "1 min 12 sec", "Caller ID: SMITH JOHN"].each { |t| assert_includes note, t }
    assert_equal ["+13095551234", "SMITH JOHN"], @pco.lookups[0]
    assert_empty @sms.sent
  end

  def test_hang_up_is_still_recorded
    @store.merge("call#c", from: "13095551234", started_at: AT.iso8601, duration: "9")
    @r.call("c")
    assert_includes @pco.notes["n1"], "Phone call, no message left"
    assert_equal 1, @pco.cards.size
  end

  def test_late_transcript_updates_the_same_note
    @store.merge("call#c", from: "13095551234", started_at: AT.iso8601, recording_url: "https://r/1.mp3")
    @r.call("c")
    @store.merge("call#c", transcript: "Call me back"); @r.call("c")
    assert_equal 1, @pco.notes.size
    assert_includes @pco.notes["n1"], "Call me back"
    assert_includes @pco.cards.last, "Call me back"
  end

  def test_caller_id_names
    { "SMITH JOHN" => %w[John Smith], "SMITH,JOHN A" => %w[John Smith], "MCDONALD MARY" => %w[Mary McDonald], "O'BRIEN PAT" => %w[Pat O'Brien] }.each { |raw, want| assert_equal want, Caller.name_from_caller_id(raw), raw }
    assert_equal ["Henry Pharmacy", "(Business)"], Caller.name_from_caller_id("HENRY PHARMACY")
    ["WIRELESS CALLER", "Unknown", "", nil, "13095551234", "V12091234", "PEORIA"].each { |raw| assert_nil Caller.name_from_caller_id(raw), raw.inspect }
  end

  def test_numbers
    assert_equal "+13095551234", Caller.e164("1 (309) 555-1234")
    assert_equal "+13095551234", Caller.e164("3095551234")
    assert_equal "72975", Caller.e164("72975")
    assert_nil Caller.e164("anonymous")
  end

  def test_voice_script_never_transfers_and_is_valid
    [Xml.greeting("https://x/phone/k"), Xml.voicemail("https://x/phone/k"), Xml.thanks].each do |xml|
      REXML::Document.new(xml)
      refute_match(/<(Dial|Conference|Redirect|Transfer)/, xml)
    end
    greeting = Xml.greeting("https://x/phone/k")
    assert_operator greeting.index("9 1 1"), :<, greeting.index("<Record")
    assert_match(/Record action="https:\/\/x\/phone\/k\/saved"/, greeting)
  end

  def test_texts_fit_the_cheap_format_and_two_parts
    [Words.reply_known("Christopher"), Words.reply_new, Words.reply_crisis].each do |t|
      assert_match(/\A[\x20-\x7E]+\z/, t)
      assert_operator t.length, :<=, 306, t
    end
  end
end
