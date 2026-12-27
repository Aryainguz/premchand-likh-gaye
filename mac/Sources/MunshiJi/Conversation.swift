import Foundation
import Observation

/// What is in his speech bubble, and everything that can change it.
@MainActor
@Observable
final class Conversation {
  enum Page: Equatable {
    case quote(Quote)
    /// He has come back to ask about a story he told.
    case asking(Story)
    case needsKey
    case listening
    case thinking
    case answer(Persona.Answer, to: String, hint: Persona.Hint)
    case helpline
    case trouble(String)
  }

  /// nil when he has nothing to say.
  private(set) var page: Page?
  private(set) var checkingKey = false
  private(set) var keyProblem: String?
  private(set) var level = 0.0
  private(set) var mouth = 0.0

  /// Enough for him to follow, and never so much that it gets expensive.
  private static let remembered = 8

  private let ear = Ear()
  private let voice = Mouth()
  private var said: [Sarvam.Line] = []
  /// The stories he has brought up already, so that "tell me one" is always a new one.
  private var heard: Set<String>
  /// What he told on earlier days, and when he asks about it.
  private(set) var memory: Memory { didSet { memory.save(to: shelf) } }
  /// The story he asked about. The next message is taken as the answer.
  private var question: Story?
  private var deck = Deck()
  private var task: Task<Void, Never>?
  private var leaving: Task<Void, Never>?

  private let key: () -> String?
  private let shelf: UserDefaults

  init(key: @escaping () -> String? = { Keychain.key }, shelf: UserDefaults = .standard) {
    self.key = key
    self.shelf = shelf
    let memory = Memory.load(from: shelf)
    self.memory = memory
    heard = Set(memory.stories.map(\.story))
  }

  // MARK: - What the visitor can do

  /// A click on him: talk, or say that you are done talking.
  func poke() {
    switch page {
    case .listening: ear.stop()
    case .thinking: break
    case .needsKey: close()
    default: listen()
    }
  }

  /// Asks about a story from an earlier day, if there is one. Says whether he did.
  func askIfDue(on today: Int = Memory.day()) -> Bool {
    guard let story = memory.due(on: today).flatMap(Library.story) else { return false }
    memory.postpone(story.id, on: today)
    ask(about: story)
    return true
  }

  /// Tomorrow, without the wait: he asks about the story he told last.
  func askNow() {
    if let story = memory.stories.last.flatMap({ Library.story($0.story) }) { ask(about: story) }
  }

  private func ask(about story: Story) {
    question = story
    turn(to: .asking(story), for: .seconds(60))
  }

  func quote() {
    question = nil
    turn(to: .quote(deck.draw()), for: .seconds(14))
  }

  func askForKey() {
    keyProblem = nil
    turn(to: .needsKey)
  }

  func close() {
    turn(to: nil)
  }

  func listen() {
    guard let sarvam else { return askForKey() }
    turn(to: .listening)
    begin { [self] in
      let ring = Task {
        while !Task.isCancelled {
          level = ear.level
          try? await Task.sleep(for: .milliseconds(80))
        }
      }
      defer { ring.cancel() }
      guard case .heard(let recording) = try await ear.listen() else {
        return turn(to: .trouble("I could not hear anything. Click me and try again."))
      }
      defer { try? FileManager.default.removeItem(at: recording) }
      page = .thinking
      let words = try await sarvam.transcribe(recording)
      guard !words.isEmpty else {
        return turn(to: .trouble("I could not make out the words. Come a little closer?"))
      }
      try await answer(words, with: sarvam)
    }
  }

  func send(_ text: String) {
    let words = text.trimmingCharacters(in: .whitespacesAndNewlines)
    guard !words.isEmpty else { return }
    guard let sarvam else { return askForKey() }
    turn(to: .thinking)
    begin { [self] in try await answer(String(words.prefix(600)), with: sarvam) }
  }

  /// Keeps the key only if Sarvam accepts it.
  func use(key: String) {
    let key = key.trimmingCharacters(in: .whitespacesAndNewlines)
    guard !key.isEmpty, !checkingKey else { return }
    checkingKey = true
    keyProblem = nil
    task = Task {
      defer { checkingKey = false }
      do {
        try await Sarvam(key: key).check()
        guard Keychain.save(key) else {
          keyProblem = "Your Mac’s Keychain did not take the key."
          return
        }
        listen()
      } catch {
        keyProblem = Self.explain(error)
      }
    }
  }

  func forgetKey() {
    Keychain.forget()
    said = []
    askForKey()
  }

  // MARK: - How he answers

  private var sarvam: Sarvam? { key().map(Sarvam.init) }

  private func answer(_ words: String, with sarvam: Sarvam) async throws {
    let message = try await inHindi(words, sarvam)
    guard let hint = try await read(message, sarvam) else {
      said = []
      question = nil
      return turn(to: .helpline)
    }
    let answer = try await write(to: message, with: hint, sarvam)
    let sound = try await sarvam.speak(answer.hindi)
    if let story = hint.story { note(story, hint) }
    // Whoever has forgotten may try again. Anything else closes the question.
    question = hint.verdict?.knows == false ? hint.story : nil
    page = .answer(answer, to: words, hint: hint)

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
    leave(after: .seconds(20))
  }

  /// What he should do with a message. After a question of his, Prism also judges the answer.
  private func read(_ message: String, _ sarvam: Sarvam) async throws -> Persona.Hint? {
    guard let story = question else {
      return Persona.hint(from: try await sarvam.decide(message, Persona.questions), heard: heard)
    }
    async let meant = sarvam.decide(message, Persona.questions)
    async let judged = sarvam.decide(
      Persona.recallState(story, message), Persona.recallQuestions)
    let (odds, recalled) = try await (meant, judged["recalled"] ?? [:])
    guard let verdict = Persona.verdict(from: recalled, odds: odds) else {
      var hint = Persona.hint(from: odds, heard: heard)
      // The question was about this one, and he might give the ending away.
      if hint?.story == story {
        hint?.story = nil
        hint?.line = nil
      }
      return hint
    }
    return Persona.Hint(task: .recall, story: story, verdict: verdict)
  }

  private func note(_ story: Story, _ hint: Persona.Hint) {
    heard.insert(story.id)
    if let verdict = hint.verdict {
      memory.answered(story.id, verdict, on: Memory.day())
    } else if hint.task == .story || hint.task == .courage {
      memory.tell(story.id, on: Memory.day())
    }
  }

  /// Asked something in Kannada he would answer in Kannada, which his Hindi voice cannot
  /// read. So 105B puts the message into Hindi first, or he goes by the visitor's own words.
  private func inHindi(_ words: String, _ sarvam: Sarvam) async throws -> String {
    guard Persona.needsHindi(words) else { return words }
    let ask = Sarvam.Line(role: "system", content: Persona.toHindi)
    do {
      let hindi = try await sarvam.reply(to: [ask, .init(role: "user", content: words)])
        .trimmingCharacters(in: .whitespacesAndNewlines)
      return hindi.isEmpty || Persona.needsHindi(hindi) ? words : hindi
    } catch {
      try Task.checkCancellation()
      return words
    }
  }

  /// Asks again if the writing cannot be read aloud, or if he made up a quotation.
  private func write(to words: String, with hint: Persona.Hint, _ sarvam: Sarvam) async throws
    -> Persona.Answer
  {
    let system = Sarvam.Line(role: "system", content: Persona.system(for: hint))
    let letter = Persona.letter(words, with: hint)
    var spare: Persona.Answer?
    for _ in 1...3 {
      let text = try await sarvam.reply(to: [system] + said + [letter])
      guard let answer = Persona.read(text), Persona.isHonest(answer.hindi, line: hint.line),
        !Persona.rambles(answer.hindi)
      else { continue }
      // Without the name of the story it is worth another try, but not silence.
      let introduced =
        hint.task != .story
        || hint.story.map { Persona.introduces(answer.hindi, $0.title) } ?? true
      if introduced {
        spare = answer
        break
      }
      spare = spare ?? answer
    }
    guard var answer = spare else { throw Sarvam.Trouble.busy }
    if answer.english.isEmpty {
      answer = .init(hindi: answer.hindi, english: try await inEnglish(answer.hindi, sarvam))
    }
    let spoken = "Hindi: \(answer.hindi)\nEnglish: \(answer.english)"
    said = (said + [letter, .init(role: "assistant", content: spoken)])
      .suffix(Self.remembered)
    return answer
  }

  /// His Hindi is good, so only the translation is asked for. Without it he still speaks.
  private func inEnglish(_ hindi: String, _ sarvam: Sarvam) async throws -> String {
    let ask = Sarvam.Line(role: "system", content: Persona.toEnglish)
    do {
      return try await sarvam.reply(to: [ask, .init(role: "user", content: hindi)])
        .trimmingCharacters(in: .whitespacesAndNewlines)
    } catch {
      try Task.checkCancellation()
      return ""
    }
  }

  // MARK: - Turning pages

  /// Drops whatever was going on and shows something else.
  private func turn(to next: Page?, for time: Duration? = nil) {
    task?.cancel()
    leaving?.cancel()
    voice.hush()
    page = next
    if case .trouble = next { leave(after: .seconds(12)) }
    if let time { leave(after: time) }
  }

  private func leave(after time: Duration) {
    leaving?.cancel()
    leaving = Task {
      try? await Task.sleep(for: time)
      if !Task.isCancelled { page = nil }
    }
  }

  private func begin(_ work: @escaping @MainActor () async throws -> Void) {
    task = Task {
      do {
        try await work()
      } catch {
        if Task.isCancelled { return }
        if error as? Sarvam.Trouble == .badKey {
          keyProblem = Self.explain(error)
          page = .needsKey
        } else {
          page = .trouble(Self.explain(error))
          leave(after: .seconds(12))
        }
      }
    }
  }

  static func explain(_ error: Error) -> String {
    switch error {
    case Sarvam.Trouble.badKey: "Sarvam did not accept this key. Copy it again from the dashboard."
    case Sarvam.Trouble.noCredits: "Your Sarvam credits are finished. Add some on the dashboard."
    case Sarvam.Trouble.busy: "Sarvam is busy. Try again in a moment."
    case Sarvam.Trouble.offline: "I cannot reach Sarvam. Is the internet working?"
    case Ear.Problem.notAllowed:
      "The microphone is off for me. Turn it on in System Settings, Privacy & Security, Microphone. You can also type."
    case Ear.Problem.noMicrophone: "The microphone did not start. You can type instead."
    default: "Something went wrong. Try again."
    }
  }
}
