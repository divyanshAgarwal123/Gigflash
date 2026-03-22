-- ============================================================
-- GigFlash Migration 002: Create jobs and bids tables
-- ============================================================

-- ─────────────────────────────────────────
-- 1. Jobs table
-- ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS jobs (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  poster_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title             TEXT NOT NULL,
  description       TEXT NOT NULL,
  skill_tags        TEXT[] NOT NULL DEFAULT '{}',
  budget_min        NUMERIC(10,2) NOT NULL,
  budget_max        NUMERIC(10,2) NOT NULL,
  status            TEXT CHECK (status IN (
                      'open', 'in_progress', 'delivered',
                      'completed', 'expired', 'cancelled'
                    )) DEFAULT 'open',
  accepted_bid_id   UUID,
  college_only      BOOLEAN DEFAULT FALSE,
  college_id        UUID REFERENCES colleges(id) ON DELETE SET NULL,
  expires_at        TIMESTAMPTZ NOT NULL,
  created_at        TIMESTAMPTZ DEFAULT NOW(),
  updated_at        TIMESTAMPTZ DEFAULT NOW()
);

-- ─────────────────────────────────────────
-- 2. Bids table
-- ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS bids (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id            UUID NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  bidder_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  amount            NUMERIC(10,2) NOT NULL,
  delivery_minutes  INTEGER NOT NULL,
  message           TEXT,
  status            TEXT CHECK (status IN (
                      'pending', 'accepted', 'rejected', 'withdrawn'
                    )) DEFAULT 'pending',
  created_at        TIMESTAMPTZ DEFAULT NOW(),
  updated_at        TIMESTAMPTZ DEFAULT NOW()
);

-- ─────────────────────────────────────────
-- 3. Add FK: jobs.accepted_bid_id → bids(id)
-- ─────────────────────────────────────────
ALTER TABLE jobs
  ADD CONSTRAINT fk_jobs_accepted_bid
  FOREIGN KEY (accepted_bid_id) REFERENCES bids(id)
  ON DELETE SET NULL;

-- ─────────────────────────────────────────
-- 4. Auto-update triggers for updated_at
-- ─────────────────────────────────────────
CREATE TRIGGER set_jobs_updated_at
  BEFORE UPDATE ON jobs
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER set_bids_updated_at
  BEFORE UPDATE ON bids
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ─────────────────────────────────────────
-- 5. Indexes
-- ─────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_jobs_status ON jobs(status);
CREATE INDEX IF NOT EXISTS idx_jobs_poster_id ON jobs(poster_id);
CREATE INDEX IF NOT EXISTS idx_jobs_expires_at ON jobs(expires_at);
CREATE INDEX IF NOT EXISTS idx_jobs_skill_tags ON jobs USING GIN(skill_tags);
CREATE INDEX IF NOT EXISTS idx_jobs_college_id ON jobs(college_id);

CREATE INDEX IF NOT EXISTS idx_bids_job_id ON bids(job_id);
CREATE INDEX IF NOT EXISTS idx_bids_bidder_id ON bids(bidder_id);
CREATE INDEX IF NOT EXISTS idx_bids_status ON bids(status);

-- Unique constraint: one bid per user per job
CREATE UNIQUE INDEX IF NOT EXISTS idx_bids_unique_bidder_job
  ON bids(job_id, bidder_id)
  WHERE status != 'withdrawn';

-- ─────────────────────────────────────────
-- 6. Enable RLS
-- ─────────────────────────────────────────
ALTER TABLE jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE bids ENABLE ROW LEVEL SECURITY;

-- ─────────────────────────────────────────
-- 7. RLS Policies — Jobs
-- ─────────────────────────────────────────

-- Anyone authenticated can SELECT open jobs
CREATE POLICY jobs_select_open ON jobs
  FOR SELECT
  USING (
    status = 'open'
    OR poster_id = auth.uid()
  );

-- Only poster can insert their own jobs
CREATE POLICY jobs_insert_own ON jobs
  FOR INSERT
  WITH CHECK (poster_id = auth.uid());

-- Only poster can update their own jobs
CREATE POLICY jobs_update_own ON jobs
  FOR UPDATE
  USING (poster_id = auth.uid())
  WITH CHECK (poster_id = auth.uid());

-- Only poster can delete their own jobs
CREATE POLICY jobs_delete_own ON jobs
  FOR DELETE
  USING (poster_id = auth.uid());

-- ─────────────────────────────────────────
-- 8. RLS Policies — Bids
-- ─────────────────────────────────────────

-- Poster of the job can see all bids on their job; bidder can see own bid
CREATE POLICY bids_select ON bids
  FOR SELECT
  USING (
    bidder_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM jobs WHERE jobs.id = bids.job_id AND jobs.poster_id = auth.uid()
    )
  );

-- Any authenticated user can insert a bid on an open job
CREATE POLICY bids_insert ON bids
  FOR INSERT
  WITH CHECK (
    bidder_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM jobs WHERE jobs.id = bids.job_id AND jobs.status = 'open'
    )
  );

-- Only bidder can update their own bid
CREATE POLICY bids_update_own ON bids
  FOR UPDATE
  USING (bidder_id = auth.uid())
  WITH CHECK (bidder_id = auth.uid());

-- Only bidder can delete their own bid
CREATE POLICY bids_delete_own ON bids
  FOR DELETE
  USING (bidder_id = auth.uid());
