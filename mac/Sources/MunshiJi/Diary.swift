import Foundation

/// What a friend keeps in mind about you: what you said was coming up, and where you
/// stopped reading. It lies on this Mac only, and one click in the menu forgets it all.
struct Diary: Codable, Equatable, Sendable {
  /// Something ahead of you, and how he asks about it afterwards.
  struct Note: Codable, Equatable, Sendable {
    let text, question, english: String
    /// He does not ask before this moment.
    var ready: Date
  }

  /// Where a story was left.
  struct Bookmark: Codable, Equatable, Sendable {
    let title: String
    var sentence: Int
    /// The day it was last read, or the day he last asked about it.
    var day: Int
  }

  private(set) var notes: [Note] = []
  /// The one read last stands at the end.
  private(set) var bookmarks: [Bookmark] = []
  private(set) var finished: [String] = []

  var isEmpty: Bool { notes.isEmpty && bookmarks.isEmpty && finished.isEmpty }

  // MARK: - What is ahead

  private static let evening = 18
  private static let soonest = 3 * 3600.0
  private static let furthest = 14

  /// He asks in the evening of the day it happens, and never right after he was told.
  static func ready(in days: Int, from now: Date = .now, calendar: Calendar = .current) -> Date {
    let ahead = min(max(days, 0), furthest)
    let day = calendar.date(byAdding: .day, value: ahead, to: calendar.startOfDay(for: now)) ?? now
    let evening = calendar.date(byAdding: .hour, value: Self.evening, to: day) ?? day
    return max(evening, now.addingTimeInterval(soonest))
  }

  mutating func write(_ note: Note) {
    notes.removeAll { $0.text == note.text }
    notes.append(note)
  }

  func due(at now: Date = .now) -> Note? {
    notes.filter { $0.ready <= now }.min { $0.ready < $1.ready }
  }

  mutating func postpone(_ note: Note, from now: Date = .now) {
    guard let at = notes.firstIndex(where: { $0.text == note.text }) else { return }
    notes[at].ready = now.addingTimeInterval(Self.soonest)
  }

  /// Answered, or waved away. A friend does not keep asking.
  mutating func crossOut(_ note: Note) { notes.removeAll { $0.text == note.text } }

  // MARK: - Where the reading stopped

  mutating func leave(_ title: String, at sentence: Int, on day: Int) {
    bookmarks.removeAll { $0.title == title }
    bookmarks.append(.init(title: title, sentence: sentence, day: day))
  }

  mutating func finish(_ title: String) {
    bookmarks.removeAll { $0.title == title }
    if !finished.contains(title) { finished.append(title) }
  }

  /// The story he offers to go on with, once a day, and not on the day it was read.
  func waiting(on today: Int) -> Bookmark? { bookmarks.last.flatMap { $0.day < today ? $0 : nil } }

  // MARK: - On this Mac

  private static let name = "diary"

  static func load(from shelf: UserDefaults) -> Diary {
    shelf.data(forKey: name).flatMap { try? JSONDecoder().decode(Diary.self, from: $0) } ?? Diary()
  }

  func save(to shelf: UserDefaults) {
    shelf.set(try? JSONEncoder().encode(self), forKey: Self.name)
  }
}

extension Diary.Note {
  /// From what 105B filled in, or nil if there is nothing to ask.
  init?(_ call: Sarvam.Call, now: Date = .now) {
    let question = call.text("question")
    guard call.name == "remember", !question.isEmpty else { return nil }
    self.init(
      text: call.text("note"), question: question, english: call.text("question_english"),
      ready: Diary.ready(in: Int(call.arguments["days"]?.number ?? 1), from: now))
  }

  /// "this evening", "tomorrow" or the day of the week.
  var when: String {
    let calendar = Calendar.current
    if calendar.isDateInToday(ready) { return "this evening" }
    if calendar.isDateInTomorrow(ready) { return "tomorrow" }
    return "on \(ready.formatted(.dateTime.weekday(.wide)))"
  }
}
