# Session history sync (Supabase free plan)

1. Go to https://supabase.com and sign in with GitHub. Tap New project, give it a name and a database password, pick a region near you, and create it (wait a minute or two).
2. Open SQL Editor, tap New query, paste the contents of `supabase-setup.sql`, tap Run.
3. Open Project Settings > API (it may be called API Keys or Data API). Copy:
   - the Project URL (looks like https://xxxx.supabase.co)
   - the secret key (older projects call it the `service_role` key). Never use the public/anon key, and never share the secret key or commit it.
4. In Render, open the interpreter-simulator service > Environment > Edit. Add:
   - SUPABASE_URL = the Project URL
   - SUPABASE_KEY = the secret key
   Save. Render redeploys.
5. In the app, open Session history. A "Sync across devices" box appears. Pick a name and a personal code and tap Turn on sync. Use the same two on other devices.

How it works
- The name and code are combined and hashed on the server. Only the hash is stored, never the code.
- Anyone who knows both can read that history, so use a code that is not guessable.
- The database only accepts the server's secret key (row level security is on).
- Sync needs the app password: tap Unlock AI first if the app is locked.
- Free Supabase projects may pause after a week without activity. If sync stops working, open the Supabase dashboard and restore the project.
- Local use: put SUPABASE_URL and SUPABASE_KEY in server/.env the same way as the Gemini key.
