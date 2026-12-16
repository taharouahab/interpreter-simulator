# Interpreter Simulator – how to run

Terminal 1 (AI scoring):
    cp server/.env.example server/.env      # then put your key in server/.env
    node server/index.mjs

Terminal 2:
    cd client && npm install && npm run dev

The top-right badge shows "AI scoring on" when the server is running with a key, otherwise "Local scoring" (word-match estimate).
Never commit server/.env (it is git-ignored).
