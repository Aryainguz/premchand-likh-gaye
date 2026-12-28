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
    /// Or about something that lay ahead of the visitor.
    case checking(Diary.Note)
    /// Or to go on with a story they had begun.
    case returning(Diary.Bookmark, Book)
    case needsKey
    case listening
    case thinking
    case answer(Persona.Answer, to: String, hint: Persona.Hint)
    case helpline
    case trouble(String)
  }

  /// nil when he has nothing to say.
  private(set) var page: Page?
  /// The book that lies open. While it does, he has no bubble.
  private(set) var reading: Reading?
  /// What he has just promised to ask about, shown under his answer.
  private(set) var promise: Diary.Note?
  /// The book they were in the middle of, offered again after a question from the diary.
  private(set) var left: (Diary.Bookmark, Book)?
  /// The language he was last spoken to in. Not known when somebody types.
  private var spoken: Tongue?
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
  /// What was coming up for the visitor, and where they stopped reading.
  private(set) var diary: Diary { didSet { diary.save(to: shelf) } }
  /// The question from the diary that the next message answers.
  private var asked: Diary.Note?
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
    diary = Diary.load(from: shelf)
    heard = Set(memory.stories.map(\.story))
  }

  // MARK: - What the visitor can do

  /// A click on him: talk, or say that you are done talking.
  func poke() {
    if let reading { return reading.interrupt() }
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

  /// What a friend says when you come back: first what was ahead of you, then the book you
  /// left open, then a story from another day. Says whether there was anything.
  func comeBack(at now: Date = .now) -> Bool {
    let today = Memory.day(of: now)
    if let note = diary.due(at: now) {
      check(note, at: now)
      return true
    }
    if let left = diary.waiting(on: today), let book = Shelf.book(left.title) {
      diary.leave(left.title, at: left.sentence, on: today)
      turn(to: .returning(left, book), for: .seconds(60))
      return true
    }
    return askIfDue(on: today)
  }

  /// Tomorrow, without the wait.
  func skipToTomorrow() {
    if let note = diary.notes.first {
      check(note)
    } else if let left = diary.bookmarks.last, let book = Shelf.book(left.title) {
      turn(to: .returning(left, book), for: .seconds(60))
    } else if let story = memory.stories.last.flatMap({ Library.story($0.story) }) {
      ask(about: story)
    }
  }

  private func check(_ note: Diary.Note, at now: Date = .now) {
    turn(to: .checking(note), for: .seconds(180))
    // Nobody there? Then he asks once more later. An answer crosses it out.
    diary.postpone(note, from: now)
    asked = note
  }

  func forgetEverything() {
    diary = Diary()
    memory = Memory()
    heard = []
    said = []
    asked = nil
    question = nil
  }

  private func ask(about story: Story) {
    question = story
    turn(to: .asking(story), for: .seconds(60))
  }

  func quote() {
    question = nil
    asked = nil
    turn(to: .quote(deck.draw()), for: .seconds(14))
  }

  func askForKey() {
    keyProblem = nil
    turn(to: .needsKey)
  }

  func close() {
    if let asked { diary.crossOut(asked) }
    asked = nil
    turn(to: nil)
  }

  // MARK: - The book

  func open(_ book: Book, from sentence: Int = 0) {
    layOut(book, from: sentence)?.read()
  }

  /// Puts a book on the screen. What he does with it is up to the caller.
  @discardableResult
  private func layOut(_ book: Book, from sentence: Int, offerAfter: Int? = nil) -> Reading? {
    guard let sarvam else {
      askForKey()
      return nil
    }
    reading?.pause()
    let reading = Reading(
      book, from: sentence, offerAfter: offerAfter, sarvam: sarvam, shelf: shelf)
    reading.onProgress = { [unowned self] in diary.leave(book.title, at: $0, on: Memory.day()) }
    reading.onFinish = { [unowned self] in
      diary.finish(book.title)
      if let story = Shelf.story(of: book) {
        heard.insert(story.id)
        memory.tell(story.id, on: Memory.day())
      }
    }
    reading.onClose = { [unowned self] in self.reading = nil }
    reading.onDanger = { [unowned self] in
      self.reading = nil
      turn(to: .helpline)
    }
    page = nil
    self.reading = reading
    return reading
  }

  func listen() {
    if let reading { return reading.interrupt() }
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
      let heard = try await sarvam.transcribe(recording)
      guard !heard.words.isEmpty else {
        return turn(to: .trouble("I could not make out the words. Come a little closer?"))
      }
      spoken = heard.tongue
      try await answer(heard.words, with: sarvam)
    }
  }

  func send(_ text: String) {
    let words = text.trimmingCharacters(in: .whitespacesAndNewlines)
    guard !words.isEmpty else { return }
    guard let sarvam else { return askForKey() }
    spoken = nil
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
    let isNews = asked != nil
    // “It went well” says little without what it is about.
    let day = [asked?.text, words].compactMap { $0 }.joined(separator: ": ")
    recallWhatHeAsked()
    async let choice = choose(from: Persona.day, for: message, sarvam)
    guard var hint = try await read(message, sarvam) else {
      said = []
      question = nil
      return turn(to: .helpline)
    }
    // Somebody who tells him how it went wants to be heard, not to be sent to a new story.
    if isNews, hint.task != .story { (hint.story, hint.line) = (nil, nil) }
    // Whoever has lost somebody, or answers his question, needs him and not his tools.
    let calls = [.grief, .recall].contains(hint.task) ? [] : await choice
    let wish = hint.task == .story ? nil : calls.first { $0.name == "open_page" }
    // He finds the page and makes his note at the same time.
    async let found = wish == nil ? nil : findPage(wish!, for: words, sarvam)
    async let late =
      hint.isAhead && !calls.contains { $0.name == "remember" }
      ? choose(from: Persona.remembering, for: message, sarvam) : []
    promise = (calls + (await late)).compactMap { Diary.Note($0) }.first
    if let promise { diary.write(promise) }
    if let found = try await found { return show(found, after: words) }
    let answer = try await write(to: message, with: hint, sarvam)
    let sound = try await sarvam.speak(answer.hindi)
    if let story = hint.story { note(story, hint) }
    // Whoever has forgotten may try again. Anything else closes the question.
    question = hint.verdict?.knows == false ? hint.story : nil
    asked = nil
    left = isNews ? diary.bookmarks.last.flatMap { mark in Shelf.book(mark.title).map { (mark, $0) } } : nil
    page = .answer(answer, to: day, hint: hint)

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

  /// He decides for himself what a friend would do now. Without an answer he just talks.
  private func choose(from tools: Sarvam.Tools, for message: String, _ sarvam: Sarvam) async
    -> [Sarvam.Call]
  {
    let today = Date.now.formatted(
      .dateTime.weekday(.wide).locale(Locale(identifier: "hi_IN")))
    let words = asked.map { "(मुंशी जी ने पूछा था: \($0.question))\n\(message)" } ?? message
    return (try? await sarvam.choose(from: tools, note: "आज \(today) है।", for: words)) ?? []
  }

  /// His question from the diary belongs to the conversation, and then off the list.
  private func recallWhatHeAsked() {
    guard let note = asked else { return }
    said = [
      .init(role: "user", content: "नमस्ते मुंशी जी"),
      .init(role: "assistant", content: "Hindi: \(note.question)\nEnglish: \(note.english)"),
    ]
    diary.crossOut(note)
  }

  /// A page that fits somebody's day, and what he says before he reads it.
  private struct Opening {
    let book: Book
    let part: ClosedRange<Int>
    let words: Persona.Answer
    let sound: Data
  }

  /// Finds the page Premchand wrote about it, and why he should read it. nil if there is none.
  private func findPage(_ wish: Sarvam.Call, for words: String, _ sarvam: Sarvam) async throws
    -> Opening?
  {
    let situation = wish.text("situation")
    guard !situation.isEmpty,
      let found = try? await Shelf.page(for: situation, from: wish.list("stories")),
      let book = Shelf.book(found.story), found.first <= found.last,
      book.sentences.indices.contains(found.last)
    else {
      try Task.checkCancellation()
      return nil
    }
    let letter = Persona.opening(found, of: book.name, for: words)
    var bridge: Persona.Answer?
    for _ in 1...2 where bridge == nil {
      bridge = Persona.read(try await sarvam.reply(to: letter)).flatMap {
        Persona.isHonest($0.hindi, line: nil) && !Persona.rambles($0.hindi) ? $0 : nil
      }
    }
    let said =
      bridge
      ?? .init(
        hindi: "आपकी बात से एक पन्ना याद आया। \(book.title), सुनिए।",
        english: "What you said reminds me of a page in \(book.name). Listen.")
    return Opening(
      book: book, part: found.first...found.last, words: said,
      sound: try await sarvam.speak(said.hindi))
  }

  private func show(_ opening: Opening, after words: String) {
    asked = nil
    question = nil
    said =
      (said + [
        .init(role: "user", content: words),
        .init(
          role: "assistant",
          content: "Hindi: \(opening.words.hindi)\nEnglish: \(opening.words.english)"),
      ]).suffix(Self.remembered)
    let reading = layOut(
      opening.book, from: opening.part.lowerBound, offerAfter: opening.part.upperBound)
    reading?.tongue = spoken ?? Tongue.of(words, usual: reading?.tongue ?? .english)
    reading?.open(with: opening.words, sound: opening.sound, promise: promise)
  }

  /// What he should do with a message. After a question of his, Prism also judges the answer.
  private func read(_ message: String, _ sarvam: Sarvam) async throws -> Persona.Hint? {
    guard let story = question else {
      let odds = try await sarvam.decide(message, Persona.questions)
      var hint = Persona.hint(from: odds, heard: heard)
      hint?.isAhead = Persona.isAhead(odds)
      return hint
    }
    async let meant = sarvam.decide(message, Persona.questions)
    async let judged = sarvam.decide(
      Persona.recallState(story, message), Persona.recallQuestions)
    let (odds, recalled) = try await (meant, judged["recalled"] ?? [:])
    guard let verdict = Persona.verdict(from: recalled, odds: odds) else {
      var hint = Persona.hint(from: odds, heard: heard)
      hint?.isAhead = Persona.isAhead(odds)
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
    if next == nil { promise = nil }
    left = nil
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
