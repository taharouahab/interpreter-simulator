# Pre-recorded voices for the built-in scenarios

`tools/make-voices.mjs` makes one voice file for every line of the 24 built-in scenarios (158 lines) and saves it in
`client/public/voices/`. The app plays these files and no longer needs the voice service for those scenarios.

1. Start the server in one terminal tab: `cd server && npm start` (it needs the Gemini key in `server/.env`).
2. In a second tab, from the project folder: `node tools/make-voices.mjs`
   (or `node tools/make-voices.mjs ar` to do the Arabic lines first).
3. If it stops with rate-limit messages, run the same command again later. Finished lines are skipped.
4. When it says "All lines have a voice file", commit and push: `git add -A && git commit -m "Pre-recorded voices" && git push`.

Notes: upset and hesitant calls still use the live voice for the other party. A speaker plays the files only if every
line of that speaker in the scenario has one. The Voices page choice applies to live voices only.
