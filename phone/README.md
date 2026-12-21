# Church phone → Planning Center

Every call and text to **(309) 364-3165** becomes a note on that person in Planning Center and a card in the workflow
**Church Phone: Calls & Texts** (815995). Calls are never transferred.

> **Status (2026-12-21): built and tested, NOT live.** Only the test copy (`dev`) is deployed and the church number does not point
> at it. The number still runs the Plivo flow "ROL Main". Going live waits for Pastor's approval of the wording.

| Happens | Caller or texter gets | Planning Center gets |
|---|---|---|
| Call | Greeting (service times, 911/988), then voicemail; press 1 skips to the tone | Note with caller ID, length, written voicemail and link; card |
| Hang-up | | Note "Phone call, no message left"; card |
| Text | One friendly answer per number per day | Note with the text and pictures; card |
| Text that sounds like danger | 988/911 answer, always | Note and card start with **URGENT** |
| Robots (toll-free, short codes), STOP/HELP | No answer | Note; card |

- **People:** found by exact phone number (adults first when a family shares it), or added. New callers get their caller ID name;
  texts don't carry a name, so the answer asks for it and they are "New Contact (309) 555-1234" until someone fixes it or they call.
- **One open card per person.** New messages are added to it.
- **All wording:** `lib/words.rb`. Plain characters only.
- **Code:** `handler.rb` (Plivo in, queue out), `lib/recorder.rb` (person, note, card, answer). Tests: `ruby test/phone_test.rb`.
- **Safety:** retries never repeat a step; failures wait in the queue `rol-phone-failed-<stage>`; message words are never logged;
  the address contains a secret key; `dev` never sends texts, gives cards to David and marks them TEST.
- **Keys:** AWS Parameter Store `/rol/phone/<stage>/` (encrypted). Never in this repo.

## Go live (after approval)
1. Copy the five `/rol/phone/dev/*` parameters to `/rol/phone/prod/*` with a **new** `path_key`; `npx serverless@3 deploy --stage prod`.
2. Plivo: new application (answer, message and hangup URLs, all POST; a static fallback answer), turn on CNAM lookup, call it from a test number.
3. Point the number at the new application.
**Undo:** point the number back at application `14425329380461184` (the old flow, left untouched).
A full copy of the old setup is on David's Mac: `~/.config/rol/plivo-backup-2026-12-21/`.
