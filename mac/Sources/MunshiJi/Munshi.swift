import AppKit
import SwiftUI

/// Munshi ji himself: where he is, what he does next, and the bubble over his head.
@MainActor
final class Munshi {
  private enum Doing {
    case standing(until: TimeInterval)
    case walking(to: Double)
    case leaping(from: NSPoint, to: Ground, x: Double, since: TimeInterval)
    case carried
  }

  let talk = Conversation()
  /// Off when the visitor wants him to stay where he is.
  var strolls = true

  private static let ticksPerSecond = 24.0
  private static let speed = 46.0
  private static let leapTime = 0.7
  /// He nods off when nobody has touched the Mac for this long.
  private static let bedtime = 300.0
  private static let below = Flipbook.size.height * 40 / 920

  private let book = Flipbook(frame: NSRect(origin: .zero, size: Flipbook.size))
  private let window: NSPanel
  private let bubble: NSPanel
  private let paper: NSHostingView<Bubble>
  private var ground = Surroundings.dock()
  private var doing = Doing.standing(until: 0)
  /// The point between his feet.
  private var feet = NSPoint.zero
  private var facingLeft = false
  private var tick = 0
  private var actBegan = 0
  private var timer: Timer?

  private var now: TimeInterval { ProcessInfo.processInfo.systemUptime }

  init() {
    window = Self.pane(size: Flipbook.size)
    window.contentView = book
    paper = NSHostingView(rootView: Bubble(talk: talk, tail: Bubble.width / 2))
    bubble = Self.pane(size: NSSize(width: Bubble.width + 32, height: 100))
    bubble.contentView = paper
    book.onClick = { [unowned self] in talk.poke() }
    book.onCarry = { [unowned self] by in carry(by: by) }
    book.onDrop = { [unowned self] in leap(to: Surroundings.dock()) }
  }

  func arrive() {
    feet = NSPoint(x: ground.left, y: ground.top)
    window.orderFrontRegardless()
    place()
    walk(to: ground.left + (ground.right - ground.left) * 0.4)
    let timer = Timer(timeInterval: 1 / Self.ticksPerSecond, repeats: true) { [weak self] _ in
      MainActor.assumeIsolated { self?.step() }
    }
    // "common" keeps him moving while a menu is open.
    RunLoop.main.add(timer, forMode: .common)
    self.timer = timer
  }

  /// Is this a good moment for a line from a book?
  var isFree: Bool {
    guard case .standing = doing, talk.page == nil else { return false }
    return idle < Self.bedtime
  }

  private var idle: TimeInterval {
    CGEventSource.secondsSinceLastEventType(
      .combinedSessionState, eventType: CGEventType(rawValue: ~0)!)
  }

  // MARK: - One moment

  private func step() {
    tick += 1
    if tick % 2 == 0 { keepFooting() }
    switch doing {
    case .standing(let until):
      if talk.page == nil, strolls, now > until, idle < Self.bedtime { wander() }
    case .walking(let goal):
      let stride = Self.speed / Self.ticksPerSecond
      if talk.page != nil || !strolls {
        rest()
      } else if abs(goal - feet.x) <= stride {
        feet.x = goal
        rest()
      } else {
        feet.x += goal > feet.x ? stride : -stride
      }
    case .leaping(let from, let to, let x, let since):
      let k = min(1, (now - since) / Self.leapTime)
      let height = 70 + max(0, to.top - from.y) * 0.15
      feet.x = from.x + (x - from.x) * k
      feet.y = from.y + (to.top - from.y) * k + height * 4 * k * (1 - k)
      if k == 1 {
        ground = to
        rest()
      }
    case .carried: break
    }
    place()
    turnPage()
  }

  /// Windows move and close, and the Dock comes and goes. He notices.
  private func keepFooting() {
    switch doing {
    case .leaping, .carried: return
    default: break
    }
    if case .window = ground.kind {
      guard let here = Surroundings.frontWindow(), here.kind == ground.kind else {
        return leap(to: Surroundings.dock())
      }
      let shift = here.left - ground.left
      if case .walking(let goal) = doing { doing = .walking(to: here.nearest(to: goal + shift)) }
      feet = NSPoint(x: here.nearest(to: feet.x + shift), y: here.top)
      ground = here
    } else if tick % 48 == 0 {
      ground = Surroundings.dock()
      feet = NSPoint(x: ground.nearest(to: feet.x), y: ground.top)
    }
  }

  private func wander() {
    if ground.kind != .dock, Double.random(in: 0...1) < 0.3 {
      return leap(to: Surroundings.dock())
    }
    if ground.kind == .dock, Double.random(in: 0...1) < 0.3,
      let window = Surroundings.frontWindow()
    {
      return leap(to: window)
    }
    guard ground.right > ground.left else { return rest() }
    walk(to: .random(in: ground.left...ground.right))
  }

  private func walk(to x: Double) {
    facingLeft = x < feet.x
    doing = .walking(to: x)
  }

  private func rest() { doing = .standing(until: now + .random(in: 5...14)) }

  private func leap(to next: Ground) {
    let x = next.nearest(to: feet.x)
    facingLeft = x < feet.x
    doing = .leaping(from: feet, to: next, x: x, since: now)
  }

  private func carry(by: NSPoint) {
    doing = .carried
    feet.x += by.x
    feet.y += by.y
    place()
  }

  // MARK: - What is seen

  private var act: Act {
    switch doing {
    case .leaping, .carried: return .leap
    case .walking: return .walk
    case .standing: break
    }
    switch talk.page {
    case .quote, .asking: return .quote
    case .listening: return .listen
    case .thinking: return .think
    case .answer: return .talk
    case .needsKey, .helpline, .trouble: return .stand
    case nil: return idle > Self.bedtime ? .sleep : .stand
    }
  }

  private func turnPage() {
    if act != book.act { actBegan = tick }
    let isTurned: Bool
    switch doing {
    case .walking, .leaping: isTurned = facingLeft
    default: isTurned = false
    }
    let beat = Int(
      Double(tick - actBegan) / Self.ticksPerSecond * Double(Flipbook.acts.posesPerSecond))
    book.show(act, beat: beat, facingLeft: isTurned, mouth: talk.mouth)
  }

  private func place() {
    let size = Flipbook.size
    window.setFrameOrigin(
      NSPoint(x: (feet.x - size.width / 2).rounded(), y: (feet.y - Self.below).rounded()))
    placeBubble()
  }

  private func placeBubble() {
    guard talk.page != nil else {
      if bubble.isVisible { bubble.orderOut(nil) }
      return
    }
    let screen = (window.screen ?? NSScreen.main)?.visibleFrame ?? .zero
    let size = paper.fittingSize
    let wanted = feet.x - size.width / 2
    let x = min(max(wanted, screen.minX - 8), screen.maxX - size.width + 8)
    let overHead = feet.y + Flipbook.size.height * 0.84 - 10
    let y = min(overHead, screen.maxY - size.height)
    let tail = min(max(feet.x - x - 16, 28), Bubble.width - 28)
    if tail != paper.rootView.tail { paper.rootView.tail = tail }
    bubble.setFrame(NSRect(x: x, y: y, width: size.width, height: size.height), display: true)
    if !bubble.isVisible { bubble.orderFrontRegardless() }
  }

  /// A see-through window that floats over the others and never takes over the Mac.
  private static func pane(size: NSSize) -> NSPanel {
    let pane = Pane(
      contentRect: NSRect(origin: .zero, size: size),
      styleMask: [.borderless, .nonactivatingPanel], backing: .buffered, defer: false)
    pane.isOpaque = false
    pane.backgroundColor = .clear
    pane.hasShadow = false
    pane.level = .statusBar
    pane.collectionBehavior = [.canJoinAllSpaces, .stationary, .ignoresCycle]
    pane.hidesOnDeactivate = false
    pane.isReleasedWhenClosed = false
    return pane
  }
}

/// Windows without a frame refuse the keyboard, unless they are told otherwise.
private final class Pane: NSPanel {
  override var canBecomeKey: Bool { true }
}
