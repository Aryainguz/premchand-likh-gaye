import AVFoundation

/// Listens until the visitor stops talking.
@MainActor
final class Ear {
  enum Outcome: Equatable {
    case heard(URL)
    case silence
  }
  enum Problem: Error { case notAllowed, noMicrophone }

  private static let longest = 30.0
  private static let speech: Float = -34
  private static let pause = 1.5
  private static let patience = 9.0

  private var recorder: AVAudioRecorder?
  private var spoke = false

  /// From 0 to 1, for the ring around the microphone.
  private(set) var level = 0.0

  /// Records until there is a pause, `stop()` is called, or nobody says anything.
  func listen() async throws -> Outcome {
    guard await AVCaptureDevice.requestAccess(for: .audio) else { throw Problem.notAllowed }
    try Task.checkCancellation()
    let file = FileManager.default.temporaryDirectory.appending(
      path: "munshi-\(UUID().uuidString).m4a")
    let recorder = try AVAudioRecorder(
      url: file,
      settings: [
        AVFormatIDKey: kAudioFormatMPEG4AAC, AVSampleRateKey: 16_000, AVNumberOfChannelsKey: 1,
      ])
    recorder.isMeteringEnabled = true
    guard recorder.record() else { throw Problem.noMicrophone }
    self.recorder = recorder
    spoke = false
    defer {
      recorder.stop()
      self.recorder = nil
      level = 0
    }

    var quietSince = 0.0
    while recorder.isRecording, recorder.currentTime < Self.longest {
      do { try await Task.sleep(for: .milliseconds(60)) } catch {
        recorder.stop()
        try? FileManager.default.removeItem(at: file)
        throw error
      }
      recorder.updateMeters()
      let loudness = recorder.averagePower(forChannel: 0)
      level = min(1, max(0, Double(loudness + 50) / 40))
      if loudness > Self.speech {
        spoke = true
        quietSince = recorder.currentTime
      }
      let quiet = recorder.currentTime - quietSince
      if spoke ? quiet > Self.pause : quiet > Self.patience { break }
    }
    if spoke { return .heard(file) }
    try? FileManager.default.removeItem(at: file)
    return .silence
  }

  /// A second click means "that is all". Even a whisper then counts as speech.
  func stop() {
    spoke = true
    recorder?.stop()
  }
}

/// Plays his voice, and tells how far his mouth is open.
@MainActor
final class Mouth {
  private var player: AVAudioPlayer?

  var open: Double {
    guard let player, player.isPlaying else { return 0 }
    player.updateMeters()
    return Self.opening(player.averagePower(forChannel: 0))
  }

  static func opening(_ decibels: Float) -> Double {
    min(1, max(0, Double(decibels + 38) / 26))
  }

  /// Returns when the line is over. If somebody cuts him off it throws, so that whoever
  /// asked for the line does not go on to the next one.
  func say(_ sound: Data) async throws {
    try Task.checkCancellation()
    let player = try AVAudioPlayer(data: sound)
    player.isMeteringEnabled = true
    self.player = player
    player.play()
    while player.isPlaying { try await Task.sleep(for: .milliseconds(80)) }
    try Task.checkCancellation()
  }

  func hush() {
    player?.stop()
    player = nil
  }
}
