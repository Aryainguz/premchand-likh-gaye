import Foundation

/// How an answer to his question about a story went.
enum Verdict: String, Sendable {
  case right, partly, wrong, unsure

  var knows: Bool { self == .right || self == .partly }
}

/// Which stories he told, and when he asks about them again: after one day, then three,
/// then seven. The same rules as src/lib/munshi/memory.ts. Only the names of the stories
/// are kept, never a word of the conversation, and only on this Mac.
struct Memory: Codable, Equatable, Sendable {
  struct Told: Codable, Equatable, Sendable {
    let story: String
    /// How often it has been remembered.
    var right = 0
    /// The day on which he asks again, or nil once it is safely kept.
    var due: Int?
  }

  static let pauses = [1, 3, 7]
  private(set) var stories: [Told] = []

  /// Days are counted by this Mac's clock: "tomorrow" begins at midnight.
  static func day(of now: Date = .now, in calendar: Calendar = .current) -> Int {
    let start = calendar.startOfDay(for: now)
    let offset = calendar.timeZone.secondsFromGMT(for: start)
    return Int(((start.timeIntervalSince1970 + Double(offset)) / 86_400).rounded())
  }

  var remembered: Int { stories.count { $0.right > 0 } }

  mutating func tell(_ story: String, on today: Int) {
    guard !stories.contains(where: { $0.story == story }) else { return }
    stories.append(Told(story: story, due: today + Self.pauses[0]))
  }

  /// Remembered: a longer pause. Forgotten: he asks again tomorrow.
  mutating func answered(_ story: String, _ verdict: Verdict, on today: Int) {
    tell(story, on: today)
    guard let at = stories.firstIndex(where: { $0.story == story }) else { return }
    guard verdict.knows else { return postpone(story, on: today) }
    stories[at].right += 1
    let right = stories[at].right
    stories[at].due = right < Self.pauses.count ? today + Self.pauses[right] : nil
  }

  /// He asks once a day at most, so a question nobody answered waits until tomorrow.
  mutating func postpone(_ story: String, on today: Int) {
    guard let at = stories.firstIndex(where: { $0.story == story }) else { return }
    stories[at].due = today + Self.pauses[0]
  }

  /// The story that has waited longest.
  func due(on today: Int) -> String? {
    stories.filter { $0.due.map { $0 <= today } ?? false }
      .min { ($0.due ?? 0) < ($1.due ?? 0) }?.story
  }

  // MARK: - On this Mac

  private static let name = "stories"

  static func load(from shelf: UserDefaults) -> Memory {
    shelf.data(forKey: name).flatMap { try? JSONDecoder().decode(Memory.self, from: $0) }
      ?? Memory()
  }

  func save(to shelf: UserDefaults) {
    shelf.set(try? JSONEncoder().encode(self), forKey: Self.name)
  }
}
