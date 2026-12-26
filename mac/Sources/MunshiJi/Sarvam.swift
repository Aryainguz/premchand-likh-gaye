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

  /// Saaras: a recording in, its words out, in the language they were said in.
  func transcribe(_ recording: URL) async throws -> String {
    struct Heard: Decodable { let transcript: String }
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
    let heard: Heard = try await post(
      "speech-to-text", form, type: "multipart/form-data; boundary=\(edge)")
    return heard.transcript.trimmingCharacters(in: .whitespacesAndNewlines)
  }

  /// Sarvam 105B, in its conversational form.
  func reply(to lines: [Line]) async throws -> String {
    struct Ask: Encodable {
      let model = "sarvam-105b-conversations"
      let messages: [Line]
      let temperature = 0.6
      let max_tokens = 520
    }
    struct Answer: Decodable {
      struct Choice: Decodable { let message: Message }
      struct Message: Decodable { let content: String? }
      let choices: [Choice]
    }
    let answer: Answer = try await post("v2/chat/completions", json: Ask(messages: lines))
    return answer.choices.first?.message.content ?? ""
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

  /// Bulbul: Hindi in, an MP3 out.
  /// He is telling a story, not reading the news: an empty line is a breath to Bulbul.
  static func unhurried(_ hindi: String) -> String {
    hindi.replacing(#/([।?!])\s+(?=\S)/#) { "\($0.output.1)\n\n" }
  }

  func speak(_ hindi: String) async throws -> Data {
    struct Ask: Encodable {
      let model = "bulbul:v4-flash"
      let language_code = "hi-IN"
      let text: String
      let speaker = "ratan_hi_latenight_warm"
      let pace = 0.78
      let speech_sample_rate = 24_000
      let output_audio_codec = "mp3"
    }
    struct Spoken: Decodable { let audios: [Data] }
    let spoken: Spoken = try await post("text-to-speech", json: Ask(text: Self.unhurried(hindi)))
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
