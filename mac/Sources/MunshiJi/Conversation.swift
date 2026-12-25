import Foundation
import Observation

/// What is in his speech bubble, and everything that can change it.
@MainActor
@Observable
final class Conversation {
  enum Page: Equatable {
    case quote(Quote)
    case needsKey
    case listening
    case thinking
    case answer(Persona.Answer, story: String?)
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
  private var deck = Deck()
  private var task: Task<Void, Never>?
  private var leaving: Task<Void, Never>?

  private let key: () -> String?

  init(key: @escaping () -> String? = { Keychain.key }) {
    self.key = key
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

  func quote() {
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
    let odds = try await sarvam.decide(words, Persona.questions)
    guard let hint = Persona.hint(from: odds) else {
      said = []
      return turn(to: .helpline)
    }
    let answer = try await write(to: words, with: hint, sarvam)
    let sound = try await sarvam.speak(answer.hindi)
    page = .answer(answer, story: (hint.story?.id ?? hint.line?.story))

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

  /// Asks again once if the writing cannot be read aloud.
  private func write(to words: String, with hint: Persona.Hint, _ sarvam: Sarvam) async throws
    -> Persona.Answer
  {
    let system = Sarvam.Line(role: "system", content: Persona.system)
    let letter = Persona.letter(words, with: hint)
    for _ in 1...2 {
      let text = try await sarvam.reply(to: [system] + said + [letter])
      guard let answer = Persona.read(text) else { continue }
      let spoken = "Hindi: \(answer.hindi)\nEnglish: \(answer.english)"
      said = (said + [letter, .init(role: "assistant", content: spoken)])
        .suffix(Self.remembered)
      return answer
    }
    throw Sarvam.Trouble.busy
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
