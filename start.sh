#!/usr/bin/env bash
# Starts the scoring server (port 8787) and the app (port 5173) together.
cd "$(dirname "$0")"
pkill -f "server/index.mjs" 2>/dev/null
pkill -f vite 2>/dev/null
[ -d client/node_modules ] || (cd client && npm install)
node server/index.mjs &
SERVER=$!
trap 'kill $SERVER 2>/dev/null' EXIT
cd client && npm run dev
