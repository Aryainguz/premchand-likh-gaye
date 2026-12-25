import AppKit

/// The sheets of poses that `pnpm mascot` draws, and where each pose is on them.
struct Acts: Decodable {
  struct Act: Decodable {
    let poses, mouths: Int
  }
  let width, height, across, posesPerSecond: Int
  let acts: [String: Act]
}

enum Act: String {
  case stand, walk, leap, quote, listen, think, talk, sleep

  /// Walking and leaping go round and round. The others go back the way they came,
  /// so there is never a jump between the last pose and the first.
  var goesRound: Bool { self == .walk || self == .leap }
}

/// Turns the pages: shows one pose of one act at a time.
@MainActor
final class Flipbook: NSView {
  static let acts: Acts = Library.read("acts")
  /// Drawn at twice this size, for sharp screens.
  static let size = NSSize(width: Double(acts.width) / 2, height: Double(acts.height) / 2)

  /// Called with a click, or while he is being carried.
  var onClick: () -> Void = {}
  var onCarry: (_ by: NSPoint) -> Void = { _ in }
  var onDrop: () -> Void = {}

  private(set) var act: Act?
  private let page = CALayer()
  private var sheet = NSSize.zero
  private var grabbedAt: NSPoint?
  private var carried = false

  override init(frame: NSRect) {
    super.init(frame: frame)
    wantsLayer = true
    page.frame = bounds
    layer?.addSublayer(page)
    setAccessibilityElement(true)
    setAccessibilityRole(.button)
    setAccessibilityLabel("Munshi Premchand. Click to talk.")
  }

  required init?(coder: NSCoder) { fatalError("Made in code only") }

  /// The place of a pose in an act of `poses`, `beat` twelfths of a second in.
  static func pose(_ beat: Int, of poses: Int, goesRound: Bool) -> Int {
    if goesRound || poses < 2 { return beat % poses }
    let there = beat % (2 * poses - 2)
    return there < poses ? there : 2 * poses - 2 - there
  }

  func show(_ next: Act, beat: Int, facingLeft: Bool, mouth: Double = 0) {
    guard let known = Self.acts.acts[next.rawValue] else { return }
    CATransaction.begin()
    CATransaction.setDisableActions(true)
    defer { CATransaction.commit() }

    if next != act {
      act = next
      guard let image = NSImage(contentsOf: Library.url(next.rawValue, "webp")),
        let drawn = image.cgImage(forProposedRect: nil, context: nil, hints: nil)
      else { return }
      page.contents = drawn
      sheet = NSSize(width: drawn.width, height: drawn.height)
    }
    let row = Int((mouth * Double(known.mouths - 1)).rounded())
    let pose =
      Self.pose(beat, of: known.poses, goesRound: next.goesRound) + row * known.poses
    let (wide, high) = (Double(Self.acts.width), Double(Self.acts.height))
    page.contentsRect = CGRect(
      x: Double(pose % Self.acts.across) * wide / sheet.width,
      y: 1 - Double(pose / Self.acts.across + 1) * high / sheet.height,
      width: wide / sheet.width,
      height: high / sheet.height)
    page.transform = CATransform3DMakeScale(facingLeft ? -1 : 1, 1, 1)
  }

  // MARK: - The mouse

  /// Only he can be clicked, not the air around him.
  override func hitTest(_ point: NSPoint) -> NSView? {
    let him = bounds.insetBy(dx: bounds.width * 0.26, dy: 4)
    return him.contains(convert(point, from: superview)) ? self : nil
  }

  override func acceptsFirstMouse(for event: NSEvent?) -> Bool { true }
  override func accessibilityPerformPress() -> Bool {
    onClick()
    return true
  }

  override func mouseDown(with event: NSEvent) {
    grabbedAt = NSEvent.mouseLocation
    carried = false
  }

  override func mouseDragged(with event: NSEvent) {
    guard let from = grabbedAt else { return }
    let now = NSEvent.mouseLocation
    if !carried && hypot(now.x - from.x, now.y - from.y) < 5 { return }
    carried = true
    grabbedAt = now
    onCarry(NSPoint(x: now.x - from.x, y: now.y - from.y))
  }

  override func mouseUp(with event: NSEvent) {
    grabbedAt = nil
    carried ? onDrop() : onClick()
  }
}
