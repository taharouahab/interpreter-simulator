# Putting the app online (Render, free plan)

1. Push this repo to GitHub (already done by the install command).
2. Go to https://render.com and sign in with GitHub.
3. New + > Blueprint > pick `interpreter-simulator`. Render reads `render.yaml`.
4. When asked, fill in the two secrets:
   - GEMINI_API_KEY = your Gemini key
   - APP_PASSWORD = the password you will share with trainees
5. Deploy. Your link will look like https://interpreter-simulator-xxxx.onrender.com

Notes
- Without the password the app still works with local scoring; only AI scoring and scenario generation are locked.
- Each visitor (IP) gets DAILY_LIMIT AI requests per day (default 60).
- Free plan sleeps after ~15 min idle; the first visit then takes ~30-60 s.
- Dictation needs HTTPS and Chrome: the Render link is HTTPS, so it works.
