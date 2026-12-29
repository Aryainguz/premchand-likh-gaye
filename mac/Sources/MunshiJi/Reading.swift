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
      let heard = try await sarvam.transcribe(recording)
      guard !heard.words.isEmpty else {
        trouble = "I could not make out the words."
        state = .paused
        return
      }
      try await take(heard.words, in: heard.tongue)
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
  /// Marathi and Hindi look alike in writing, but not to Saaras: how it sounded comes first.
  private func take(_ words: String, in spoken: Tongue? = nil) async throws {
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
      tongue = spoken ?? Tongue.of(words, usual: tongue)
      try await explain(words, as: words)
    }
  }

  /// The answer, from the pages so far and nothing after them.
  private func explain(_ question: String, as shown: String) async throws {
    aside = (shown, "")
    let answer = try await Self.explanation(of: question, in: book, at: now, tongue: tongue, by: sarvam)
    let sound = try await sarvam.speak(answer, in: tongue)
    try Task.checkCancellation()
    aside = (shown, answer)
    state = .explaining
    try await say(sound)
    // Back to the line where he was stopped.
    try await Task.sleep(for: .milliseconds(600))
    try await readOn(from: now.lowerBound)
  }

  /// 105B sometimes mixes up who did what. So it writes a few drafts at once, and Prism, which
  /// has the same pages in front of it, picks the one that is truest to them.
  static func explanation(
    of question: String, in book: Book, at now: ClosedRange<Int>, tongue: Tongue, by sarvam: Sarvam
  ) async throws -> String {
    let read = pages(of: book, to: now)
    let odds = try? await sarvam.decide("TEXT: \(read)\n\nQUESTION: \(question)", Persona.asked)
    let asked = Persona.asked(from: odds ?? [:])
    if asked == .word {
      return meaning(in: try await sarvam.reply(to: lookUp(question, in: book, at: now, tongue: tongue), exact: true))
    }
    let (system, letter) = letter(question, in: book, at: now, tongue: tongue, asked: asked)
    let drafts: [(String, Double)] = await withTaskGroup(of: (String, Double)?.self) { group in
      for _ in 0..<3 {
        group.addTask {
          guard
            let draft = try? await sarvam.reply(to: [system, letter], exact: true)
              .trimmingCharacters(in: .whitespacesAndNewlines), !draft.isEmpty
          else { return nil }
          let odds = try? await sarvam.decide(
            "TEXT: \(read)\n\nQUESTION: \(question)\nEXPLANATION: \(draft)", Persona.truth)
          return (draft, Persona.trust(odds ?? [:]))
        }
      }
      var written: [(String, Double)] = []
      for await draft in group { if let draft { written.append(draft) } }
      return written
    }
    try Task.checkCancellation()
    guard let best = drafts.max(by: { $0.1 < $1.1 }) else { throw Sarvam.Trouble.busy }
    return best.0
  }

  /// Enough of a story to answer from. The longest ones are cut at the front.
  private static func pages(of book: Book, to now: ClosedRange<Int>) -> String {
    String(book.text(0...now.upperBound).suffix(9000))
  }

  static func letter(
    _ question: String, in book: Book, at now: ClosedRange<Int>, tongue: Tongue,
    asked: Persona.Asked = .why
  ) -> (Sarvam.Line, Sarvam.Line) {
    let near = max(0, now.lowerBound - 3)...now.upperBound
    let content = """
      STORY: \(book.title)
      PAGES READ: \(pages(of: book, to: now))
      THIS PAGE: \(book.text(near))
      PEOPLE: \(book.people(to: now.upperBound).joined(separator: "; "))
      QUESTION: \(question)
      \(Persona.carefully(asked))
      Write in \(tongue.name), whatever language the question is in.
      """
    return (
      .init(
        role: "system",
        content: Persona.explaining.replacingOccurrences(of: "{language}", with: tongue.name)),
      .init(role: "user", content: content)
    )
  }

  /// Asks for the meaning of a word like in a dictionary, with the page but without the story.
  /// Somebody who asks can see the whole page, also what he has not read yet.
  static func lookUp(
    _ question: String, in book: Book, at now: ClosedRange<Int>, tongue: Tongue
  ) -> [Sarvam.Line] {
    let page = book.text(max(0, now.lowerBound - 14)...now.upperBound + 8)
    let known = Persona.known(on: page, of: Shelf.story(of: book))
    // Under KNOWN alone he overlooked it: हार, the far fields, became a necklace.
    let meant = Persona.named(in: question, among: known).map {
      "\nThe word is \($0.replacingOccurrences(of: " = ", with: " and on this page it means: ")). Tell the reader only this meaning."
    }.joined()
    return [
      .init(
        role: "system",
        content: Persona.dictionary.replacingOccurrences(of: "{language}", with: tongue.name)),
      .init(role: "user", content: "PAGE: \(page)\nKNOWN: \(known.joined(separator: "; "))\nQUESTION: \(question)\(meant)"),
    ]
  }

  /// Only what is for the reader: the line after "ANSWER:", without what may follow it.
  static func meaning(in reply: String) -> String {
    let answer = reply.range(of: "ANSWER:").map { reply[$0.upperBound...] } ?? reply[...]
    return answer.split(whereSeparator: \.isNewline)
      .map { $0.trimmingCharacters(in: .whitespaces) }.first { !$0.isEmpty } ?? ""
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
    // Named after what is said, so a line he used to say wrongly is recorded again.
    let file = folder.appending(path: name(of: Sarvam.priced(words)))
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
