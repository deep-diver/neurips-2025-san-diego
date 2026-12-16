#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
if [[ $(uname -s) != Darwin ]]; then echo "This target requires macOS."; exit 1; fi
[[ -f dist/index.html ]] || npm run build
mkdir -p tmp
extra=()
if [[ "${1:-release}" == debug ]]; then
    app=tmp/SmokeTest.app
    extra=(-D DEBUG -Onone)
else
    app="NeurIPS 2025.app"
    extra=(-O -whole-module-optimization)
fi
stage=$(mktemp -d "$PWD/tmp/new-app-XXXXXXXX")
trap 'rm -rf "$stage"' EXIT
output=$app
app="$stage/NeurIPS 2025.app"
bundle="$app/Contents"
mkdir -p "$bundle/MacOS" "$bundle/Resources"
xcrun swiftc -swift-version 5 -target "$(uname -m)-apple-macosx14.0" "${extra[@]}" native/*.swift -o "$bundle/MacOS/NeurIPSWalk" -framework Cocoa -framework WebKit
cp native/Info.plist "$bundle/"
if ! /bin/cp -cR dist "$bundle/Resources/Hall"; then
    mkdir -p "$bundle/Resources/Hall"
    /usr/bin/rsync -a --exclude '.DS_Store' dist/ "$bundle/Resources/Hall/"
fi
if [[ "${1:-release}" == debug ]]; then
    /usr/libexec/PlistBuddy -c 'Set :CFBundleIdentifier local.sandiego.neurips.walk2025.smoke' "$bundle/Info.plist"
else
    node tools/app-icon.mjs
    /usr/bin/iconutil -c icns tmp/AppIcon.iconset -o "$bundle/Resources/AppIcon.icns"
fi
/usr/bin/codesign --force --sign - "$app"
/usr/bin/codesign --verify --strict "$app"
/usr/bin/plutil -lint "$bundle/Info.plist"
/usr/bin/python3 tools/swap.py "$app" "$output"
echo "Ready at $PWD/$output"
