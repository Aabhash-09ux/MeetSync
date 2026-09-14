-- MeetSync database schema (Neon Postgres)

CREATE TABLE IF NOT EXISTS users (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  clerk_user_id   TEXT UNIQUE NOT NULL,
  email           TEXT UNIQUE NOT NULL,
  first_name      TEXT,
  last_name       TEXT,
  avatar_url      TEXT,
  plan            TEXT NOT NULL DEFAULT 'premium', -- 'free' | 'premium' — everyone gets premium until real billing is wired up
  is_admin        BOOLEAN NOT NULL DEFAULT false,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Safe to re-run: adds the column for databases that were migrated before
-- the admin panel existed, without touching anything else.
ALTER TABLE users ADD COLUMN IF NOT EXISTS is_admin BOOLEAN NOT NULL DEFAULT false;

-- Bumps the default for new signups going forward...
ALTER TABLE users ALTER COLUMN plan SET DEFAULT 'premium';
-- ...and upgrades anyone who signed up before this change, so nobody's
-- stuck on the old free-tier limits. Safe to re-run — a no-op once everyone's on premium.
UPDATE users SET plan = 'premium', updated_at = now() WHERE plan = 'free';

CREATE TABLE IF NOT EXISTS meetings (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  meeting_code     TEXT UNIQUE NOT NULL,          -- shareable short id e.g. abc-defg-hij
  host_id          UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title            TEXT NOT NULL DEFAULT 'Untitled meeting',
  status           TEXT NOT NULL DEFAULT 'scheduled', -- scheduled | live | ended
  started_at       TIMESTAMPTZ,
  ended_at         TIMESTAMPTZ,
  max_participants INTEGER NOT NULL DEFAULT 4,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS meeting_participants (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  meeting_id      UUID NOT NULL REFERENCES meetings(id) ON DELETE CASCADE,
  user_id         UUID REFERENCES users(id) ON DELETE SET NULL,
  display_name    TEXT NOT NULL,
  joined_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  left_at         TIMESTAMPTZ,
  role            TEXT NOT NULL DEFAULT 'participant' -- host | participant
);

CREATE TABLE IF NOT EXISTS chat_messages (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  meeting_id      UUID NOT NULL REFERENCES meetings(id) ON DELETE CASCADE,
  user_id         UUID REFERENCES users(id) ON DELETE SET NULL,
  display_name    TEXT NOT NULL,
  body            TEXT NOT NULL,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_meetings_host ON meetings(host_id);
CREATE INDEX IF NOT EXISTS idx_participants_meeting ON meeting_participants(meeting_id);
CREATE INDEX IF NOT EXISTS idx_chat_meeting ON chat_messages(meeting_id);
