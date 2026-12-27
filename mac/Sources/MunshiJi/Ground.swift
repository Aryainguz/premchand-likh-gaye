import AppKit

/// Something he can walk on, in screen coordinates that count up from the bottom.
struct Ground: Equatable {
  enum Kind: Equatable {
    case dock
    case window(CGWindowID)
    /// The upper edge of the book he reads from.
    case book
  }
  let kind: Kind
  /// Where the middle of his feet may be.
  var left, right: Double
  var top: Double

  func nearest(to x: Double) -> Double { min(max(x, left), right) }
}

@MainActor
enum Surroundings {
  /// How far his feet stay from an edge.
  static let margin = 34.0

  /// The screen with the Dock on it, or the main one if the Dock is hidden or at a side.
  private static var stage: NSScreen? {
    NSScreen.screens.first { $0.visibleFrame.minY > $0.frame.minY + 8 } ?? NSScreen.screens.first
  }

  /// The top of the Dock. Without one, the bottom of the screen.
  static func dock() -> Ground {
    guard let stage else { return Ground(kind: .dock, left: 0, right: 0, top: 0) }
    let (screen, free) = (stage.frame, stage.visibleFrame)
    let hasDock = free.minY > screen.minY + 8
    let width = hasDock ? min(dockWidth(), free.width) : free.width
    return Ground(
      kind: .dock,
      left: screen.midX - width / 2 + margin,
      right: screen.midX + width / 2 - margin,
      top: free.minY)
  }

  /// macOS does not tell how wide the Dock is, so this counts what must be in it.
  private static func dockWidth() -> Double {
    let settings = UserDefaults(suiteName: "com.apple.dock")
    let count = { (key: String) in settings?.array(forKey: key)?.count ?? 0 }
    let kept = Set(
      (settings?.array(forKey: "persistent-apps") as? [[String: Any]] ?? []).compactMap {
        ($0["tile-data"] as? [String: Any])?["bundle-identifier"] as? String
      })
    let alsoOpen = NSWorkspace.shared.runningApplications.filter {
      $0.activationPolicy == .regular && $0.bundleIdentifier != "com.apple.finder"
        && !kept.contains($0.bundleIdentifier ?? "")
    }
    let finderAndBin = 2
    let tiles =
      count("persistent-apps") + count("persistent-others") + alsoOpen.count + finderAndBin
    let size = settings?.object(forKey: "tilesize") as? Double ?? 48
    return Double(tiles) * size * 1.12
  }

  /// The top edge of the window in front, if there is room for him above it.
  static func frontWindow() -> Ground? {
    guard let stage, let menuScreen = NSScreen.screens.first,
      let list = CGWindowListCopyWindowInfo(
        [.optionOnScreenOnly, .excludeDesktopElements], kCGNullWindowID) as? [[CFString: Any]]
    else { return nil }
    let front = list.first {
      $0[kCGWindowLayer] as? Int == 0
        && $0[kCGWindowOwnerPID] as? pid_t != ProcessInfo.processInfo.processIdentifier
        && ($0[kCGWindowAlpha] as? Double ?? 1) > 0
    }
    guard let front, let id = front[kCGWindowNumber] as? CGWindowID,
      let box = front[kCGWindowBounds] as? NSDictionary,
      let frame = CGRect(dictionaryRepresentation: box)
    else { return nil }
    return ledge(
      of: frame, id: id, menuScreenHeight: menuScreen.frame.height, free: stage.visibleFrame)
  }

  /// `frame` counts down from the top of the menu bar's screen, as windows do.
  static func ledge(
    of frame: CGRect, id: CGWindowID, menuScreenHeight: Double, free: CGRect
  ) -> Ground? {
    let top = menuScreenHeight - frame.minY
    let left = max(frame.minX, free.minX) + margin
    let right = min(frame.maxX, free.maxX) - margin
    let fits = top + Flipbook.size.height * 0.9 <= free.maxY && top > free.minY + 120
    guard fits, right - left > 160 else { return nil }
    return Ground(kind: .window(id), left: left, right: right, top: top)
  }
}
