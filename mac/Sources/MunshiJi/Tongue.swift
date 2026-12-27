import Foundation

/// The languages he can explain a page in, all in his own voice.
enum Tongue: String, CaseIterable, Codable, Sendable {
  case english = "en-IN"
  case hindi = "hi-IN"
  case bengali = "bn-IN"
  case tamil = "ta-IN"
  case telugu = "te-IN"
  case marathi = "mr-IN"
  case gujarati = "gu-IN"
  case kannada = "kn-IN"
  case malayalam = "ml-IN"
  case punjabi = "pa-IN"
  case odia = "od-IN"

  /// For 105B.
  var name: String {
    switch self {
    case .english: "English"
    case .hindi: "Hindi"
    case .bengali: "Bengali"
    case .tamil: "Tamil"
    case .telugu: "Telugu"
    case .marathi: "Marathi"
    case .gujarati: "Gujarati"
    case .kannada: "Kannada"
    case .malayalam: "Malayalam"
    case .punjabi: "Punjabi"
    case .odia: "Odia"
    }
  }

  /// For whoever speaks it.
  var ownName: String {
    switch self {
    case .english: "English"
    case .hindi: "हिंदी"
    case .bengali: "বাংলা"
    case .tamil: "தமிழ்"
    case .telugu: "తెలుగు"
    case .marathi: "मराठी"
    case .gujarati: "ગુજરાતી"
    case .kannada: "ಕನ್ನಡ"
    case .malayalam: "മലയാളം"
    case .punjabi: "ਪੰਜਾਬੀ"
    case .odia: "ଓଡ଼ିଆ"
    }
  }

  private var letters: ClosedRange<UInt32> {
    switch self {
    case .english: 0x41...0x7A
    case .hindi, .marathi: 0x0900...0x097F
    case .bengali: 0x0980...0x09FF
    case .punjabi: 0x0A00...0x0A7F
    case .gujarati: 0x0A80...0x0AFF
    case .odia: 0x0B00...0x0B7F
    case .tamil: 0x0B80...0x0BFF
    case .telugu: 0x0C00...0x0C7F
    case .kannada: 0x0C80...0x0CFF
    case .malayalam: 0x0D00...0x0D7F
    }
  }

  /// The language somebody writes in, by their letters. Marathi and Hindi share theirs, so
  /// `usual` decides between the two.
  static func of(_ words: String, usual: Tongue) -> Tongue {
    let count = { (tongue: Tongue) in
      words.unicodeScalars.count { $0.properties.isAlphabetic && tongue.letters.contains($0.value) }
    }
    let first = usual == .marathi ? [Tongue.marathi] : []
    let likely = (first + allCases).max { count($0) < count($1) }
    guard let likely, count(likely) > 0 else { return usual }
    return count(usual) == count(likely) ? usual : likely
  }
}
