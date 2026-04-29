# SyllabusSync

Next.js app that turns syllabi into Google Calendar events. Real Anthropic + Google Calendar integration — no mocks.

## Quick start

```bash
npm install
cp .env.local.example .env.local
# fill in the four env vars (see below)
npm run dev
```

Open http://localhost:3000.

## Setting up credentials (~10 minutes)

### 1. Google Cloud Console

1. Go to https://console.cloud.google.com → create or pick a project.
2. **APIs & Services → Library** → search **Google Calendar API** → Enable.
3. **APIs & Services → OAuth consent screen** →
   - User type: **External**
   - Fill in app name, your email, dev contact email
   - Scopes: add `auth/calendar` and `auth/calendar.events`
   - **Test users**: add your own Google email (required while app is in "Testing" mode)
4. **APIs & Services → Credentials** → **Create credentials → OAuth client ID** →
   - Application type: **Web application**
   - Authorized redirect URI: `http://localhost:3000/api/auth/google/callback`
   - Save the **client ID** and **client secret**

### 2. Anthropic API key

Go to https://console.anthropic.com → API Keys → create one. Starts with `sk-ant-`.

### 3. Fill in `.env.local`

```
GOOGLE_CLIENT_ID=xxxxx.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=xxxxx
GOOGLE_REDIRECT_URI=http://localhost:3000/api/auth/google/callback
ANTHROPIC_API_KEY=sk-ant-xxxxx
SESSION_SECRET=$(openssl rand -hex 32)
```

## How it works

```
[Browser]
   │  paste syllabus
   ▼
POST /api/parse  ────►  Anthropic API (Claude extracts deadlines + confidence)
   │  returns deadlines JSON
   ▼
[Review UI — confirm low-confidence items, edit, add manually]
   │  click sync
   ▼
GET /api/auth/google ───►  Google OAuth ──► /api/auth/google/callback
   │  tokens stored in httpOnly cookies
   ▼
POST /api/calendar/sync  ────► Google Calendar API (one events.insert per deadline)
   │  returns event links
   ▼
[Success page with htmlLink to each created event]
```

## Routes

| Route | What it does |
|---|---|
| `GET /api/auth/google` | Redirect to Google consent screen |
| `GET /api/auth/google/callback` | Exchange code for tokens, store in cookies |
| `GET /api/auth/status` | Returns `{ connected: boolean }` |
| `POST /api/parse` | Body: `{ syllabusText }` → returns parsed course + deadlines |
| `POST /api/calendar/sync` | Body: `{ deadlines, courseName }` → creates Calendar events |
| `POST /api/calendar/group` | Body: `{ name, teamEmails }` → creates a shared calendar with ACLs |

## Known shortcuts (this is a prototype)

- **Tokens live in cookies, not a real session store.** Fine for one user / local dev. For production, swap to a DB-backed session keyed by user ID.
- **No token refresh logic.** Access tokens expire after 1 hour. The googleapis client will auto-refresh if the refresh token is set on the OAuth client, but you should verify this works for long sessions.
- **Group calendar route exists but isn't wired into the UI yet.** Hit it with curl to test:
  ```bash
  curl -X POST http://localhost:3000/api/calendar/group \
    -H "Content-Type: application/json" \
    -b "g_access=YOUR_TOKEN" \
    -d '{"name":"CS4400 Group A","teamEmails":["alice@example.com","bob@example.com"]}'
  ```
- **PDF support** — currently text-only upload. To add PDFs, base64 the file in the client and send as a `document` content block to Anthropic's API in `/api/parse`.
- **Smart reminder cascading** — `deadlineToEvent` in `lib/google.ts` already adds extra reminders for big tasks (3 days out for 4h+, 1 week out for 8h+). Tweak the thresholds there.

## Testing the OAuth flow without writing code

If you just want to confirm your Google credentials work before running this app, use the [OAuth Playground](https://developers.google.com/oauthplayground/) — pick Calendar API v3, authorize with your account, and hit `events.insert` directly. Real events show up on your real calendar.
