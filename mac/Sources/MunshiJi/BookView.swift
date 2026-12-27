import SwiftUI

/// The open book: two leaves in a cardboard cover, and under them what the reader can do.
struct BookView: View {
  static let leaf = CGSize(width: 366, height: 438)
  static let shadow = 18.0
  let reading: Reading
  let type: Typesetting

  private var isOnTheLeft: Bool { type.leaf(of: reading.now.lowerBound).isMultiple(of: 2) }

  var body: some View {
    VStack(spacing: 0) {
      Spread(type: type, open: type.leaf(of: reading.now.lowerBound) / 2, lit: reading.now) {
        reading.read(from: $0)
      }
      // His note lies on the other leaf, so the line it is about stays in sight.
      .overlay(alignment: isOnTheLeft ? .bottomTrailing : .bottomLeading) {
        Slip(reading: reading)
          .frame(width: Self.leaf.width - 30)
          .padding(.init(top: 0, leading: 15, bottom: 44, trailing: 15))
      }
      Controls(reading: reading)
    }
    .padding(.init(top: 11, leading: 11, bottom: 0, trailing: 11))
    .background(Paper.ink, in: .rect(cornerRadius: 12))
    .overlay(alignment: .topTrailing) { closeButton }
    .compositingGroup()
    .shadow(color: .black.opacity(0.35), radius: 12, y: 6)
    .padding(Self.shadow)
    .foregroundStyle(Paper.ink)
    .environment(\.colorScheme, .light)
  }

  private var closeButton: some View {
    Button { reading.close() } label: {
      Image(systemName: "xmark").font(.system(size: 10, weight: .bold))
        .frame(width: 26, height: 26)
        .contentShape(.rect)
    }
    .buttonStyle(.plain)
    .opacity(0.5)
    .padding(16)
    .help("Close the book. I keep the page.")
    .accessibilityLabel("Close the book")
  }
}

// MARK: - The leaves

/// Two leaves side by side. When he reads past the second one, it turns.
private struct Spread: View {
  let type: Typesetting
  let open: Int
  let lit: ClosedRange<Int>
  let onPick: (Int) -> Void
  /// The spread that lay open before, while a leaf turns.
  @State private var before: Int?
  @State private var turned = 1.0
  @Environment(\.accessibilityReduceMotion) private var isCalm

  var body: some View {
    Turning(
      type: type, from: before ?? open, to: open, lit: lit, onPick: onPick,
      turned: before == nil ? 1 : turned
    )
    .onChange(of: open) { old, _ in
      guard !isCalm else { return }
      (before, turned) = (old, 0)
      withAnimation(.easeInOut(duration: 0.75)) { turned = 1 } completion: { before = nil }
    }
  }
}

private struct Turning: View, Animatable {
  let type: Typesetting
  let from, to: Int
  let lit: ClosedRange<Int>
  let onPick: (Int) -> Void
  var turned: Double

  nonisolated var animatableData: Double {
    get { turned }
    set { turned = newValue }
  }

  var body: some View {
    let (lower, upper) = (min(from, to), max(from, to))
    // How far the leaf has come from the right side to the left one.
    let way = to >= from ? turned : 1 - turned
    HStack(spacing: 0) {
      leaf(lower * 2)
      leaf(upper * 2 + 1)
    }
    .overlay(alignment: way < 0.5 ? .trailing : .leading) {
      if from != to, way > 0, way < 1 {
        leaf(way < 0.5 ? lower * 2 + 1 : upper * 2)
          .rotation3DEffect(
            .degrees(way < 0.5 ? -180 * way : 180 * (1 - way)), axis: (x: 0, y: 1, z: 0),
            anchor: way < 0.5 ? .leading : .trailing, perspective: 0.35)
      }
    }
  }

  private func leaf(_ number: Int) -> some View {
    Leaf(type: type, number: number, lit: lit, onPick: onPick)
  }
}

private struct Leaf: View {
  let type: Typesetting
  let number: Int
  let lit: ClosedRange<Int>
  let onPick: (Int) -> Void

  private var isLeft: Bool { number.isMultiple(of: 2) }

  var body: some View {
    VStack(spacing: 10) {
      Canvas { canvas, size in
        canvas.withCGContext { context in
          context.translateBy(x: 0, y: size.height)
          context.scaleBy(x: 1, y: -1)
          type.draw(number, lit: lit, in: context)
        }
      }
      .frame(width: Typesetting.size.width, height: Typesetting.size.height)
      .contentShape(.rect)
      .onTapGesture { point in type.sentence(at: point, on: number).map(onPick) }
      .help("Click a line to hear it from there")
      .accessibilityLabel(type.leaves.indices.contains(number) ? "Page \(number + 1)" : "")
      Text(footer).font(.system(size: 11)).foregroundStyle(Paper.ink.opacity(0.62))
        .frame(maxWidth: .infinity, alignment: isLeft ? .leading : .trailing)
        .frame(width: Typesetting.size.width)
    }
    .frame(width: BookView.leaf.width, height: BookView.leaf.height)
    .background {
      Paper.sheet
        .overlay(
          LinearGradient(
            colors: [Paper.ink.opacity(0.16), .clear],
            startPoint: isLeft ? .trailing : .leading,
            endPoint: isLeft ? .init(x: 0.86, y: 0.5) : .init(x: 0.14, y: 0.5)))
    }
    .clipShape(
      .rect(
        topLeadingRadius: isLeft ? 6 : 0, bottomLeadingRadius: isLeft ? 6 : 0,
        bottomTrailingRadius: isLeft ? 0 : 6, topTrailingRadius: isLeft ? 0 : 6))
  }

  private var footer: String {
    guard let page = type.printedPage(on: number) else { return "" }
    return isLeft ? "\(type.book.edition), page \(page)" : "Page \(page)"
  }
}

// MARK: - What he says beside the page

private struct Slip: View {
  let reading: Reading

  var body: some View {
    if isWorthShowing {
      VStack(alignment: .leading, spacing: 8) { content }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(16)
        .background {
          RoundedRectangle(cornerRadius: 10).fill(.white)
            .shadow(color: Paper.ink.opacity(0.3), radius: 8, y: 3)
        }
        .rotationEffect(.degrees(-0.8))
    }
  }

  private var isWorthShowing: Bool {
    reading.trouble != nil || ![.reading, .paused].contains(reading.state)
  }

  @ViewBuilder private var content: some View {
    if let trouble = reading.trouble {
      Text(trouble).font(.system(size: 13.5, weight: .medium))
    } else {
      switch reading.state {
      case .opening:
        if let opening = reading.opening {
          Text(opening.hindi).font(Paper.hand(17))
          Text(opening.english).font(.system(size: 12.5)).opacity(0.72)
        }
        if let promise = reading.promise { Promise(note: promise) }
      case .listening:
        Label("Ask me, in any language", systemImage: "mic.fill")
          .font(.system(size: 14.5, weight: .semibold))
        Level(value: reading.level)
      case .thinking:
        question
        Text("Munshi ji is thinking…").font(.system(size: 13.5, weight: .medium))
      case .explaining:
        question
        Text(reading.aside?.answer ?? "").font(.system(size: 15)).lineSpacing(3)
          .textSelection(.enabled)
      case .offering:
        Text("That was the page I wanted you to hear.").font(.system(size: 14.5, weight: .semibold))
        HStack {
          Pill(label: "From the beginning", isMain: true) { reading.startOver() }
          Pill(label: "Read on") { reading.read(from: reading.now.upperBound + 1) }
        }
      case .finished:
        Text("समाप्त").font(Paper.hand(22))
        Text("You have heard all of \(reading.book.name).")
          .font(.system(size: 14, weight: .semibold))
        if Shelf.story(of: reading.book) != nil {
          Text("Tomorrow I will ask you what stayed with you.").font(.system(size: 13)).opacity(0.75)
        }
        Pill(label: "Close the book", isMain: true) { reading.close() }
      case .reading, .paused: EmptyView()
      }
    }
  }

  @ViewBuilder private var question: some View {
    if let asked = reading.aside?.question {
      Text(asked).font(.system(size: 12.5, weight: .medium)).opacity(0.62)
    }
  }
}

/// He tells right away that he keeps something in mind, and until when.
struct Promise: View {
  let note: Diary.Note
  var body: some View {
    Text("I will ask you \(note.when): \(note.english.isEmpty ? note.question : note.english)")
      .font(.system(size: 12.5, weight: .semibold)).foregroundStyle(Paper.leaf)
  }
}

private struct Level: View {
  let value: Double
  var body: some View {
    Capsule().fill(Paper.ink.opacity(0.1)).frame(height: 6)
      .overlay(alignment: .leading) {
        Capsule().fill(Paper.pink).frame(maxWidth: .infinity).scaleEffect(
          x: max(0.03, value), anchor: .leading)
      }
      .animation(.easeOut(duration: 0.1), value: value)
      .accessibilityHidden(true)
  }
}

struct Pill: View {
  let label: String
  var isMain = false
  let action: () -> Void

  var body: some View {
    Button(action: action) {
      Text(label).font(.system(size: 13, weight: .bold))
        .padding(.init(top: 7, leading: 12, bottom: 7, trailing: 12))
        .foregroundStyle(isMain ? .white : Paper.ink)
        .background(isMain ? Paper.pink : Paper.ink.opacity(0.09), in: .rect(cornerRadius: 8))
        .contentShape(.rect)
    }
    .buttonStyle(.plain)
  }
}

// MARK: - What the reader can do

private struct Controls: View {
  @Bindable var reading: Reading
  @State private var text = ""

  private var isReading: Bool { [.reading, .opening, .explaining].contains(reading.state) }

  var body: some View {
    HStack(spacing: 9) {
      round(isReading ? "pause.fill" : "play.fill", isReading ? "Pause" : "Read on") {
        isReading ? reading.pause() : reading.read()
      }
      round(
        "mic.fill", "Stop him and ask (space bar)", isLit: reading.state == .listening
      ) { reading.interrupt() }
      TextField(
        "", text: $text,
        prompt: Text("Ask about a word, a person, anything").foregroundStyle(.white.opacity(0.6))
      )
      .textFieldStyle(.plain)
      .font(.system(size: 13.5))
      .padding(.init(top: 8, leading: 11, bottom: 8, trailing: 11))
      .background(.white.opacity(0.13), in: .rect(cornerRadius: 8))
      .onSubmit {
        reading.ask(text)
        text = ""
      }
      Button("Explain this page") { reading.explainPage() }
        .buttonStyle(.plain)
        .font(.system(size: 13, weight: .bold))
        .foregroundStyle(Paper.gold)
      Menu {
        Picker("Language", selection: $reading.tongue) {
          ForEach(Tongue.allCases, id: \.self) { Text($0.ownName).tag($0) }
        }
        .pickerStyle(.inline)
        .labelsHidden()
      } label: {
        Text("in \(reading.tongue.ownName)").font(.system(size: 13, weight: .semibold))
      }
      .menuStyle(.borderlessButton)
      .fixedSize()
      .tint(.white)
      .help("The language he explains in")
    }
    .foregroundStyle(.white)
    .padding(.init(top: 10, leading: 4, bottom: 11, trailing: 4))
    .frame(width: BookView.leaf.width * 2)
    .environment(\.colorScheme, .dark)
  }

  private func round(
    _ picture: String, _ label: String, isLit: Bool = false, action: @escaping () -> Void
  ) -> some View {
    Button(action: action) {
      Image(systemName: picture).font(.system(size: 14, weight: .bold))
        .frame(width: 34, height: 34)
        .foregroundStyle(Paper.ink)
        .background(isLit ? Paper.pink : Paper.gold, in: .circle)
        .contentShape(.circle)
    }
    .buttonStyle(.plain)
    .help(label)
    .accessibilityLabel(label)
  }
}
