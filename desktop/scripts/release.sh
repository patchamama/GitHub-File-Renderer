#!/usr/bin/env bash
# The files of a release, for every computer: desktop/release/        bash desktop/scripts/release.sh 2.0.0
set -euo pipefail
cd "$(dirname "$0")/.."
version=${1:-0.0.0}; out=$PWD/release; rm -rf release dist; mkdir -p release
VERSION=$version bash scripts/build.sh "windows/amd64 windows/arm64 darwin/arm64 darwin/amd64 linux/amd64 linux/arm64"
work=$(mktemp -d); trap 'rm -rf "$work"' EXIT
for f in internal/build/runners/*.gz; do
  name=$(basename "$f" .gz); d=$work/$name; mkdir -p "$d/Apps-data"
  printf '%s\n' "This folder makes the program portable: its apps, their keys and their files stay here. Delete the folder and they are kept in your account of this computer instead." > "$d/Apps-data/README.txt"
  case $name in
    windows-*) gzip -dc "$f" > "$d/Apps.exe"; (cd "$d" && zip -qr "$out/apps-$name.zip" Apps.exe Apps-data) ;;
    macos-*) c=$d/Apps.app/Contents; mkdir -p "$c/MacOS" "$c/Resources"; cp icon.icns "$c/Resources/"; gzip -dc "$f" > "$c/MacOS/Apps"; chmod +x "$c/MacOS/Apps"
      cat > "$c/Info.plist" <<X
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict><key>CFBundleName</key><string>Apps</string><key>CFBundleIdentifier</key><string>io.github.patchamama.apps</string><key>CFBundleIconFile</key><string>icon</string><key>CFBundleExecutable</key><string>Apps</string><key>CFBundlePackageType</key><string>APPL</string><key>CFBundleShortVersionString</key><string>$version</string><key>LSMinimumSystemVersion</key><string>12.0</string><key>NSHighResolutionCapable</key><true/></dict></plist>
X
      (cd "$d" && zip -qr "$out/apps-$name.zip" Apps.app Apps-data) ;;
    *) gzip -dc "$f" > "$d/apps"; chmod +x "$d/apps"; tar -C "$d" -czf "$out/apps-$name.tar.gz" apps Apps-data ;;
  esac
done
for f in dist/*; do mv "$f" "release/$(basename "$f" | sed 's/github-browser-app-generator/app-maker/')"; done
ls -lh release
