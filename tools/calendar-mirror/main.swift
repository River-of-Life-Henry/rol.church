// =============================================================================
// Calendar Mirror: Planning Center iCal feed → shared Google calendar
// =============================================================================
//
// Makes the church's shared Google calendar ("River of Life-Henry Master",
// on ~25 phones) an EXACT copy of Planning Center's "River of Life" iCal
// feed. Planning Center is never edited; only the Google calendar is.
//
// It edits the calendar through this Mac's Calendar app (EventKit), which is
// already signed in to the Google account, exactly like editing it by hand
// in Calendar. No Google API, no Cloud project, no keys. Calendar syncs the
// changes to Google, and Google to everyone's phones.
//
// Exact copy, no rules of our own. From the 1st of the previous month on
// (the feed lists past events back to then; the "window"):
//   - every feed event is in the calendar with the same title, start, end
//     (or all-day dates), location, notes and URL
//   - every other event is removed: single events deleted; repeating series
//     ended (this and future occurrences removed, older history stays)
//   - a changed feed event = the old copy removed + the new one added
// Before the window nothing is touched.
//
// Matching needs no hidden IDs: an event "is" its content. Both sides are
// counted as a multiset of (title, start, end, all-day, location, notes,
// URL), so a rerun with nothing changed does nothing.
//
// Safety:
//   - Dry run unless --live.
//   - Stops if the feed can't be read or has no events.
//   - Stops if a run would remove more than 40 events, unless --bulk
//     (first hand-over only). This also catches any matching drift.
//   - Events with guests are never removed unless --allow-guest-events
//     (removing them can email the guests a cancellation).
//   - Every removal is logged with its full details first.
//
// Usage (see README.md):
//   calendar-mirror [--live] [--bulk] [--allow-guest-events]
// Config: ~/.config/rol-calendar-mirror/feed-url (the feed URL, kept out of
//         the public repo); CALENDAR_TITLE below.
// =============================================================================

import EventKit
import Foundation

let CALENDAR_TITLE = "River of Life-Henry Master"
let MAX_REMOVALS = 40
let chicago = TimeZone(identifier: "America/Chicago")!

let args = Set(CommandLine.arguments.dropFirst())
let live = args.contains("--live")
let bulk = args.contains("--bulk")
let allowGuests = args.contains("--allow-guest-events")

func log(_ s: String) {
    let f = ISO8601DateFormatter()
    print("[\(f.string(from: Date()))] \(s)")
    fflush(stdout)
}

func fail(_ s: String) -> Never {
    log("ERROR: \(s)")
    exit(1)
}

// MARK: - iCal feed

struct FeedEvent {
    var title = "", notes = "", location = "", url = ""
    var start = Date(), end = Date(), allDay = false
}

func unescape(_ v: String) -> String {
    var out = "", esc = false
    for c in v {
        if esc {
            out.append(c == "n" || c == "N" ? "\n" : c)
            esc = false
        } else if c == "\\" { esc = true } else { out.append(c) }
    }
    return out
}

func parseDate(_ value: String, allDay: Bool, tzid: String?) -> Date? {
    var cal = Calendar(identifier: .gregorian)
    let digits = value.filter(\.isNumber)
    guard digits.count >= 8 else { return nil }
    let i = { (a: Int, n: Int) -> Int in Int(digits.dropFirst(a).prefix(n))! }
    var dc = DateComponents(year: i(0, 4), month: i(4, 2), day: i(6, 2))
    if !allDay, digits.count >= 14 { dc.hour = i(8, 2); dc.minute = i(10, 2); dc.second = i(12, 2) }
    cal.timeZone = value.hasSuffix("Z") ? TimeZone(identifier: "UTC")! : (tzid.flatMap(TimeZone.init(identifier:)) ?? chicago)
    if allDay { cal.timeZone = chicago }
    return cal.date(from: dc)
}

func parseICS(_ text: String) -> [FeedEvent] {
    let unfolded = text.replacingOccurrences(of: "\r\n", with: "\n")
        .replacingOccurrences(of: "\n ", with: "").replacingOccurrences(of: "\n\t", with: "")
    var events: [FeedEvent] = []
    var cur: FeedEvent?
    var hasStart = false
    for line in unfolded.split(separator: "\n", omittingEmptySubsequences: false).map(String.init) {
        if line == "BEGIN:VEVENT" { cur = FeedEvent(); hasStart = false; continue }
        if line == "END:VEVENT" { if let c = cur, hasStart { events.append(c) }; cur = nil; continue }
        guard cur != nil, let colon = line.firstIndex(of: ":") else { continue }
        let head = String(line[..<colon]), value = String(line[line.index(after: colon)...])
        let parts = head.split(separator: ";").map(String.init)
        let name = parts[0]
        var params: [String: String] = [:]
        for p in parts.dropFirst() { let kv = p.split(separator: "=", maxSplits: 1).map(String.init); if kv.count == 2 { params[kv[0]] = kv[1] } }
        let isDate = params["VALUE"] == "DATE" || value.count == 8
        switch name {
        case "SUMMARY": cur!.title = unescape(value)
        case "DESCRIPTION": cur!.notes = unescape(value)
        case "LOCATION": cur!.location = unescape(value)
        case "URL": cur!.url = value
        case "DTSTART":
            if let d = parseDate(value, allDay: isDate, tzid: params["TZID"]) { cur!.start = d; cur!.allDay = isDate; hasStart = true; if cur!.end < d { cur!.end = d } }
        case "DTEND":
            if let d = parseDate(value, allDay: isDate, tzid: params["TZID"]) { cur!.end = d }
        default: break
        }
    }
    // All-day with no DTEND = one day
    return events.map { var e = $0; if e.allDay && e.end <= e.start { e.end = e.start.addingTimeInterval(86400) }; return e }
}

// MARK: - Matching key (content = identity)

func dayString(_ d: Date) -> String {
    let f = DateFormatter(); f.timeZone = chicago; f.dateFormat = "yyyy-MM-dd"
    return f.string(from: d)
}

func norm(_ s: String?) -> String { (s ?? "").replacingOccurrences(of: "\r\n", with: "\n") }

func key(title: String?, start: Date, endExclusive: Date, allDay: Bool, location: String?, notes: String?, url: String?) -> String {
    let when = allDay ? "D\(dayString(start))..\(dayString(endExclusive))"
                      : "T\(Int(start.timeIntervalSince1970))..\(Int(endExclusive.timeIntervalSince1970))"
    return [norm(title), when, norm(location), norm(notes), norm(url)].joined(separator: "\u{1F}")
}

func feedKey(_ e: FeedEvent) -> String {
    key(title: e.title, start: e.start, endExclusive: e.end, allDay: e.allDay, location: e.location, notes: e.notes, url: e.url)
}

func eventKey(_ e: EKEvent) -> String {
    // EventKit all-day end is the last day (inclusive); iCal's is the next day.
    var endEx: Date = e.endDate
    if e.isAllDay {
        var cal = Calendar(identifier: .gregorian); cal.timeZone = chicago
        endEx = cal.date(byAdding: .day, value: 1, to: cal.startOfDay(for: e.endDate))!
    }
    return key(title: e.title, start: e.startDate, endExclusive: endEx, allDay: e.isAllDay,
               location: e.location, notes: e.notes, url: e.url?.absoluteString)
}

func describe(_ e: EKEvent) -> String {
    let f = DateFormatter(); f.timeZone = chicago; f.dateFormat = "yyyy-MM-dd HH:mm"
    return "\(f.string(from: e.startDate)) \(e.isAllDay ? "(all day) " : "")\(e.title ?? "")" +
        " | loc=\(e.location ?? "") | notes=\((e.notes ?? "").debugDescription)" +
        " | repeats=\(e.hasRecurrenceRules) | guests=\(e.attendees?.count ?? 0)"
}

// MARK: - Main

let configURL = FileManager.default.homeDirectoryForCurrentUser.appendingPathComponent(".config/rol-calendar-mirror/feed-url")
guard let feedString = try? String(contentsOf: configURL, encoding: .utf8).trimmingCharacters(in: .whitespacesAndNewlines),
      !feedString.isEmpty else { fail("missing \(configURL.path)") }
let feedURL = URL(string: feedString.replacingOccurrences(of: "webcal://", with: "https://"))!

var feedText: String?
let sem = DispatchSemaphore(value: 0)
var req = URLRequest(url: feedURL, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 60)
req.setValue("rol calendar-mirror", forHTTPHeaderField: "User-Agent")
URLSession.shared.dataTask(with: req) { data, resp, _ in
    if let data, (resp as? HTTPURLResponse)?.statusCode == 200 { feedText = String(data: data, encoding: .utf8) }
    sem.signal()
}.resume()
sem.wait()
guard let feedText else { fail("could not read the iCal feed") }
let feed = parseICS(feedText)
guard !feed.isEmpty else { fail("iCal feed has no events; refusing to mirror an empty calendar") }

let store = EKEventStore()
var granted = false
let s2 = DispatchSemaphore(value: 0)
store.requestFullAccessToEvents { ok, _ in granted = ok; s2.signal() }
s2.wait()
guard granted else { fail("no calendar access (System Settings → Privacy & Security → Calendars)") }

let cals = store.calendars(for: .event).filter { $0.title == CALENDAR_TITLE }
guard cals.count == 1, let target = cals.first else { fail("expected exactly one calendar named \(CALENDAR_TITLE), found \(cals.count)") }
guard target.allowsContentModifications else { fail("\(CALENDAR_TITLE) is read-only on this Mac") }

var cal = Calendar(identifier: .gregorian); cal.timeZone = chicago
let today = cal.startOfDay(for: Date())
let comps = cal.dateComponents([.year, .month], from: today)
let windowStart = cal.date(byAdding: .month, value: -1, to: cal.date(from: comps)!)!
let windowEnd = cal.date(byAdding: .day, value: 4 * 365 - 2, to: windowStart)!

func currentEvents() -> [EKEvent] {
    store.events(matching: store.predicateForEvents(withStart: windowStart, end: windowEnd, calendars: [target]))
}

// Feed multiset
var wanted: [String: [FeedEvent]] = [:]
for e in feed { wanted[feedKey(e), default: []].append(e) }

var keep = 0
var removeSingle: [EKEvent] = []
var endSeries: [String: EKEvent] = [:] // series id → its first occurrence in the window
var guestSkipped: [EKEvent] = []
var leftBeforeWindow = 0

for e in currentEvents().sorted(by: { $0.startDate < $1.startDate }) {
    let k = eventKey(e)
    if var list = wanted[k], !list.isEmpty {
        list.removeLast(); wanted[k] = list; keep += 1; continue
    }
    if (e.attendees?.count ?? 0) > 0 && !allowGuests { guestSkipped.append(e); continue }
    if e.hasRecurrenceRules {
        let sid = e.calendarItemIdentifier
        if endSeries[sid] == nil { endSeries[sid] = e }
    } else if e.startDate >= windowStart {
        removeSingle.append(e)
    } else {
        leftBeforeWindow += 1
    }
}
let toAdd = wanted.values.flatMap { $0 }

log("Calendar mirror (\(live ? "LIVE" : "dry run")) — feed \(feed.count) events; window from \(dayString(windowStart))")
log("  keep: \(keep)  add: \(toAdd.count)  remove: \(removeSingle.count)  end series: \(endSeries.count)  " +
    "guest events left alone: \(guestSkipped.count)  older history untouched: \(leftBeforeWindow)")
for e in removeSingle { log("  REMOVE \(describe(e))") }
for e in endSeries.values.sorted(by: { $0.startDate < $1.startDate }) { log("  END SERIES from \(describe(e))") }
for e in guestSkipped { log("  LEFT (has guests) \(describe(e))") }
for e in toAdd.sorted(by: { $0.start < $1.start }) { log("  ADD \(dayString(e.start)) \(e.title)") }

let removals = removeSingle.count + endSeries.count
if removals > MAX_REMOVALS && !bulk { fail("would remove \(removals) events (limit \(MAX_REMOVALS)); run once with --bulk for the first hand-over") }
guard live else { exit(0) }

var errors = 0
for e in removeSingle {
    do { try store.remove(e, span: .thisEvent, commit: false) } catch { errors += 1; log("ERROR remove \(e.title ?? ""): \(error)") }
}
for e in endSeries.values {
    do { try store.remove(e, span: .futureEvents, commit: false) } catch { errors += 1; log("ERROR end series \(e.title ?? ""): \(error)") }
}
for f in toAdd {
    let e = EKEvent(eventStore: store)
    e.calendar = target
    e.title = f.title
    e.isAllDay = f.allDay
    e.timeZone = f.allDay ? nil : chicago
    e.startDate = f.start
    e.endDate = f.allDay ? f.end.addingTimeInterval(-1) : f.end
    e.location = f.location.isEmpty ? nil : f.location
    e.notes = f.notes.isEmpty ? nil : f.notes
    e.url = f.url.isEmpty ? nil : URL(string: f.url)
    do { try store.save(e, span: .thisEvent, commit: false) } catch { errors += 1; log("ERROR add \(f.title): \(error)") }
}
do { try store.commit() } catch { fail("commit failed: \(error)") }
log("  applied with \(errors) error(s)")
exit(errors == 0 ? 0 : 1)
