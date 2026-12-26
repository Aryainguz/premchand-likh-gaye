import Foundation

/// Who he is when he talks, and how his answers are read.
enum Persona {
  /// The website and the app ask the same questions and give the same character:
  /// `pnpm mascot` copies both out of src/lib/munshi/persona.ts.
  private struct Book: Decodable {
    let system, toHindi: String
    let questions: [String: Sarvam.Question]
  }
  private static let book: Book = Library.read("persona")
  static var system: String { book.system }
  /// The instruction that turns a message in any other Indian language into Hindi.
  static var toHindi: String { book.toHindi }
  static var questions: [String: Sarvam.Question] { book.questions }

  /// What he is asked to do, in the words of his character.
  enum Task: String, Sendable {
    case talk = "बात"
    case story = "कहानी सुनाओ"
    case courage = "हिम्मत दो"
    case grief = "साथ बैठो"
  }

  /// What he may bring up while he answers one message.
  struct Hint: Equatable, Sendable {
    var task = Task.talk
    var story: Story?
    var line: Quote?
    /// The visitor told him about their day, so there is a reel in it.
    var happened = false
  }

  /// One message, with the only story and the only line he may use beside it.
  static func letter(_ words: String, with hint: Hint) -> Sarvam.Line {
    let story =
      hint.story.map {
        "\($0.title) (\($0.year)): \(hint.task == .story ? opening(of: $0.brief) : $0.brief)"
      } ?? "नहीं"
    var content = ["काम: \(hint.task.rawValue)", "कहानी: \(story)"]
    if hint.task == .story, let story = hint.story {
      content += ["हौसला: \(story.heart)", "किस बारे में: \(story.about)"]
    }
    content += ["पंक्ति: \(hint.line?.hi ?? "नहीं")", "बात: \(words)"]
    return .init(role: "user", content: content.joined(separator: "\n"))
  }

  /// A story out of nowhere is confusing. He has to say which one it is, and why it came
  /// to his mind, before he is halfway through.
  static func introduces(_ hindi: String, _ title: String) -> Bool {
    let plain = { (text: String) in
      String(
        String.UnicodeScalarView(
          text.decomposedStringWithCanonicalMapping.unicodeScalars.filter { $0 != "\u{093C}" }
        )
      ).replacingOccurrences(of: "-", with: " ")
    }
    let (said, name) = (plain(hindi), plain(title))
    guard let found = said.range(of: name, options: .literal) else { return false }
    return said.distance(from: said.startIndex, to: found.lowerBound) < said.count / 2
  }

  /// The first half of a story. He cannot give away an ending he was not told.
  static func opening(of brief: String) -> String {
    let sentences = brief.split(separator: "।")
    return sentences.prefix((sentences.count + 1) / 2).joined(separator: "।") + "।"
  }

  /// Better to show a helpline once too often than once too rarely.
  private static let danger = 0.3
  /// A story or a line has to fit this well before he brings it up unasked.
  private static let fits = 0.45
  /// For courage, or when a story was asked for, a looser match is good enough.
  private static let helps = 0.12
  /// A sad day with this much of a wish for a story in it is answered with a story.
  private static let wishes = 0.25

  /// What to do with a message. nil means that this person needs a helpline.
  /// The same rules as `hintFrom` in src/lib/munshi/read-message.ts.
  static func hint(from odds: Sarvam.Odds, heard: Set<String> = []) -> Hint? {
    let kind = odds["kind"] ?? [:]
    if kind["danger"] ?? 1 > danger { return nil }
    let wish = best(kind, not: "danger")?.id
    let story = best(odds["story"], not: "none")
    // Somebody who needs courage only hears lines that give some.
    let lines =
      wish == "courage" ? odds["line"]?.filter { quote($0.key)?.lifts == true } : odds["line"]
    let line = best(lines, not: "none")

    if wish == "grief" { return Hint(task: .grief) }
    let happened = odds["happened"]?["noul"] ?? 0 > 0.5
    if wish == "story" || (wish == "courage" && kind["story"] ?? 0 > wishes) {
      let fresh = Library.stories.filter { !heard.contains($0.id) }
      let any = (fresh.isEmpty ? Library.stories : fresh).randomElement()
      let fitting = story.flatMap { $0.odds > (heard.contains($0.id) ? fits : helps) ? $0.id : nil }
      return Hint(
        task: .story, story: fitting.flatMap(Library.story) ?? any, happened: happened)
    }
    let enough = wish == "line" ? 0 : wish == "courage" ? helps : fits
    // A line from one story must not push out another story that fits much better.
    let belongs = { (quote: Quote, odds: Double) in
      wish == "line" || quote.story == story?.id || odds > story?.odds ?? 0
    }
    let quoted = line.flatMap { found in
      quote(found.id).flatMap {
        found.odds > enough && belongs($0, found.odds) ? $0 : nil
      }
    }
    let told = story.flatMap { $0.odds > (wish == "courage" ? helps : fits) ? $0.id : nil }
    if wish == "courage", let told, quoted == nil {
      let own = Library.quotes.enumerated().filter { $1.lifts == true && $1.story == told }
      let odds = { (index: Int) in lines?[String(index)] ?? 0 }
      return Hint(
        task: .courage, story: Library.story(told),
        line: own.max { odds($0.offset) < odds($1.offset) }?.element, happened: happened)
    }
    return Hint(
      task: wish == "courage" ? .courage : .talk,
      story: (quoted?.story ?? told).flatMap(Library.story),
      line: quoted,
      happened: happened)
  }

  private static func quote(_ id: String) -> Quote? {
    Int(id).flatMap { Library.quotes.indices.contains($0) ? Library.quotes[$0] : nil }
  }

  private static func best(_ odds: [String: Double]?, not left: String) -> (
    id: String, odds: Double
  )? {
    odds?.filter { $0.key != left }.max { $0.value < $1.value }.map { ($0.key, $0.value) }
  }

  /// He may say "Munshi ji wrote" only in front of words that Munshi ji wrote,
  /// and he must never say that he is the man himself.
  static func isHonest(_ hindi: String, line: Quote?) -> Bool {
    let quoting =
      #/(?:मुंशी|प्रेमचंद)(?: जी)?(?:(?: ने| तो| भी| ही| पहले)* (?:लिखा (?:है|था)|लिख गए|लिखते (?:हैं|थे)|कहा (?:है|था)|कह गए|कहते (?:हैं|थे))| की(?: यह| वह| एक)? पंक्ति)/#
      .matchingSemantics(.unicodeScalar)
    let pretending = #/मैं (?:ही )?(?:मुंशी )?प्रेमचंद(?: ही)? हूँ/#.matchingSemantics(.unicodeScalar)
    if hindi.contains(pretending) { return false }
    guard hindi.contains(quoting) else { return true }
    guard let line else { return false }
    return hindi.contains(line.hi.trimmingCharacters(in: .init(charactersIn: "।!? ")))
  }

  /// Beyond this many words he has started to repeat himself.
  static func rambles(_ hindi: String) -> Bool {
    hindi.split(separator: " ").count > 130
  }

  struct Answer: Equatable, Sendable {
    let hindi, english: String
  }

  private nonisolated(unsafe) static let labels = #/(?:^|\n)\s*(हिंदी|Hindi|English)\s*:\s*/#

  /// Whether there are letters in it that are neither Devanagari nor English.
  static func needsHindi(_ words: String) -> Bool {
    words.unicodeScalars.contains {
      $0.properties.isAlphabetic && !isDevanagari($0) && $0.value > 0x024F
    }
  }

  private static func isDevanagari(_ letter: Unicode.Scalar) -> Bool {
    (0x0900...0x097F).contains(letter.value)
  }

  /// Devanagari and ordinary punctuation, and nothing else: Bulbul has to read it.
  /// The names of his makers and his home may stay in English.
  private static func isReadable(_ hindi: String) -> Bool {
    let bare = ["Sarvam", "AI", "Mac"].reduce(hindi) { $0.replacingOccurrences(of: $1, with: "") }
    let marks = CharacterSet(charactersIn: " .,!?…'\"‘’“”%₹:;–—-()\u{200C}\u{200D}")
      .union(.decimalDigits)
    return hindi.unicodeScalars.contains(where: isDevanagari)
      && bare.unicodeScalars.allSatisfy { isDevanagari($0) || marks.contains($0) }
  }

  /// Sorts the lines by their label, or by their letters where the writer forgot it.
  static func read(_ text: String) -> Answer? {
    var (labelled, hindi, english) = ([String](), [String](), [String]())
    for line in text.replacingOccurrences(of: "*", with: "").split(whereSeparator: \.isNewline) {
      let line = line.trimmingCharacters(in: .whitespaces)
      let rest = { (label: String) in
        line.hasPrefix(label)
          ? line.dropFirst(label.count).trimmingCharacters(in: .whitespaces) : nil
      }
      if let said = rest("English:") {
        english.append(said)
      } else if let said = rest("Hindi:") ?? rest("हिंदी:") {
        labelled.append(said)
      } else if line.unicodeScalars.contains(where: isDevanagari) {
        hindi.append(line)
      } else if !line.isEmpty {
        english.append(line)
      }
    }
    let spoken = labelled.last ?? hindi.joined(separator: " ")
    return isReadable(spoken) ? Answer(hindi: spoken, english: english.last ?? "") : nil
  }
}
