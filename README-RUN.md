# Interpreter Simulator – how to run

Copy `client/` and `server/` into your repo root (replace the existing `client/src`, `client/vite.config.ts`, `client/index.html`).

Terminal 1 (optional, enables AI scoring; Node 20+):
    ANTHROPIC_API_KEY=sk-ant-... node server/index.mjs

Terminal 2:
    cd client && npm install && npm run dev

Without the server the app still works and scores locally (word-match estimate).
Sessions are stored in the browser (localStorage).
