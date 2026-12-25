# Demo mode and Request access

- Visitors who do not have the password can tap **Try the demo** (top bar). They get AI scoring, the natural Arabic voice and transcription from a small shared daily budget. Creating scenarios and syncing stay locked.
- Optional settings in Render > Environment (defaults in brackets):
  - `DEMO_DAILY_LIMIT` [40]: AI scoring/transcription calls per day for all demo visitors together. `0` turns the demo off.
  - `DEMO_IP_LIMIT` [12]: per visitor per day.
  - `DEMO_VOICE_DAILY_LIMIT` [240] and `DEMO_VOICE_IP_LIMIT` [45]: natural voice lines (every language).
- **Request access** saves name, email, role and message in the Supabase table `access_requests` (run the new part of `supabase-setup.sql` once). Read them in Supabase > Table Editor > access_requests.
