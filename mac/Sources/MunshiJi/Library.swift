import AppKit

/// Everything he brings along: his poses, his stories and his own words.
struct Story: Decodable, Identifiable, Sendable {
  let id, slug, title, name, brief: String
  let year: Int

  var page: URL { Library.site.appending(path: "kahani/\(slug)") }
}

struct Quote: Decodable, Equatable, Sendable {
  let story, hi, en: String
}

enum Library {
  static let site = URL(string: "https://premchand-likh-gaye.vercel.app")!
  static let stories: [Story] = read("stories")
  static let quotes: [Quote] = read("quotes")

  static func story(_ id: String) -> Story? { stories.first { $0.id == id } }

  /// The app keeps its files in itself; `swift run` and the tests keep them in a bundle beside it.
  private static let shelf =
    Bundle.main.url(forResource: "quotes", withExtension: "json") == nil ? Bundle.module : .main

  static func url(_ name: String, _ kind: String) -> URL {
    guard let url = shelf.url(forResource: name, withExtension: kind) else {
      fatalError("\(name).\(kind) is missing. Run `pnpm mascot`.")
    }
    return url
  }

  static func read<T: Decodable>(_ name: String) -> T {
    do {
      return try JSONDecoder().decode(T.self, from: Data(contentsOf: url(name, "json")))
    } catch {
      fatalError("\(name).json cannot be read: \(error)")
    }
  }
}

/// Goes through every quote once, in a new order, before any comes back.
struct Deck {
  private var left: [Quote] = []
  private var last: Quote?

  mutating func draw() -> Quote {
    if left.isEmpty {
      left = Library.quotes.shuffled()
      if left.last == last { left.swapAt(0, left.count - 1) }
    }
    last = left.removeLast()
    return last!
  }
}
