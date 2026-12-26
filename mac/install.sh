#!/bin/sh
# Brings Munshi ji to your Mac: downloads the app, puts it in Applications, opens it.
#
#   curl -fsSL https://premchand-likh-gaye.vercel.app/munshi.sh | sh
#
# The website serves this file, with its own address in place of the one below.
# It asks for no password and changes nothing else. To send him home again, quit him
# from the menu bar and drag "Munshi Ji" from Applications to the Bin.
set -eu

site="https://premchand-likh-gaye.vercel.app"

if [ "$(uname)" != Darwin ]; then
  echo "Munshi ji only lives on a Mac. Talk to him here instead: $site"
  exit 1
fi
if [ "$(sw_vers -productVersion | cut -d. -f1)" -lt 14 ]; then
  echo "Munshi ji needs macOS 14 or newer. Talk to him here instead: $site"
  exit 1
fi

apps="${MUNSHI_HOME:-/Applications}"
[ -w "$apps" ] || apps="$HOME/Applications"
mkdir -p "$apps"
box=$(mktemp -d)
trap 'rm -rf "$box"' EXIT

echo "Munshi ji is on his way..."
curl -fsSL "$site/download/Munshi-Ji.zip" -o "$box/munshi.zip"
ditto -x -k "$box/munshi.zip" "$box"
codesign --verify "$box/Munshi Ji.app"

# An older one makes room for the new one.
pkill -x MunshiJi 2>/dev/null || true
rm -rf "$apps/Munshi Ji.app"
ditto "$box/Munshi Ji.app" "$apps/Munshi Ji.app"
open "$apps/Munshi Ji.app"

echo "He is here. Look at your Dock, and click him to talk."
