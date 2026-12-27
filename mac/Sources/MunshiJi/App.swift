import AppKit
import CoreText

@main
@MainActor
final class App: NSObject, NSApplicationDelegate {
  /// Minutes between two quotes. Zero is never.
  private static let paces = [("Often", 5), ("Now and then", 20), ("Never", 0)]

  private var munshi: Munshi!
  private var item: NSStatusItem!
  private var quietSince = Date()

  static func main() {
    let app = NSApplication.shared
    let delegate = App()
    app.delegate = delegate
    app.setActivationPolicy(.accessory)
    app.run()
  }

  func applicationDidFinishLaunching(_ notice: Notification) {
    let font = Library.url("Kalam-Regular", "ttf") as CFURL
    CTFontManagerRegisterFontsForURL(font, .process, nil)
    UserDefaults.standard.register(defaults: ["minutes": 20])

    munshi = Munshi()
    munshi.arrive()
    item = NSStatusBar.system.statusItem(withLength: NSStatusItem.squareLength)
    let face = NSImage(contentsOf: Library.url("menu", "png"))
    face?.size = NSSize(width: 20, height: 20)
    item.button?.image = face
    item.button?.setAccessibilityLabel("Munshi ji")
    let menu = NSMenu()
    menu.delegate = self
    item.menu = menu
    NSApp.mainMenu = editing()

    Task {
      try? await Task.sleep(for: .seconds(8))
      if munshi.talk.page == nil { comeBackOrQuote() }
      while true {
        try? await Task.sleep(for: .seconds(20))
        quoteIfDue()
      }
    }
  }

  private func quoteIfDue() {
    let minutes = UserDefaults.standard.integer(forKey: "minutes")
    let due = quietSince.addingTimeInterval(Double(minutes) * 60) < .now
    if minutes > 0, due, munshi.isFree { comeBackOrQuote() }
  }

  /// A story he told on another day comes before a line.
  private func comeBackOrQuote() {
    if UserDefaults.standard.integer(forKey: "minutes") > 0, munshi.talk.askIfDue() {
      quietSince = .now
    } else {
      quote()
    }
  }

  /// Copy and paste need a menu to live in, even one that is never seen.
  private func editing() -> NSMenu {
    let edit = NSMenu(title: "Edit")
    edit.addItem(withTitle: "Cut", action: #selector(NSText.cut), keyEquivalent: "x")
    edit.addItem(withTitle: "Copy", action: #selector(NSText.copy), keyEquivalent: "c")
    edit.addItem(withTitle: "Paste", action: #selector(NSText.paste), keyEquivalent: "v")
    edit.addItem(withTitle: "Select All", action: #selector(NSText.selectAll), keyEquivalent: "a")
    let holder = NSMenuItem()
    holder.submenu = edit
    let main = NSMenu()
    main.addItem(holder)
    return main
  }

  @objc private func quote() {
    quietSince = .now
    munshi.talk.quote()
  }
  @objc private func askNow() {
    quietSince = .now
    munshi.talk.askNow()
  }
  @objc private func talk() { munshi.talk.listen() }
  @objc private func stroll() { munshi.strolls.toggle() }
  @objc private func pace(_ chosen: NSMenuItem) {
    UserDefaults.standard.set(chosen.tag, forKey: "minutes")
  }
  @objc private func changeKey() {
    if Keychain.key == nil { munshi.talk.askForKey() } else { munshi.talk.forgetKey() }
  }
  @objc private func openSite() { NSWorkspace.shared.open(Library.site) }
}

extension App: NSMenuDelegate {
  func menuNeedsUpdate(_ menu: NSMenu) {
    menu.removeAllItems()
    func add(_ title: String, _ action: Selector, to menu: NSMenu, on: Bool = false) -> NSMenuItem {
      let item = menu.addItem(withTitle: title, action: action, keyEquivalent: "")
      item.target = self
      item.state = on ? .on : .off
      return item
    }
    _ = add("Talk to Munshi ji", #selector(talk), to: menu)
    _ = add("Say a line", #selector(quote), to: menu)
    let memory = munshi.talk.memory
    if !memory.stories.isEmpty {
      _ = add("Skip to tomorrow: ask me about a story", #selector(askNow), to: menu)
      let kept = "You remember \(memory.remembered) of \(Library.stories.count) stories"
      menu.addItem(withTitle: kept, action: nil, keyEquivalent: "").isEnabled = false
    }
    menu.addItem(.separator())
    _ = add("Walk around", #selector(stroll), to: menu, on: munshi.strolls)
    let often = NSMenu()
    for (name, minutes) in Self.paces {
      let isOn = UserDefaults.standard.integer(forKey: "minutes") == minutes
      add(name, #selector(pace), to: often, on: isOn).tag = minutes
    }
    menu.addItem(withTitle: "Share lines", action: nil, keyEquivalent: "").submenu = often
    _ = add(
      Keychain.key == nil ? "Add Sarvam key…" : "Remove Sarvam key…", #selector(changeKey), to: menu
    )
    menu.addItem(.separator())
    _ = add("Stories and reels", #selector(openSite), to: menu)
    menu.addItem(withTitle: "Quit", action: #selector(NSApplication.terminate), keyEquivalent: "q")
  }
}
