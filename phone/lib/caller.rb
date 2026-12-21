# frozen_string_literal: true

# Phone numbers and caller-ID names.
module Caller
  TOLL_FREE = %w[800 833 844 855 866 877 888].freeze
  STOP_WORDS = ["stop", "stopall", "stop all", "end", "quit", "cancel", "unsubscribe", "unsub", "start", "yes", "resume", "unstop", "go", "help", "info"].freeze
  # Caller-ID text that isn't a name
  NOT_A_NAME = /wireless|cell(ular)?\s?phone|unknown|unavailable|anonymous|private|restricted|toll\s?free|out of area|telemarket|spam|scam|^v\d+|^\W*$|^[\d\s()+-]+$/i
  BUSINESS = /\b(llc|inc|corp|co|company|church|bank|school|hospital|clinic|dental|medical|office|dept|department|county|city of|village|state of|insurance|services?|center|centre|store|pharmacy|farm|ministr(y|ies)|assoc\w*|group|credit union|library|police|fire)\b/i

  module_function

  # "+13095551234" for US numbers; short codes and foreign numbers keep their digits; nil when hidden
  def e164(raw)
    digits = raw.to_s.gsub(/\D/, "")
    return nil if digits.empty? || digits.length < 3
    return "+1#{digits}" if digits.length == 10
    return "+#{digits}" if digits.length > 10
    digits
  end

  def pretty(number)
    m = number.to_s.match(/\A\+1(\d{3})(\d{3})(\d{4})\z/)
    m ? "(#{m[1]}) #{m[2]}-#{m[3]}" : number.to_s
  end

  # Short codes and toll-free senders are nearly always automated: record them, never auto-reply (two robots could loop)
  def automated?(number)
    n = number.to_s
    return true if n.gsub(/\D/, "").length < 10
    TOLL_FREE.include?(n[/\A\+1(\d{3})/, 1])
  end

  def keyword?(text)
    STOP_WORDS.include?(text.to_s.downcase.strip.sub(/[.!]+\z/, ""))
  end

  # Caller-ID name → [first, last], or nil when it isn't a usable name. Phone companies send "SMITH JOHN" or "SMITH,JOHN A".
  def name_from_caller_id(raw)
    text = raw.to_s.strip.squeeze(" ")
    return nil if text.length < 3 || text.match?(NOT_A_NAME)
    text = text.sub(/\s+(IL|IA|IN|WI|MO|KY)\z/, "") if text.split.length > 2 && !text.include?(",")
    return [cap(text), "(Business)"] if text.match?(BUSINESS)
    last, rest = text.include?(",") ? text.split(",", 2).map(&:strip) : text.split(" ", 2)
    return nil if rest.to_s.empty?
    first = rest.split.first
    return nil unless [first, last].all? { |w| w.match?(/\A[A-Za-z][A-Za-z'.-]+\z/) }
    [cap(first), cap(last)]
  end

  def cap(text)
    text.downcase.gsub(/(\A|[\s'-])([a-z])/) { "#{$1}#{$2.upcase}" }.sub(/\AMc([a-z])/) { "Mc#{$1.upcase}" }
  end
end
