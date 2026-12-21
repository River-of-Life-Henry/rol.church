# frozen_string_literal: true

# Every word a caller hears or a texter reads. Change wording here only.
# Keep texts in plain characters (no curly quotes, dashes or emoji): one odd
# character switches SMS to a format with 70 characters per part instead of 160.
module Words
  VOICE = "Polly.Joanna"

  GREETING = [
    "Hi! You've reached River of Life, in Henry, Illinois. We're so glad you called.",
    "We'd love to see you this week. On Sundays, Christian Education is at 10, and worship is at 11. " \
    "On Wednesdays, Bible study is at 7 in the evening.",
    "We're at 425 University Avenue, and everything else is on our website, <say-as interpret-as=\"characters\">ROL</say-as> dot church.",
    "If this is an emergency, please hang up and dial 9 1 1. If you're hurting and need someone right now, " \
    "you can call or text 9 8 8, any time, day or night.",
    "Now, we'd love to hear from you. After the tone, tell us your name, and how we can help, or how we can pray for you. " \
    "When you're done, just hang up."
  ].freeze
  SKIP_HINT = "To leave a message right away, press 1."
  THANKS = "Thank you for calling River of Life. We got your message, and one of us will call you back. God bless you!"
  NOTHING_RECORDED = "We didn't catch a message. That's okay. Call us back any time, or text us at this same number. God bless you!"
  FALLBACK = "Hi! You've reached River of Life, in Henry, Illinois. We're having a little trouble with our phone. " \
             "Please text us at this number, or visit R O L dot church. We're sorry about that, and we'd love to hear from you."

  # First text in a while from someone we know
  def self.reply_known(first_name)
    "Hi #{first_name}, it's River of Life! We got your text, and one of us will get back to you soon. " \
    "If it's an emergency, please call 911. If you need someone right now, call or text 988 any time."
  end

  # First text from someone new: ask their name (caller ID names don't come with texts)
  def self.reply_new
    "Hi, this is River of Life in Henry! Thanks for texting us. We got your message, and one of us will get back to you soon. " \
    "What's your name? If it's an emergency, please call 911. If you need someone right now, call or text 988 any time."
  end

  # Sounds like someone may be in danger. Always sent, even if we just replied.
  def self.reply_crisis
    "We're so glad you told us. You matter, and you are not alone. Please call or text 988 right now. A caring person is there " \
    "24 hours a day. If you are in danger, call 911. Someone from River of Life will reach out to you too."
  end

  CRISIS = /\b(suicid\w*|kill(ing)?\s+my\s?self|end(ing)?\s+(my\s+life|it\s+all)|want\s+to\s+die|wanna\s+die|don'?t\s+want\s+to\s+(live|be\s+here\s+any\s?more|be\s+alive)|better\s+off\s+(dead|without\s+me)|hurt(ing)?\s+my\s?self|cut(ting)?\s+my\s?self|self[\s-]?harm|no\s+reason\s+to\s+live|overdos\w+|(he|she|they)('s|\s+is|\s+are)?\s+(hitting|beating|hurting)\s+me)\b/i

  def self.crisis?(text)
    text.to_s.tr("’", "'").match?(CRISIS)
  end
end
