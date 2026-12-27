import AppKit

/// Everything he brings along: his poses, his stories and his own words.
struct Story: Decodable, Equatable, Identifiable, Sendable {
  let id, slug, title, name, about, heart, brief: String
  let year: Int
  let recall: Recall

  /// What he asks about it the next day: always the part he had left open.
  struct Recall: Decodable, Equatable, Sendable {
    let hi, en, truth, hint, thought: String
  }

  var page: URL { Library.site.appending(path: "kahani/\(slug)") }
}

struct Quote: Decodable, Equatable, Sendable {
  let story, hi, en: String
  /// It gives heart, so he may say it to somebody who is tired.
  var lifts: Bool?
}

enum Library {
  /// SITE is for trying the app against a website that runs on this Mac.
  static let site = URL(
    string: ProcessInfo.processInfo.environment["SITE"] ?? "https://premchand-likh-gaye.vercel.app")!
  static let stories: [Story] = read("stories")
  static let quotes: [Quote] = read("quotes")

  /// The website, with a day already written on the card. What stands after "#" stays in
  /// the browser, so no server sees it until the visitor sends it.
  static func reel(of day: String) -> URL {
    var page = URLComponents(url: site, resolvingAgainstBaseURL: false)!
    page.path = "/"
    page.fragment = "din=\(day)"
    return page.url!
  }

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

  /// Kalam is his own hand. Tiro is the type his books are set in.
  static func registerFonts() {
    for name in ["Kalam-Regular", "TiroDevanagariHindi-Regular"] {
      CTFontManagerRegisterFontsForURL(url(name, "ttf") as CFURL, .process, nil)
    }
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
