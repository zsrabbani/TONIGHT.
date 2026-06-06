#!/bin/sh

set -eu

PROJECT_DIR=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
NODE_BINARY=${NODE_BINARY:-$(command -v node || true)}

if [ -z "$NODE_BINARY" ] && [ -x "/Applications/Codex.app/Contents/Resources/node" ]; then
  NODE_BINARY="/Applications/Codex.app/Contents/Resources/node"
fi

if [ -z "$NODE_BINARY" ]; then
  CODEX_NODE="$HOME/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node"
  if [ -x "$CODEX_NODE" ]; then
    NODE_BINARY="$CODEX_NODE"
  fi
fi

if [ -z "$NODE_BINARY" ]; then
  echo "Node.js was not found."
  echo "Install Node.js from https://nodejs.org, then run ./dev.sh again."
  exit 1
fi

if [ ! -f "$PROJECT_DIR/node_modules/next/dist/bin/next" ]; then
  echo "Project dependencies are missing."
  echo "Install Node.js with npm, then run: npm install"
  exit 1
fi

"$PROJECT_DIR/scripts/sync-events.sh"

export NEXT_TEST_WASM_DIR="$PROJECT_DIR/node_modules/@next/swc-wasm-nodejs"

exec "$NODE_BINARY" \
  "$PROJECT_DIR/node_modules/next/dist/bin/next" \
  dev \
  --hostname 127.0.0.1
