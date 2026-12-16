# Interpreter Simulator - how to run

Terminal 1 (AI scoring, optional):
    cp server/.env.example server/.env      # put ONE key in server/.env (free Gemini key: aistudio.google.com/apikey)
    node server/index.mjs

Terminal 2:
    cd client && npm install && npm run dev

The top-right badge shows "AI scoring on" when the server has a key, otherwise "Local scoring".
Never commit server/.env (it is git-ignored).
