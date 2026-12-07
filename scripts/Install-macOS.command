#!/bin/bash
set -e

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
REPO_ROOT="$(dirname "$SCRIPT_DIR")"
DEST="$HOME/Library/Application Support/Adobe/CEP/extensions/AniMulator"

mkdir -p "$(dirname "$DEST")"
rm -rf "$DEST"
mkdir -p "$DEST"

for item in CSXS panel jsx assets version.json; do
  if [ -e "$REPO_ROOT/$item" ]; then
    cp -R "$REPO_ROOT/$item" "$DEST/$item"
  fi
done

for ver in 9 10 11 12 13 14 15 16; do
  defaults write "com.adobe.CSXS.$ver" PlayerDebugMode 1
done

echo "Installed AniMulator to $DEST"
