import SwiftUI

enum Paper {
  static let ink = Color(red: 0.106, green: 0.086, blue: 0.314)
  static let sheet = Color(red: 1, green: 0.98, blue: 0.94)
  static let pink = Color(red: 0.878, green: 0.212, blue: 0.478)
  static let leaf = Color(red: 0.122, green: 0.42, blue: 0.247)
  static let gold = Color(red: 1, green: 0.761, blue: 0.227)

  static func hand(_ size: Double) -> Font { .custom("Kalam-Regular", size: size) }
}

/// His words on a slip of paper, with a corner that points at him.
struct Bubble: View {
  static let width = 312.0
  @Bindable var talk: Conversation
  /// Where he stands, from the bubble's left edge.
  var tail: Double

  var body: some View {
    VStack(spacing: 0) {
      if let page = talk.page {
        content(page)
          .frame(maxWidth: .infinity, alignment: .leading)
          .padding(.init(top: 15, leading: 18, bottom: 15, trailing: 18))
          .background(Paper.sheet, in: .rect(cornerRadius: 14))
          .overlay(alignment: .topTrailing) { closeButton }
        Tail()
          .fill(Paper.sheet)
          .frame(width: 24, height: 13)
          .offset(x: tail - Self.width / 2)
      }
    }
    .frame(width: Self.width)
    .fixedSize(horizontal: false, vertical: true)
    .compositingGroup()
    .shadow(color: .black.opacity(0.28), radius: 9, y: 4)
    .padding(16)
    .foregroundStyle(Paper.ink)
    .environment(\.colorScheme, .light)
    .environment(
      \.openURL,
      OpenURLAction { _ in
        // A story is about to open, so he makes room for it. The key form waits.
        if talk.page != .needsKey { talk.close() }
        return .systemAction
      })
  }

  @ViewBuilder
  private func content(_ page: Conversation.Page) -> some View {
    VStack(alignment: .leading, spacing: 9) {
      switch page {
      case .quote(let quote):
        words(quote.hi, quote.en)
        if let story = Library.story(quote.story) {
          StoryLink(story: story, label: "From \(story.name), \(String(story.year))")
        }
      case .asking(let story):
        words(story.recall.hi, story.recall.en)
        StoryLink(story: story, label: "I forgot. Show me \(story.name)")
        WriteBack(talk: talk, hint: "Click him to answer, or type")
      case .checking(let note):
        words(note.question, note.english)
        WriteBack(talk: talk, hint: "Click him to answer, or type")
      case .returning(let left, let book):
        let page = book.sentences[min(left.sentence, book.sentences.count - 1)].page
        words(
          "\(book.title) में हम पृष्ठ \(page) पर रुके थे। आगे पढ़ें?",
          "We stopped on page \(page) of \(book.name). Shall we read on?")
        HStack {
          Pill(label: "Read on", isMain: true) { talk.open(book, from: left.sentence) }
          Pill(label: "Not today") { talk.close() }
        }
      case .needsKey:
        KeyForm(talk: talk)
      case .listening:
        Listening(talk: talk)
      case .thinking:
        Text("Munshi ji is thinking…").font(.system(size: 14, weight: .medium))
      case .answer(let answer, let day, let hint):
        words(answer.hindi, answer.english)
        if let story = hint.story, hint.verdict?.knows == true { remembered(story) }
        if let promise = talk.promise { Promise(note: promise) }
        if let (left, book) = talk.left {
          Pill(label: "Read on in \(book.name)", isMain: true) { talk.open(book, from: left.sentence) }
        }
        if let story = hint.story {
          if let book = Shelf.book(of: story) {
            Pill(label: "Read \(story.name) with me", isMain: true) { talk.open(book) }
          }
          StoryLink(story: story, label: "Watch the reel")
        }
        if hint.happened { PaperLink(label: "Make a reel of my day", to: Library.reel(of: day)) }
        WriteBack(talk: talk, hint: "Click him to talk, or type")
      case .helpline:
        words(
          "आप अकेले नहीं हैं। अभी किसी से बात कीजिए।", "You are not alone. Please talk to someone right now.")
        Text(
          "**Tele-MANAS: 14416.** Free, day and night, in your language. If your life is in danger, call **112**."
        )
        .font(.system(size: 13.5))
        .textSelection(.enabled)
      case .trouble(let what):
        Text(what).font(.system(size: 14, weight: .medium)).padding(.trailing, 14)
        WriteBack(talk: talk, hint: "Or type to him")
      }
    }
  }

  private func remembered(_ story: Story) -> some View {
    let times = talk.memory.stories.first { $0.story == story.id }?.right ?? 0
    let label =
      times < Memory.pauses.count
      ? "You remember! I will ask again in \(Memory.pauses[times]) days."
      : "You remember! This story is yours now."
    return Text(label).font(.system(size: 13, weight: .semibold))
      .foregroundStyle(Paper.leaf)
  }

  private func words(_ hindi: String, _ english: String) -> some View {
    // A whole story in large letters would be taller than a small screen.
    let long = hindi.count > 200
    return VStack(alignment: .leading, spacing: 5) {
      Text(hindi).font(Paper.hand(long ? 15.5 : 18.5)).lineSpacing(long ? 0 : 1)
        .padding(.trailing, 12)
      if !english.isEmpty {
        Text(english).font(.system(size: long ? 12 : 13)).foregroundStyle(Paper.ink.opacity(0.72))
      }
    }
    .textSelection(.enabled)
  }

  private var closeButton: some View {
    Button {
      talk.close()
    } label: {
      Image(systemName: "xmark").font(.system(size: 9, weight: .bold)).padding(9)
    }
    .buttonStyle(.plain)
    .opacity(0.45)
    .accessibilityLabel("Close")
  }
}

private struct Tail: Shape {
  func path(in box: CGRect) -> Path {
    Path { path in
      path.move(to: .zero)
      path.addLine(to: CGPoint(x: box.maxX, y: 0))
      path.addLine(to: CGPoint(x: box.midX, y: box.maxY))
    }
  }
}

private struct StoryLink: View {
  let story: Story
  let label: String
  var body: some View { PaperLink(label: label, to: story.page) }
}

private struct PaperLink: View {
  let label: String
  let to: URL
  var body: some View {
    Link(destination: to) {
      Text(label).font(.system(size: 13, weight: .semibold)).underline()
    }
    .foregroundStyle(Paper.pink)
  }
}

private struct Listening: View {
  let talk: Conversation
  var body: some View {
    HStack(spacing: 11) {
      Image(systemName: "mic.fill")
        .font(.system(size: 15))
        .frame(width: 34, height: 34)
        .background(Paper.gold, in: .circle)
        .background(
          Circle().fill(Paper.gold.opacity(0.35)).scaleEffect(1 + talk.level * 0.5))
      VStack(alignment: .leading, spacing: 1) {
        Text("Tell me about your day").font(.system(size: 14.5, weight: .semibold))
        Text("Any Indian language, or English").font(.system(size: 12)).opacity(0.7)
      }
    }
    .animation(.easeOut(duration: 0.1), value: talk.level)
    WriteBack(talk: talk, hint: "Or type here")
  }
}

private struct WriteBack: View {
  let talk: Conversation
  let hint: String
  @State private var text = ""

  var body: some View {
    TextField(hint, text: $text)
      .textFieldStyle(.plain)
      .font(.system(size: 13.5))
      .padding(.init(top: 7, leading: 10, bottom: 7, trailing: 10))
      .background(Paper.ink.opacity(0.07), in: .rect(cornerRadius: 8))
      .onSubmit {
        talk.send(text)
        text = ""
      }
  }
}

private struct KeyForm: View {
  let talk: Conversation
  @State private var key = ""

  var body: some View {
    Text("Let us talk").font(.system(size: 16, weight: .bold))
    Text(
      "I hear and speak through Sarvam AI, with your own key. New accounts get free credits, and a chat costs less than a rupee."
    )
    .font(.system(size: 13))
    .fixedSize(horizontal: false, vertical: true)
    SecureField("Paste your Sarvam API key", text: $key)
      .textFieldStyle(.plain)
      .font(.system(size: 13.5))
      .padding(.init(top: 7, leading: 10, bottom: 7, trailing: 10))
      .background(Paper.ink.opacity(0.07), in: .rect(cornerRadius: 8))
      .onSubmit { talk.use(key: key) }
    if let problem = talk.keyProblem {
      Text(problem).font(.system(size: 12.5, weight: .medium)).foregroundStyle(Paper.pink)
    }
    HStack {
      Button {
        talk.use(key: key)
      } label: {
        Text(talk.checkingKey ? "Checking…" : "Start talking")
          .font(.system(size: 13, weight: .bold))
          .padding(.init(top: 7, leading: 13, bottom: 7, trailing: 13))
          .foregroundStyle(.white)
          .background(Paper.pink, in: .rect(cornerRadius: 8))
      }
      .buttonStyle(.plain)
      .disabled(key.isEmpty || talk.checkingKey)
      Spacer()
      Link("Get a key", destination: URL(string: "https://dashboard.sarvam.ai")!)
        .font(.system(size: 13, weight: .semibold))
        .foregroundStyle(Paper.pink)
    }
    Text("The key stays in this Mac’s Keychain, and goes only to Sarvam.")
      .font(.system(size: 11.5)).opacity(0.65)
  }
}
