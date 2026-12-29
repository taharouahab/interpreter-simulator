#!/usr/bin/env bash
# Records as many voice lines as today's quota allows, then uploads them. Run:  bash tools/voices.sh
cd "$(dirname "$0")/.." || exit 1
git pull --rebase --autostash -q || echo "(could not check GitHub for changes; continuing)"
node tools/record-voices.mjs "$@" || exit 1
git add client/public/voices tools/voices-fresh.json
if git diff --cached --quiet; then
  git push -q; echo "No new recordings to upload."
elif git commit -q -m "Voice recordings" && git push -q; then
  echo "Uploaded. Wait 3 minutes, then reload the app."
else
  echo "Upload failed: send these lines to Claude."
fi
