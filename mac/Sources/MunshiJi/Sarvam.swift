import Foundation

/// The only code here that talks to Sarvam, with the visitor's own key.
struct Sarvam: Sendable {
  let key: String

  enum Trouble: Error, Equatable {
    case badKey, noCredits, busy, offline
    case refused(Int)
  }

  struct Line: Codable, Sendable, Equatable {
    let role, content: String
  }

  /// What somebody said, and in which language, if it is one of his.
  struct Heard: Sendable {
    let words: String
    let tongue: Tongue?
  }

  /// Saaras: a recording in, its words out, in the language they were said in.
  func transcribe(_ recording: URL) async throws -> Heard {
    struct Answer: Decodable {
      let transcript: String
      let language_code: String?
    }
    let edge = "munshi-\(UUID().uuidString)"
    var form = Data()
    for (name, value) in [
      ("model", "saaras:v4"), ("mode", "transcribe"), ("language_code", "unknown"),
    ] {
      form.append(
        "--\(edge)\r\nContent-Disposition: form-data; name=\"\(name)\"\r\n\r\n\(value)\r\n")
    }
    let type = recording.pathExtension == "mp3" ? "audio/mpeg" : "audio/mp4"
    form.append(
      "--\(edge)\r\nContent-Disposition: form-data; name=\"file\"; filename=\"\(recording.lastPathComponent)\"\r\nContent-Type: \(type)\r\n\r\n"
    )
    form.append(try Data(contentsOf: recording))
    form.append("\r\n--\(edge)--\r\n")
    let heard: Answer = try await post(
      "speech-to-text", form, type: "multipart/form-data; boundary=\(edge)")
    return Heard(
      words: heard.transcript.trimmingCharacters(in: .whitespacesAndNewlines),
      tongue: heard.language_code.flatMap(Tongue.init))
  }

  /// Sarvam 105B, in its conversational form. Told to be exact, it keeps closer to the text.
  func reply(to lines: [Line], exact: Bool = false) async throws -> String {
    struct Ask: Encodable {
      let model = "sarvam-105b-conversations"
      let messages: [Line]
      let temperature: Double
      let max_tokens = 520
    }
    struct Answer: Decodable {
      struct Choice: Decodable { let message: Message }
      struct Message: Decodable { let content: String? }
      let choices: [Choice]
    }
    let answer: Answer = try await post("v2/chat/completions", json: Ask(messages: lines, temperature: exact ? 0.2 : 0.6))
    return answer.choices.first?.message.content ?? ""
  }

  /// Something he may do, as 105B is told about it, and the rules for choosing it.
  struct Tools: Decodable, Sendable {
    let system: String
    let tools: [JSON]
  }

  /// What he chose to do, and with what.
  struct Call: Equatable, Sendable {
    let name: String
    var arguments: [String: JSON] = [:]

    func text(_ field: String) -> String {
      (arguments[field]?.text ?? "").trimmingCharacters(in: .whitespacesAndNewlines)
    }
    func list(_ field: String) -> [String] {
      guard case .list(let list) = arguments[field] else { return [] }
      return list.compactMap(\.text)
    }
  }

  /// Sarvam 105B as an agent: it is not told what to do, only what it could do.
  func choose(from box: Tools, note: String = "", for words: String) async throws -> [Call] {
    struct Ask: Encodable {
      let model = "sarvam-105b-conversations"
      let messages: [Line]
      let tools: [JSON]
      let tool_choice = "required"
      let temperature = 0.2
      let max_tokens = 400
    }
    struct Answer: Decodable {
      struct Choice: Decodable { let message: Message }
      struct Message: Decodable { let tool_calls: [Picked]? }
      struct Picked: Decodable { let function: Function }
      struct Function: Decodable { let name, arguments: String }
      let choices: [Choice]
    }
    let lines = [
      Line(role: "system", content: note.isEmpty ? box.system : "\(box.system)\n\(note)"),
      Line(role: "user", content: words),
    ]
    let answer: Answer = try await post(
      "v2/chat/completions", json: Ask(messages: lines, tools: box.tools))
    return (answer.choices.first?.message.tool_calls ?? []).map { picked in
      let given = try? JSONDecoder().decode(
        [String: JSON].self, from: Data(picked.function.arguments.utf8))
      return Call(name: picked.function.name, arguments: given ?? [:])
    }
  }

  /// One of several described options, or, as a "noul", a yes or no without any.
  struct Question: Codable, Sendable {
    let type, instructions: String
    var criteria: [String: String]?
  }

  /// For each question, how likely each option is. A yes or no has the one option "noul".
  typealias Odds = [String: [String: Double]]

  /// Prism: many questions about one message, answered together.
  func decide(_ state: String, _ questions: [String: Question]) async throws -> Odds {
    struct Ask: Encodable {
      let model = "sarvam-prism"
      let state: String
      let questions: [String: Question]
    }
    struct Answers: Decodable {
      struct One: Decodable {
        let probabilities: [String: Double]?
        let noul: Double?
      }
      let answers: [String: One]
    }
    let found: Answers = try await post(
      "v2/systemone", json: Ask(state: state, questions: questions))
    return found.answers.mapValues { one in
      one.probabilities ?? one.noul.map { ["noul": $0] } ?? [:]
    }
  }

  /// He is telling a story, not reading the news: an empty line is a breath to Bulbul.
  static func unhurried(_ words: String) -> String {
    words.replacing(#/([।?!.])\s+(?=\S)/#) { "\($0.output.1)\n\n" }
  }

  /// The books write ६०) for sixty rupees and २।।) for two rupees and eight annas. Bulbul reads
  /// the number and leaves out the money. Brackets that open are only brackets.
  static func priced(_ words: String) -> String {
    let annas = ["", "चार आने", "आठ आने", "बारह आने"]
    return words.replacing(#/\([^()]*\)|([0-9०-९]+)\s*(।{0,3})\s*\)(?!\s*रु)|(।{2,3})\s*\)/#) { mark in
      let (whole, number, quarters, only) = mark.output
      if let only { return annas[only.count] }
      guard let number, let quarters else { return String(whole) }
      let rupees = ["1", "१"].contains(number) ? "एक रुपया" : "\(number) रुपये"
      return quarters.isEmpty ? rupees : "\(rupees) \(annas[quarters.count])"
    }
  }

  /// Bulbul: words in, an MP3 out, in the same voice whatever the language.
  func speak(_ words: String, in tongue: Tongue = .hindi) async throws -> Data {
    struct Ask: Encodable {
      let model = "bulbul:v4-flash"
      let language_code: String
      let text: String
      let speaker = "ratan_hi_latenight_warm"
      let pace: Double
      let speech_sample_rate = 24_000
      let output_audio_codec = "mp3"
    }
    struct Spoken: Decodable { let audios: [Data] }
    let ask = Ask(
      language_code: tongue.rawValue, text: Self.unhurried(Self.priced(words)),
      pace: tongue == .hindi ? 0.78 : 0.88)
    let spoken: Spoken = try await post("text-to-speech", json: ask)
    guard let sound = spoken.audios.first else { throw Trouble.refused(502) }
    return sound
  }

  /// Asks Prism the smallest possible question, to see if the key opens the door.
  func check() async throws {
    _ = try await decide(
      "नमस्ते",
      ["hello": Question(type: "noul", instructions: "क्या यह नमस्ते है?")])
  }

  // MARK: - The post

  private func post<Answer: Decodable>(_ path: String, json: some Encodable) async throws -> Answer
  {
    try await post(path, JSONEncoder().encode(json), type: "application/json")
  }

  private func post<Answer: Decodable>(_ path: String, _ body: Data, type: String) async throws
    -> Answer
  {
    var letter = URLRequest(url: URL(string: "https://api.sarvam.ai/\(path)")!)
    letter.httpMethod = "POST"
    letter.timeoutInterval = 25
    letter.httpBody = body
    letter.setValue(type, forHTTPHeaderField: "content-type")
    letter.setValue(key, forHTTPHeaderField: "api-subscription-key")

    for attempt in 1...2 {
      let (data, status) = try await send(letter)
      if status == 200 { return try JSONDecoder().decode(Answer.self, from: data) }
      let passing = status == 429 || status >= 500
      if attempt == 1 && passing {
        try await Task.sleep(for: .milliseconds(700))
        continue
      }
      throw Self.trouble(status)
    }
    throw Trouble.busy
  }

  private func send(_ letter: URLRequest) async throws -> (Data, Int) {
    do {
      let (data, response) = try await URLSession.shared.data(for: letter)
      return (data, (response as? HTTPURLResponse)?.statusCode ?? 0)
    } catch let error as URLError where error.code != .cancelled {
      throw Trouble.offline
    }
  }

  static func trouble(_ status: Int) -> Trouble {
    switch status {
    case 401, 403: .badKey
    case 402: .noCredits
    case 429, 500...: .busy
    default: .refused(status)
    }
  }
}

extension Data {
  fileprivate mutating func append(_ text: String) { append(Data(text.utf8)) }
}

/// Anything that can be written as JSON: his tools travel from the website to 105B as
/// they are, and what he fills in comes back the same way.
enum JSON: Codable, Equatable, Sendable {
  case text(String), number(Double), flag(Bool), list([JSON]), object([String: JSON]), nothing

  init(from decoder: Decoder) throws {
    let box = try decoder.singleValueContainer()
    if box.decodeNil() {
      self = .nothing
    } else if let flag = try? box.decode(Bool.self) {
      self = .flag(flag)
    } else if let number = try? box.decode(Double.self) {
      self = .number(number)
    } else if let text = try? box.decode(String.self) {
      self = .text(text)
    } else if let list = try? box.decode([JSON].self) {
      self = .list(list)
    } else {
      self = .object(try box.decode([String: JSON].self))
    }
  }

  func encode(to encoder: Encoder) throws {
    var box = encoder.singleValueContainer()
    switch self {
    case .text(let text): try box.encode(text)
    case .number(let number): try box.encode(number)
    case .flag(let flag): try box.encode(flag)
    case .list(let list): try box.encode(list)
    case .object(let object): try box.encode(object)
    case .nothing: try box.encodeNil()
    }
  }

  /// The name of a tool.
  var name: String? {
    guard case .object(let tool) = self, case .object(let function) = tool["function"] else {
      return nil
    }
    return function["name"]?.text
  }
  var text: String? { if case .text(let text) = self { text } else { nil } }
  /// 105B sometimes writes a number as a word.
  var number: Double? { if case .number(let number) = self { number } else { text.flatMap(Double.init) } }
}
