# MeetSync — Real-time Video Meeting App (PERN + WebRTC)

A full production-shaped video meeting app:

- **P**ostgres (Neon, serverless) — users, meetings, participants, chat
- **E**xpress — REST API
- **R**eact (Vite) — frontend
- **N**ode — runtime
- **WebRTC** — peer-to-peer real-time video/audio
- **Socket.IO** — signaling + real-time chat
- **Clerk** — auth, user management, subscription billing

## Features

- Sign up / sign in (Clerk)
- Create a meeting → get a shareable meeting ID (e.g. `abcd-efgh-ijk`)
- Join a meeting by ID
- Pre-join lobby: preview your camera/mic and choose your starting state before entering the call
- Real-time video + audio calling (WebRTC mesh, P2P — media never touches the server)
- Mic / camera on-off controls, synced to other participants
- Screen cast: share your screen mid-call (swaps your outgoing video track, no reconnect)
- Collaborative whiteboard: draw together in real time, synced per meeting
- Real-time in-call chat, persisted per meeting
- Meeting summary on leave: duration, peak participants, downloadable chat transcript
- Meeting history: past meetings, participants, and chat transcripts
- Free vs Premium plans enforced server-side (participant caps, meetings/day)
- Admin panel (`/admin`, gated by `ADMIN_EMAILS`) for viewing all users/meetings platform-wide
- Plan comparison on the Pricing page (Clerk Billing checkout not wired up yet — see note below)

## Project layout

```
meetsync/
  backend/     Express API + Socket.IO signaling server
  frontend/    React (Vite) client
```

## 1. Set up Neon Postgres

1. Create a free project at https://neon.tech
2. Copy the connection string (Dashboard → Connection Details)
3. Put it in `backend/.env` as `DATABASE_URL`

## 2. Set up Clerk

1. Create an app at https://dashboard.clerk.com
2. Copy the **Publishable key** → `frontend/.env` (`VITE_CLERK_PUBLISHABLE_KEY`)
3. Copy the **Secret key** → `backend/.env` (`CLERK_SECRET_KEY`)
4. Enable **Billing** in the Clerk Dashboard, and create two plans:
   - `free` (default)
   - `premium` — set its slug to `premium` (or update `CLERK_PREMIUM_PLAN_SLUG`)
5. Add a webhook endpoint pointing at `https://<your-backend>/api/users/webhook`,
   subscribed to `user.created`, `user.updated`, `subscription.created`,
   `subscription.updated`, `subscription.deleted`. Copy the signing secret into
   `backend/.env` as `CLERK_WEBHOOK_SECRET`.

   > The app also works without the webhook — `syncLocalUser` middleware
   > lazily creates/reads the local user record and checks Clerk's billing
   > API directly on first request. The webhook just keeps things fresher
   > and avoids an extra API call per request.

## 3. Run the backend

```bash
cd backend
cp .env.example .env   # fill in DATABASE_URL, CLERK_SECRET_KEY, etc.
npm install
npm run migrate        # creates tables in Neon
npm run dev             # http://localhost:5000
```

## 4. Run the frontend

```bash
cd frontend
cp .env.example .env   # fill in VITE_CLERK_PUBLISHABLE_KEY
npm install
npm run dev             # http://localhost:5173
```

## Admin panel

Set `ADMIN_EMAILS` in `backend/.env` to a comma-separated list of email
addresses (e.g. `ADMIN_EMAILS=you@example.com`). Anyone signed in with a
matching email gets an "Admin" link in the navbar and access to `/admin`,
which lists **every** user and meeting on the deployment — not just their
own — via admin-only backend routes (`/api/admin/*`) that are rejected with
a 403 for everyone else. Leave `ADMIN_EMAILS` empty to disable the panel
entirely. The check re-runs on every request, so editing the env var and
restarting the backend takes effect immediately without touching the
database.

## How the real-time pieces fit together

- **Socket.IO** is used purely for *signaling*: joining a room, exchanging
  WebRTC SDP offers/answers and ICE candidates, broadcasting mute/camera
  state, and relaying chat messages (which are also persisted to Postgres).
- **WebRTC** (`frontend/src/hooks/useWebRTC.js`) does the actual media
  transport: each participant opens a direct `RTCPeerConnection` to every
  other participant (full mesh), so video/audio never passes through your
  server. This scales well up to roughly 6–8 participants; beyond that,
  consider an SFU (e.g. mediasoup, LiveKit) instead of mesh.
- **Free STUN servers** (Google's) are used for NAT traversal. For
  reliable production connectivity behind symmetric NATs/corporate
  firewalls, add a TURN server and list it in `ICE_SERVERS`.

## Plan limits (server-enforced)

Defined in `backend/src/utils/subscriptionLimits.js`:

| | Free | Premium |
|---|---|---|
| Participants/meeting | 4 | 50 |
| Meeting length | 40 min (client should warn/leave; extend as needed) | Unlimited |
| Meetings/day | 3 | Unlimited |
| Chat history | 7 days | Unlimited |

`createMeeting` checks the daily meeting count; `getMeetingByCode` and the
socket `join-meeting` handler both check `max_participants` before letting
someone in — so limits hold even if someone hits the API directly.

## Deploying

See [DEPLOY.md](./DEPLOY.md) for the actual step-by-step — Railway
(backend) + Vercel (frontend) + your existing Neon database, using the
`backend/railway.json` and `frontend/vercel.json` configs already in this repo.
