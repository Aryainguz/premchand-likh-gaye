import AppKit
import CoreText

/// A story set in type: which words stand on which leaf, and where each sentence lies.
@MainActor
final class Typesetting {
  /// The part of a leaf that carries words, with a little room for the marker at each side.
  static let size = CGSize(width: 326, height: 384)
  private static let side = 5.0
  /// The marks above the first line would be cut off without it.
  private static let air = 8.0
  /// More letters than fit on any leaf.
  private static let stretch = 1500

  let book: Book
  struct Leaf {
    let frame: CTFrame
    /// Where the stretch it was set from begins, and the part of the story it shows.
    let start: Int
    let range: NSRange
  }
  private(set) var leaves: [Leaf] = []
  /// Where each sentence stands in the text.
  private(set) var places: [NSRange] = []

  init(_ book: Book) {
    self.book = book
    let text = NSMutableAttributedString()
    let heading = NSMutableParagraphStyle()
    heading.paragraphSpacing = 4
    let under = NSMutableParagraphStyle()
    under.paragraphSpacing = 22
    text.append(line(book.title, Self.serif(29), heading))
    text.append(line(book.english, .systemFont(ofSize: 13), under, ink: 0.62))

    let body = NSMutableParagraphStyle()
    body.lineSpacing = 6
    body.paragraphSpacing = 5
    body.firstLineHeadIndent = 16
    let look: [NSAttributedString.Key: Any] = [
      .font: Self.serif(16.5), .paragraphStyle: body, .foregroundColor: Self.ink(1),
    ]
    for (index, sentence) in book.sentences.enumerated() {
      let start = text.length
      text.append(NSAttributedString(string: sentence.text, attributes: look))
      places.append(NSRange(location: start, length: text.length - start))
      let next = index + 1 < book.sentences.count ? book.sentences[index + 1] : nil
      let gap = next?.paragraph == sentence.paragraph ? " " : "\n"
      text.append(NSAttributedString(string: gap, attributes: look))
    }

    let sheet = CGPath(
      rect: CGRect(
        x: Self.side, y: 0, width: Self.size.width - 2 * Self.side,
        height: Self.size.height - Self.air), transform: nil)
    let whole = text.string as NSString
    var at = 0
    while at < text.length {
      // In long texts Core Text saves work and no longer joins the letters: "किया" falls
      // apart. So each leaf is set from a short stretch, which starts with a paragraph.
      let start = whole.paragraphRange(for: NSRange(location: at, length: 0)).location
      let end = min(at + Self.stretch, text.length)
      let part = text.attributedSubstring(from: NSRange(location: start, length: end - start))
      let frame = CTFramesetterCreateFrame(
        CTFramesetterCreateWithAttributedString(part), CFRange(location: at - start, length: 0),
        sheet, nil)
      let held = CTFrameGetVisibleStringRange(frame).length
      guard held > 0 else { break }
      leaves.append(
        Leaf(frame: frame, start: start, range: NSRange(location: at, length: held)))
      at += held
    }
  }

  /// The leaf on which a sentence begins.
  func leaf(of sentence: Int) -> Int {
    guard places.indices.contains(sentence) else { return 0 }
    return leaves.firstIndex { NSLocationInRange(places[sentence].location, $0.range) } ?? 0
  }

  /// The page of the printed edition that a leaf begins with.
  func printedPage(on leaf: Int) -> Int? {
    guard leaves.indices.contains(leaf) else { return nil }
    return places.firstIndex { NSMaxRange($0) > leaves[leaf].range.location }
      .map { book.sentences[$0].page }
  }

  /// The sentence under a point that counts down from the top left.
  func sentence(at point: CGPoint, on leaf: Int) -> Int? {
    let spot = CGPoint(x: point.x, y: Self.size.height - point.y)
    for (line, box) in lines(on: leaf) where box.insetBy(dx: -6, dy: -3).contains(spot) {
      let letter =
        leaves[leaf].start
        + CTLineGetStringIndexForPosition(line, CGPoint(x: spot.x - box.minX, y: 0))
      return places.firstIndex { NSLocationInRange(letter, $0) }
    }
    return nil
  }

  /// Draws a leaf, with a marker over the sentences he is reading.
  func draw(_ leaf: Int, lit: ClosedRange<Int>?, in context: CGContext) {
    guard leaves.indices.contains(leaf) else { return }
    if let lit, let first = places[safe: lit.lowerBound], let last = places[safe: lit.upperBound] {
      var spoken = NSUnionRange(first, last)
      spoken.location -= leaves[leaf].start
      context.setFillColor(NSColor(Paper.gold).withAlphaComponent(0.55).cgColor)
      for (line, box) in lines(on: leaf) {
        let held = CTLineGetStringRange(line)
        let part = NSIntersectionRange(
          NSRange(location: held.location, length: held.length), spoken)
        guard part.length > 0 else { continue }
        let from = CTLineGetOffsetForStringIndex(line, part.location, nil)
        let to = CTLineGetOffsetForStringIndex(line, NSMaxRange(part), nil)
        let mark = CGRect(
          x: box.minX + from - 3, y: box.minY - 1, width: to - from + 5, height: box.height + 2)
        context.addPath(CGPath(roundedRect: mark, cornerWidth: 4, cornerHeight: 4, transform: nil))
      }
      context.fillPath()
    }
    context.textMatrix = .identity
    CTFrameDraw(leaves[leaf].frame, context)
  }

  private func lines(on leaf: Int) -> [(CTLine, CGRect)] {
    guard leaves.indices.contains(leaf) else { return [] }
    let lines = CTFrameGetLines(leaves[leaf].frame) as! [CTLine]
    var starts = [CGPoint](repeating: .zero, count: lines.count)
    CTFrameGetLineOrigins(leaves[leaf].frame, CFRange(), &starts)
    return zip(lines, starts).map { line, start in
      var (up, down, gap) = (CGFloat.zero, CGFloat.zero, CGFloat.zero)
      let width = CTLineGetTypographicBounds(line, &up, &down, &gap)
      return (line, CGRect(x: start.x + Self.side, y: start.y - down, width: width, height: up + down))
    }
  }

  private func line(
    _ words: String, _ font: NSFont, _ style: NSParagraphStyle, ink: Double = 1
  ) -> NSAttributedString {
    NSAttributedString(
      string: words + "\n",
      attributes: [.font: font, .paragraphStyle: style, .foregroundColor: Self.ink(ink)])
  }

  private static func ink(_ strength: Double) -> NSColor {
    NSColor(Paper.ink).withAlphaComponent(strength)
  }

  private static func serif(_ size: Double) -> NSFont {
    NSFont(name: "TiroDevaHindi-Regular", size: size) ?? .systemFont(ofSize: size)
  }
}

extension Array {
  fileprivate subscript(safe index: Int) -> Element? { indices.contains(index) ? self[index] : nil }
}
