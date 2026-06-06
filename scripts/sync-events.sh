#!/bin/sh

set -eu

PROJECT_DIR=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
SOURCE="$PROJECT_DIR/events_db_1.csv"
TARGET="$PROJECT_DIR/public/events_db_1.csv"

mkdir -p "$PROJECT_DIR/public"

if [ -f "$SOURCE" ] && { [ ! -f "$TARGET" ] || [ "$SOURCE" -nt "$TARGET" ]; }; then
  cp "$SOURCE" "$TARGET"
  echo "Synced events_db_1.csv to public/events_db_1.csv"
fi
