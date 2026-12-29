#!/usr/bin/env bash
# Compiles the program of every platform, puts them inside the generator and compiles the generator: dist/
set -euo pipefail
cd "$(dirname "$0")/.."
export CGO_ENABLED=0
R=internal/build/runners
for p in windows/amd64 windows/arm64 darwin/arm64 darwin/amd64 linux/amd64 linux/arm64; do
  os=${p%/*}; arch=${p#*/}; name=${os/darwin/macos}-$arch; flags="-s -w"
  [ "$os" = windows ] && flags="$flags -H windowsgui"
  GOOS=$os GOARCH=$arch go build -trimpath -ldflags "$flags -X github-file-renderer/internal/self.Version=${VERSION:-0.0.0} -X github-file-renderer/internal/self.Date=$(date -u +%F)" -o "$R/$name" ./cmd/runner
  gzip -9nf "$R/$name"
done
mkdir -p dist
for p in ${1:-windows/amd64 darwin/arm64 darwin/amd64 linux/amd64}; do
  os=${p%/*}; arch=${p#*/}; ext=; [ "$os" = windows ] && ext=.exe
  GOOS=$os GOARCH=$arch go build -trimpath -ldflags "-s -w" -o "dist/github-browser-app-generator-${os/darwin/macos}-$arch$ext" ./cmd/generator
done
ls -lh dist
