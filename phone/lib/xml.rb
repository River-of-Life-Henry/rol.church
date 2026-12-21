# frozen_string_literal: true

require "cgi"
require_relative "words"

# Plivo XML: greeting → voicemail → thanks. There is no transfer element here on purpose: calls never ring a person.
module Xml
  module_function

  def speak(text)
    %(<Speak voice="#{Words::VOICE}">#{text.gsub('&', '&amp;')}</Speak>)
  end

  def wrap(inner)
    %(<?xml version="1.0" encoding="UTF-8"?>\n<Response>#{inner}</Response>)
  end

  def record(base)
    %(<Record action="#{CGI.escapeHTML("#{base}/saved")}" method="POST" redirect="true" maxLength="300" timeout="8" finishOnKey="#" playBeep="true" fileFormat="mp3" ) +
      %(transcriptionType="auto" transcriptionUrl="#{CGI.escapeHTML("#{base}/transcript")}" transcriptionMethod="POST"/>)
  end

  def greeting(base)
    first, *rest = Words::GREETING
    wrap(%(<GetDigits action="#{CGI.escapeHTML("#{base}/skip")}" method="POST" numDigits="1" timeout="1" validDigits="1" playBeep="false">) +
         ([first, Words::SKIP_HINT] + rest).map { |t| speak(t) }.join + "</GetDigits>" + record(base) + speak(Words::NOTHING_RECORDED))
  end

  def voicemail(base)
    wrap(record(base) + speak(Words::NOTHING_RECORDED))
  end

  def thanks
    wrap(speak(Words::THANKS) + "<Hangup/>")
  end

  def empty
    wrap("")
  end
end
