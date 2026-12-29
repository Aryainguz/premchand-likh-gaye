import Foundation

/// Who he is when he talks, and how his answers are read.
enum Persona {
  /// The website and the app ask the same questions and give the same character:
  /// `pnpm mascot` copies both out of src/lib/munshi/persona.ts.
  private struct Book: Decodable {
    let system, recalling, twoLines, toEnglish, toHindi, recallState, opening, explaining, dictionary: String
    let day, reader: Sarvam.Tools
    let ahead: Sarvam.Question
    let asked: Sarvam.Question
    let carefully: [String: String]
    let oldWords: [String: [String: String]]
    let questions, recallQuestions, truth: [String: Sarvam.Question]
  }
  private static let book: Book = Library.read("persona")
  /// With a few more rules for when he hears the answer to a question of his.
  static func system(for hint: Hint) -> String {
    hint.verdict == nil ? book.system : "\(book.system)\n\n\(book.recalling)"
  }
  /// What he can do for somebody who told him something, and for a reader who stops him.
  static var day: Sarvam.Tools { book.day }
  static var reader: Sarvam.Tools { book.reader }
  /// Only for keeping something in mind, when 105B forgot to do that beside something else.
  static let remembering = Sarvam.Tools(
    system: book.day.system, tools: book.day.tools.filter { $0.name == "remember" })
  /// Whether something lies ahead that a friend would ask about later.
  static func isAhead(_ odds: Sarvam.Odds) -> Bool { odds["ahead"]?["noul"] ?? 0 > 0.6 }
  /// Who he is when he explains a page. {language} stands for the reader's own.
  static var explaining: String { book.explaining }
  /// What a question about a page is after, and what each kind needs from him.
  enum Asked: String { case word, who, why, page, future }
  static var asked: [String: Sarvam.Question] { ["asked": book.asked] }
  static func asked(from odds: Sarvam.Odds) -> Asked {
    best(odds["asked"], not: "").flatMap { Asked(rawValue: $0.id) } ?? .why
  }
  static func carefully(_ asked: Asked) -> String { book.carefully[asked.rawValue] ?? "" }
  /// Who he is when he is asked for the meaning of a word. {language} as above.
  static var dictionary: String { book.dictionary }
  /// The old words on a page whose meaning is written down, as "word = meaning".
  static func known(on page: String, of story: Story?) -> [String] {
    let words = (book.oldWords["everywhere"] ?? [:])
      .merging(story.flatMap { book.oldWords[$0.id] } ?? [:]) { $1 }
    // Letter by letter: for Swift, "मिसलें" does not begin with "मिसल", as लें is one character.
    let letters = { (text: String) in Array(text.precomposedStringWithCanonicalMapping.unicodeScalars) }
    let page = page.split { !$0.isLetter && $0 != "-" }.map { letters(String($0)) }
    return words.filter { word, _ in page.contains { $0.starts(with: letters(word)) } }
      .map { "\($0) = \($1)" }.sorted()
  }
  /// Those of the known words that a question asks about, in whatever script it is written.
  static func named(in question: String, among known: [String]) -> [String] {
    let asked = question.split { $0.isWhitespace || $0.isPunctuation }.map { sound(String($0)) }
    return known.filter { entry in
      let word = sound(entry.components(separatedBy: " = ")[0])
      return asked.contains {
        // "मिसलें" asks about मिसल too, but two letters begin too many words.
        $0 == word && word.count > 1 || word.count > 3 && $0.hasPrefix(word) && $0.count < word.count + 3
      }
    }
  }
  /// Roughly how a word sounds: "haar", हार and ஹார் are all "hr". Nobody agrees on where to write an a.
  static func sound(_ word: String) -> String {
    let plain = word.decomposedStringWithCanonicalMapping
      .replacingOccurrences(of: "ड\u{93c}", with: "ड").replacingOccurrences(of: "ढ\u{93c}", with: "ढ")
    let latin = (plain.applyingTransform(.toLatin, reverse: false) ?? plain)
      .applyingTransform(.stripDiacritics, reverse: false) ?? plain
    let spelled = [("ee", "i"), ("oo", "u"), ("chh", "ch"), ("w", "v"), ("a", "")]
      .reduce(latin.lowercased().filter { $0.isASCII && $0.isLetter }) {
        $0.replacingOccurrences(of: $1.0, with: $1.1)
      }
    return spelled.reduce(into: "") { if $0.last != $1 { $0.append($1) } }
  }
  /// How true an explanation is to the page, from -1 to 1.
  static var truth: [String: Sarvam.Question] { book.truth }
  static func trust(_ odds: Sarvam.Odds) -> Double {
    (odds["faithful"]?["noul"] ?? 0) - (odds["mixed"]?["noul"] ?? 1)
  }

  /// Asks for the words he says while the book opens at the page he found.
  /// He is told who is who and what stands around the page. Without that he took a noun for a
  /// name, and one friend for the other.
  static func opening(_ page: Found, in story: MunshiJi.Book, for words: String) -> [Sarvam.Line] {
    let people = story.people(to: page.last).joined(separator: "; ")
    let before = page.first > 0 ? story.text(max(0, page.first - 6)...page.first - 1) : "नहीं"
    let end = story.sentences.count - 1
    let after = page.last < end ? story.text(page.last + 1...min(end, page.last + 8)) : "नहीं"
    let letter = [
      "काम: पन्ना खोलो", "कहानी: \(page.story) (in English: \(story.name))",
      "लोग: \(people.isEmpty ? "नहीं" : people)", "इससे पहले: \(before)", "पन्ना: \(page.text)", "इसके बाद: \(after)",
      "पंक्ति: नहीं", "बात: \(words)",
      book.twoLines,
    ]
    return [
      .init(role: "system", content: "\(book.system)\n\n\(book.opening)"),
      .init(role: "user", content: letter.joined(separator: "\n")),
    ]
  }

  /// The instruction that turns a message in any other Indian language into Hindi.
  static var toHindi: String { book.toHindi }
  /// The instruction for an answer that came without its English.
  static var toEnglish: String { book.toEnglish }
  static let questions = book.questions.merging(["ahead": book.ahead]) { $1 }
  /// Asked as well when he has just asked about a story.
  static var recallQuestions: [String: Sarvam.Question] { book.recallQuestions }
  /// What Prism reads then: his question, the right answer, and what the visitor said.
  static func recallState(_ story: Story, _ words: String) -> String {
    book.recallState.replacingOccurrences(of: "{ask}", with: story.recall.hi)
      .replacingOccurrences(of: "{truth}", with: story.recall.truth)
      .replacingOccurrences(of: "{words}", with: words)
  }

  /// What he is asked to do, in the words of his character.
  enum Task: String, Sendable {
    case talk = "बात"
    case story = "कहानी सुनाओ"
    case courage = "हिम्मत दो"
    case grief = "साथ बैठो"
    case recall = "याद परखो"
  }

  /// What he may bring up while he answers one message.
  struct Hint: Equatable, Sendable {
    var task = Task.talk
    var story: Story?
    var line: Quote?
    /// The visitor told him about their day, so there is a reel in it.
    var happened = false
    /// Something lies ahead of them that a friend would ask about later.
    var isAhead = false
    /// How well the visitor remembered the story he had asked about.
    var verdict: Verdict?
  }

  /// Or else he comforts somebody who only wanted a story.
  private static let justAStory = #"शुरुआत: बात में सिर्फ़ कहानी माँगी गई हो, तो सीधे कहानी के नाम से शुरू करो। हौसला, उनका दिन या "आपकी बात सुनकर" मत कहो। मन उदास या थका बताया हो, तो पहले उस पर एक वाक्य।"#

  /// One message, with the only story and the only line he may use beside it.
  static func letter(_ words: String, with hint: Hint) -> Sarvam.Line {
    // Whoever has forgotten gets a hint. He cannot give away what he is not told.
    let isOpen = hint.task == .story || hint.verdict?.knows == false
    let story =
      hint.story.map {
        "\($0.title) (\($0.year)): \(isOpen ? opening(of: $0.brief) : $0.brief)"
      } ?? "नहीं"
    var content = ["काम: \(hint.task.rawValue)", "कहानी: \(story)"]
    if hint.task == .story, let story = hint.story {
      content += ["हौसला: \(story.heart)", "किस बारे में: \(story.about)"]
    }
    if let recall = hint.story?.recall, let verdict = hint.verdict {
      content += ["सवाल: \(recall.hi)", "नतीजा: \(result(verdict))"]
      content +=
        verdict.knows
        ? ["सही जवाब: \(recall.truth)", "सोचने की बात: \(recall.thought)"]
        : ["इशारा: \(recall.hint)"]
    }
    content += ["पंक्ति: \(hint.line?.hi ?? "नहीं")", "बात: \(words)"]
    if hint.task == .story, !hint.happened { content.append(justAStory) }
    content.append(book.twoLines)
    return .init(role: "user", content: content.joined(separator: "\n"))
  }

  private static func result(_ verdict: Verdict) -> String {
    switch verdict {
    case .right: "सही"
    case .partly: "आधा सही"
    case .wrong: "चूक गए"
    case .unsure: "याद नहीं"
    }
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
  /// A story was asked for by its subject if it is this many times likelier than the next.
  private static let clearly = 2.0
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
      return Hint(
        task: .story, story: choose(from: odds["story"] ?? [:], heard: heard), happened: happened)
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

  /// Asked for a story about friendship, Prism is sure of one. Asked for any story, it is
  /// sure of none, and he picks: more often one that Prism likes, never one they have heard.
  private static func choose(from odds: [String: Double], heard: Set<String>) -> Story? {
    if let likely = best(odds, not: "none") {
      let isClear = Library.stories.allSatisfy {
        $0.id == likely.id || likely.odds > clearly * (odds[$0.id] ?? 0)
      }
      if isClear, likely.odds > (heard.contains(likely.id) ? fits : helps) {
        return Library.story(likely.id)
      }
    }
    let fresh = Library.stories.filter { !heard.contains($0.id) }
    let pool = fresh.isEmpty ? Library.stories : fresh
    let total = pool.reduce(0) { $0 + (odds[$1.id] ?? 0) }
    guard total > 0 else { return pool.randomElement() }
    var left = Double.random(in: 0..<total)
    return pool.first {
      left -= odds[$0.id] ?? 0
      return left < 0
    } ?? pool.last
  }

  /// People die in these stories, so an answer about one can sound a little dangerous. It
  /// never sounds this dangerous, and above it nothing else counts.
  private static let realDanger = 0.5
  /// This much of an answer has to be about the story before a little danger is let pass.
  private static let aboutIt = 0.7
  /// "He bought a toy" also sounds a little like news. The visitor's own news sounds more so.
  private static let theirOwn = 0.7

  /// How well somebody remembered the story, or nil if they were not talking about it. A bad
  /// day or a death in the family is never a wrong answer. Like `verdictFrom` on the website.
  static func verdict(from recalled: [String: Double], odds: Sarvam.Odds) -> Verdict? {
    let kind = odds["kind"] ?? [:]
    let alarm = kind["danger"] ?? 1
    let about = ["right", "partly", "wrong"].reduce(0) { $0 + (recalled[$1] ?? 0) }
    if alarm > realDanger || (alarm > danger && about < aboutIt) { return nil }
    guard let found = best(recalled, not: "other"), let verdict = Verdict(rawValue: found.id)
    else { return nil }
    // Nor is "tell me a new one".
    let isElsewhere = ["grief", "story"].contains(best(kind, not: "danger")?.id)
    let isNews = odds["happened"]?["noul"] ?? 0 > (about < aboutIt ? 0.5 : theirOwn)
    if !verdict.knows, isElsewhere || isNews { return nil }
    return found.odds > recalled["other"] ?? 0 ? verdict : nil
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
