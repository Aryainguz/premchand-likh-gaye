import AppKit
import SwiftUI

/// The window the book lies in. It comes up from the Dock and can be moved by its cover.
@MainActor
final class BookPanel: Pane {
  private(set) var reading: Reading?
  private static let rise = 70.0
  private static let space: UInt16 = 49
  private static let escape: UInt16 = 53

  init() {
    super.init(
      contentRect: .zero, styleMask: [.borderless, .nonactivatingPanel], backing: .buffered,
      defer: false)
    float()
    isMovableByWindowBackground = true
  }

  /// Where he stands while he reads.
  var edge: Ground {
    let cover = frame.insetBy(dx: BookView.shadow, dy: BookView.shadow)
    return Ground(
      kind: .book, left: cover.minX + Surroundings.margin * 2,
      right: cover.maxX - Surroundings.margin * 2, top: cover.maxY)
  }

  /// Opens a book, or takes it away with nil.
  func lay(_ next: Reading?, above floor: Double, on screen: NSScreen?) {
    let wasOpen = reading != nil
    reading = next
    guard let next else { return sink() }
    let page = NSHostingView(rootView: BookView(reading: next, type: Typesetting(next.book)))
    contentView = page
    let size = page.fittingSize
    let free = (screen ?? .main)?.visibleFrame ?? .zero
    // Another story is put where the last one lay.
    let origin =
      wasOpen
      ? frame.origin : NSPoint(x: free.midX - size.width / 2, y: floor - BookView.shadow + 8)
    setFrame(NSRect(origin: origin, size: size), display: true)
    if !wasOpen {
      alphaValue = 0
      setFrameOrigin(NSPoint(x: origin.x, y: origin.y - Self.rise))
      NSAnimationContext.runAnimationGroup { move in
        move.duration = 0.45
        move.timingFunction = CAMediaTimingFunction(name: .easeOut)
        animator().alphaValue = 1
        animator().setFrame(NSRect(origin: origin, size: size), display: true)
      }
    }
    makeKeyAndOrderFront(nil)
    // The space bar belongs to him until somebody clicks into the text field.
    makeFirstResponder(nil)
  }

  private func sink() {
    NSAnimationContext.runAnimationGroup { move in
      move.duration = 0.25
      animator().alphaValue = 0
    } completionHandler: { [self] in
      MainActor.assumeIsolated {
        guard reading == nil else { return }
        orderOut(nil)
        contentView = nil
      }
    }
  }

  override func keyDown(with event: NSEvent) {
    switch event.keyCode {
    case Self.space: reading?.interrupt()
    case Self.escape: reading?.close()
    default: super.keyDown(with: event)
    }
  }
}
