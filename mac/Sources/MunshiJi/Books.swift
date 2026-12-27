import Foundation

/// One of Premchand's stories, whole, from a printed edition. `library/build.py` makes them.
struct Book: Decodable, Equatable, Identifiable, Sendable {
  struct Sentence: Equatable, Sendable {
    let text: String
    let paragraph: Int
    /// The page of the edition on which its paragraph begins.
    let page: Int
  }

  let title, name, english, edition: String
  let words: Int
  let sentences: [Sentence]

  var id: String { title }

  private enum Field: CodingKey { case title, name, english, edition, words, paragraphs }

  init(from decoder: Decoder) throws {
    let box = try decoder.container(keyedBy: Field.self)
    title = try box.decode(String.self, forKey: .title)
    name = try box.decode(String.self, forKey: .name)
    english = try box.decode(String.self, forKey: .english)
    edition = try box.decode(String.self, forKey: .edition)
    words = try box.decode(Int.self, forKey: .words)
    var paragraphs = try box.nestedUnkeyedContainer(forKey: .paragraphs)
    var all: [Sentence] = []
    while !paragraphs.isAtEnd {
      let number = paragraphs.currentIndex
      var paragraph = try paragraphs.nestedUnkeyedContainer()
      let page = try paragraph.decode(Int.self)
      while !paragraph.isAtEnd {
        all.append(.init(text: try paragraph.decode(String.self), paragraph: number, page: page))
      }
    }
    sentences = all
  }

  static func == (one: Book, other: Book) -> Bool { one.title == other.title }

  func text(_ part: ClosedRange<Int>) -> String {
    sentences[part.clamped(to: 0...sentences.count - 1)].map(\.text).joined(separator: " ")
  }

  /// Who is who, but only the people somebody has met who has read this far.
  func people(to last: Int) -> [String] {
    let read = text(0...last)
    return (Shelf.people[title] ?? []).filter { read.contains($0[0]) }
      .map { "\($0[0]) (\($0[1])): \($0[2])" }
  }

  /// What he says before he takes a breath: a sentence, or a few short ones. A line of
  /// talk alone sounds torn off, and a new paragraph always begins anew.
  func breath(at start: Int) -> ClosedRange<Int>? {
    guard sentences.indices.contains(start) else { return nil }
    var end = start
    var length = sentences[start].text.count
    while length < 60, end + 1 < sentences.count,
      sentences[end + 1].paragraph == sentences[start].paragraph
    {
      end += 1
      length += sentences[end].text.count
    }
    return start...end
  }
}

/// A page he found: where to open which book, and where the part that fits ends.
struct Found: Decodable, Equatable, Sendable {
  let story: String
  let first, last: Int
  let text: String
}

enum Shelf {
  static let books: [Book] = Library.read("books")

  /// For each story: a name, the same in English letters, and who that is.
  static let people: [String: [[String]]] = Library.read("people")

  static func book(_ title: String) -> Book? { books.first { $0.title == title } }

  /// The printed editions spell two of the stories he knows in their own way.
  private static let spelled = ["gulli": "गुल्ली-डण्डा", "daroga": "नमक का दारोगा"]
  static func book(of story: Story) -> Book? { book(spelled[story.id] ?? story.title) }
  static func story(of book: Book) -> Story? {
    Library.stories.first { (spelled[$0.id] ?? $0.title) == book.title }
  }

  /// Asks our library which page fits. It gets this one line and the stories he thought of,
  /// never what was said.
  static func page(for situation: String, from stories: [String] = []) async throws -> Found? {
    struct Wish: Encodable {
      let situation: String
      let stories: [String]
    }
    struct Answer: Decodable { let page: Found? }
    var letter = URLRequest(url: Library.site.appending(path: "api/page"))
    letter.httpMethod = "POST"
    letter.timeoutInterval = 9
    letter.setValue("application/json", forHTTPHeaderField: "content-type")
    letter.httpBody = try JSONEncoder().encode(
      Wish(situation: String(situation.prefix(300)), stories: stories))
    let (data, response) = try await URLSession.shared.data(for: letter)
    guard (response as? HTTPURLResponse)?.statusCode == 200 else { return nil }
    return try JSONDecoder().decode(Answer.self, from: data).page
  }
}
