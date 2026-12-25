import Foundation
import Security

/// The visitor's own Sarvam key. It is kept by macOS, never in a file of ours.
enum Keychain {
  private static var place: [CFString: Any] {
    [
      kSecClass: kSecClassGenericPassword,
      kSecAttrService: "com.aryainguz.munshiji",
      kSecAttrAccount: "sarvam-api-key",
    ]
  }

  static var key: String? {
    var found: CFTypeRef?
    let query = place.merging([kSecReturnData: true]) { $1 }
    guard SecItemCopyMatching(query as CFDictionary, &found) == errSecSuccess,
      let data = found as? Data
    else { return nil }
    return String(data: data, encoding: .utf8)
  }

  @discardableResult
  static func save(_ key: String) -> Bool {
    forget()
    let item = place.merging([kSecValueData: Data(key.utf8)]) { $1 }
    return SecItemAdd(item as CFDictionary, nil) == errSecSuccess
  }

  static func forget() { SecItemDelete(place as CFDictionary) }
}
