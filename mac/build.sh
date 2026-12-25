#!/bin/sh
# Builds "Munshi Ji.app" and a zip of it in mac/dist. It is signed for this Mac only
# ("ad hoc"), so a downloaded copy has to be allowed once in System Settings.
set -e
cd "$(dirname "$0")"

swift build -c release --arch arm64 --arch x86_64
built=$(swift build -c release --arch arm64 --arch x86_64 --show-bin-path)

app="dist/Munshi Ji.app"
rm -rf dist
mkdir -p "$app/Contents/MacOS" "$app/Contents/Resources"
cp "$built/MunshiJi" "$app/Contents/MacOS/"
cp Info.plist "$app/Contents/"
cp Sources/MunshiJi/Resources/* "$app/Contents/Resources/"
rm "$app/Contents/Resources/icon.png"

icons=$(mktemp -d)/icon.iconset
mkdir "$icons"
for side in 16 32 128 256 512; do
  sips -z $side $side Sources/MunshiJi/Resources/icon.png --out "$icons/icon_${side}x${side}.png" >/dev/null
  double=$((side * 2))
  sips -z $double $double Sources/MunshiJi/Resources/icon.png --out "$icons/icon_${side}x${side}@2x.png" >/dev/null
done
iconutil -c icns "$icons" -o "$app/Contents/Resources/icon.icns"

codesign --force --sign - "$app"
ditto -c -k --keepParent "$app" "dist/Munshi-Ji.zip"
echo "Made mac/$app"
