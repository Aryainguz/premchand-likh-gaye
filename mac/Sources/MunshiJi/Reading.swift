import Foundation
import Observation

/// One sitting with a book: he reads, you follow, and you can stop him at any word.
@MainActor
@Observable
final class Reading {
  enum State: Equatable {
    /// He says why he opened this page.
    case opening
    case reading, paused, listening, thinking, explaining
    /// The part that fits their day is over. Shall he go back to the start?
    case offering
    case finished
  }

  let book: Book
  private(set) var state: State
  /// The sentences in his mouth right now.
  private(set) var now: ClosedRange<Int>
  /// What was asked, and what he said to it.
  private(set) var aside: (question: String, answer: String)?
  /// Why this page, in Hindi and English. Shown until he begins to read.
  private(set) var opening: Persona.Answer?
  /// What he will ask about another day.
  private(set) var promise: Diary.Note?
  private(set) var trouble: String?
  private(set) var level = 0.0
  private(set) var mouth = 0.0
  /// The language he explains in: always the one he was last asked in.
  var tongue: Tongue { didSet { shelf.set(tongue.rawValue, forKey: "tongue") } }

  /// Called for every breath, so that a bookmark is never far behind.
  var onProgress: ((Int) -> Void)?
  var onFinish: (() -> Void)?
  var onClose: (() -> Void)?
  /// Somebody in danger needs a number to call, not a story.
  var onDanger: (() -> Void)?

  /// Where the part that fits their day ends.
  private var offerAfter: Int?
  private let sarvam: Sarvam
  private let shelf: UserDefaults
  private let ear = Ear()
  private let voice = Mouth()
  private var task: Task<Void, Never>?

  init(
    _ book: Book, from first: Int = 0, offerAfter: Int? = nil, sarvam: Sarvam,
    shelf: UserDefaults = .standard, state: State = .paused
  ) {
    self.book = book
    self.state = state
    self.sarvam = sarvam
    self.shelf = shelf
    self.offerAfter = offerAfter
    now = book.breath(at: first) ?? 0...0
    tongue = shelf.string(forKey: "tongue").flatMap(Tongue.init) ?? .english
  }

  /// How much of the story lies behind him, from 0 to 1.
  var progress: Double { Double(now.upperBound + 1) / Double(book.sentences.count) }
  var page: Int { book.sentences[now.lowerBound].page }

  // MARK: - What the reader can do

  func read(from start: Int? = nil) {
    begin { [self] in try await readOn(from: start ?? now.lowerBound) }
  }

  /// First why he opened this page, then the page. It is fetched while he speaks.
  func open(with opening: Persona.Answer, sound: Data, promise: Diary.Note? = nil) {
    self.promise = promise
    begin { [self] in
      state = .opening
      self.opening = opening
      let first = record(now)
      defer { if Task.isCancelled { first.cancel() } }
      try await say(sound)
      try await Task.sleep(for: .milliseconds(400))
      try await readOn(from: now.lowerBound)
    }
  }

  func startOver() {
    offerAfter = nil
    read(from: 0)
  }

  func pause() {
    stop()
    state = .paused
  }

  /// The space bar, and a click on him: stop and listen, or go on.
  func interrupt() {
    switch state {
    case .listening: ear.stop()
    case .thinking: break
    default: listen()
    }
  }

  func listen() {
    begin { [self] in
      state = .listening
      let ring = Task {
        while !Task.isCancelled {
          level = ear.level
          try? await Task.sleep(for: .milliseconds(80))
        }
      }
      defer { ring.cancel() }
      guard case .heard(let recording) = try await ear.listen() else {
        trouble = "I could not hear anything."
        state = .paused
        return
      }
      defer { try? FileManager.default.removeItem(at: recording) }
      state = .thinking
      let words = try await sarvam.transcribe(recording)
      guard !words.isEmpty else {
        trouble = "I could not make out the words."
        state = .paused
        return
      }
      try await take(words)
    }
  }

  func ask(_ text: String) {
    let words = text.trimmingCharacters(in: .whitespacesAndNewlines)
    guard !words.isEmpty else { return }
    begin { [self] in try await take(String(words.prefix(400))) }
  }

  func explainPage() {
    begin { [self] in
      state = .thinking
      try await explain("Explain this page", as: "What does this page say?")
    }
  }

  func close() {
    stop()
    onClose?()
  }

  // MARK: - What he does

  private func readOn(from start: Int) async throws {
    aside = nil
    opening = nil
    promise = nil
    var next = book.breath(at: start)
    var sound = next.map(record)
    while let breath = next, let recording = sound {
      let after = book.breath(at: breath.upperBound + 1)
      // While he says one breath, the next is on its way. So there is no gap between them.
      let coming = after.map(record)
      defer { if Task.isCancelled { coming?.cancel() } }
      now = breath
      onProgress?(breath.lowerBound)
      let words = try await recording.value
      try Task.checkCancellation()
      state = .reading
      try await say(words)
      if let end = offerAfter, breath.upperBound >= end {
        offerAfter = nil
        state = .offering
        return
      }
      (next, sound) = (after, coming)
    }
    state = .finished
    onFinish?()
  }

  private func record(_ breath: ClosedRange<Int>) -> Task<Data, Error> {
    let (words, sarvam) = (book.text(breath), sarvam)
    return Task.detached { try await Recordings.of(words, by: sarvam) }
  }

  /// He decides for himself whether that was a question, or only "go on".
  private func take(_ words: String) async throws {
    state = .thinking
    async let odds = sarvam.decide(words, Persona.questions)
    async let picked = sarvam.choose(from: Persona.reader, for: words)
    if Persona.hint(from: try await odds) == nil {
      stop()
      onDanger?()
      return
    }
    switch try await picked.first?.name {
    case "read_on": try await readOn(from: now.lowerBound)
    case "start_over": try await readOn(from: 0)
    case "close_book": close()
    default:
      tongue = Tongue.of(words, usual: tongue)
      try await explain(words, as: words)
    }
  }

  /// The answer, from the pages so far and nothing after them.
  private func explain(_ question: String, as shown: String) async throws {
    aside = (shown, "")
    let (system, letter) = Self.letter(question, in: book, at: now, tongue: tongue)
    let answer = try await sarvam.reply(to: [system, letter], exact: true)
      .trimmingCharacters(in: .whitespacesAndNewlines)
    guard !answer.isEmpty else { throw Sarvam.Trouble.busy }
    let sound = try await sarvam.speak(answer, in: tongue)
    try Task.checkCancellation()
    aside = (shown, answer)
    state = .explaining
    try await say(sound)
    // Back to the line where he was stopped.
    try await Task.sleep(for: .milliseconds(600))
    try await readOn(from: now.lowerBound)
  }

  /// Enough of a story to answer from. The longest ones are cut at the front.
  private static let remembered = 9000

  static func letter(_ question: String, in book: Book, at now: ClosedRange<Int>, tongue: Tongue)
    -> (Sarvam.Line, Sarvam.Line)
  {
    let system = Persona.explaining.replacingOccurrences(of: "{language}", with: tongue.name)
    let read = String(book.text(0...now.upperBound).suffix(remembered))
    let near = max(0, now.lowerBound - 3)...now.upperBound
    return (
      .init(role: "system", content: system),
      .init(
        role: "user",
        content:
          "STORY: \(book.title)\nPAGES READ: \(read)\nTHIS PAGE: \(book.text(near))\nQUESTION: \(question)"
      )
    )
  }

  private func say(_ sound: Data) async throws {
    let lips = Task {
      while !Task.isCancelled {
        mouth = voice.open
        try? await Task.sleep(for: .milliseconds(60))
      }
    }
    defer {
      lips.cancel()
      mouth = 0
    }
    try await voice.say(sound)
  }

  private func stop() {
    task?.cancel()
    opening = nil
    voice.hush()
    level = 0
  }

  private func begin(_ work: @escaping @MainActor () async throws -> Void) {
    stop()
    trouble = nil
    task = Task {
      do { try await work() } catch {
        if Task.isCancelled { return }
        trouble = Conversation.explain(error)
        state = .paused
      }
    }
  }
}

/// A page he has read once costs nothing the second time: the sound stays on this Mac.
enum Recordings {
  private static let folder = URL.cachesDirectory.appending(path: "MunshiJi/pages")

  static func of(_ words: String, by sarvam: Sarvam) async throws -> Data {
    let file = folder.appending(path: name(of: words))
    if let kept = try? Data(contentsOf: file) { return kept }
    let sound = try await sarvam.speak(words)
    try? FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
    try? sound.write(to: file)
    return sound
  }

  /// The same words always get the same name, also after a restart.
  static func name(of words: String) -> String {
    let hash = words.utf8.reduce(UInt64(0xcbf2_9ce4_8422_2325)) {
      ($0 ^ UInt64($1)) &* 0x100_0000_01b3
    }
    return String(hash, radix: 36) + ".mp3"
  }
}
