// swift-tools-version: 6.0
import PackageDescription

let package = Package(
  name: "MunshiJi",
  platforms: [.macOS(.v14)],
  targets: [
    .executableTarget(name: "MunshiJi", resources: [.process("Resources")]),
    .testTarget(name: "MunshiJiTests", dependencies: ["MunshiJi"]),
  ]
)
