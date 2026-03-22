-- ============================================================
-- GigFlash Migration 001: Create colleges and users tables
-- ============================================================

-- ─────────────────────────────────────────
-- 1. Colleges table
-- ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS colleges (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name        TEXT UNIQUE NOT NULL,
  city        TEXT,
  state       TEXT,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- ─────────────────────────────────────────
-- 2. Users table
-- ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS users (
  id              UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name       TEXT NOT NULL,
  email           TEXT UNIQUE NOT NULL,
  avatar_url      TEXT,
  role            TEXT CHECK (role IN ('buyer', 'seller', 'both')) DEFAULT 'both',
  skill_tags      TEXT[] DEFAULT '{}',
  college_name    TEXT,
  college_id      UUID REFERENCES colleges(id) ON DELETE SET NULL,
  rating_avg      NUMERIC(3,2) DEFAULT 0.00,
  rating_count    INTEGER DEFAULT 0,
  wallet_balance  NUMERIC(10,2) DEFAULT 0.00,
  is_verified     BOOLEAN DEFAULT FALSE,
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);

-- ─────────────────────────────────────────
-- 3. Auto-update updated_at trigger
-- ─────────────────────────────────────────
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER set_users_updated_at
  BEFORE UPDATE ON users
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ─────────────────────────────────────────
-- 4. Enable Row Level Security
-- ─────────────────────────────────────────
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE colleges ENABLE ROW LEVEL SECURITY;

-- ─────────────────────────────────────────
-- 5. RLS Policies — Users
-- ─────────────────────────────────────────

-- Users can read their own profile
CREATE POLICY users_select_own ON users
  FOR SELECT
  USING (auth.uid() = id);

-- Users can update their own profile
CREATE POLICY users_update_own ON users
  FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Users can insert their own profile (during registration)
CREATE POLICY users_insert_own ON users
  FOR INSERT
  WITH CHECK (auth.uid() = id);

-- ─────────────────────────────────────────
-- 6. RLS Policies — Colleges
-- ─────────────────────────────────────────

-- Any authenticated user can read colleges
CREATE POLICY colleges_select_authenticated ON colleges
  FOR SELECT
  USING (auth.role() = 'authenticated');

-- ─────────────────────────────────────────
-- 7. Indexes for common queries
-- ─────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_college_id ON users(college_id);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
CREATE INDEX IF NOT EXISTS idx_users_skill_tags ON users USING GIN(skill_tags);
