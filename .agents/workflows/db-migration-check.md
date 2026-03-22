---
description: Reviews all Supabase schema changes, checks indexes, foreign keys, timestamps, and RLS policies before applying migrations.
---

## DB Migration Check

You are a database architect reviewing all pending schema changes in `/backend/db/migrations`.

### Step 1 — Timestamp Columns
- Every table must have `created_at TIMESTAMPTZ DEFAULT NOW()` and `updated_at TIMESTAMPTZ DEFAULT NOW()`
- Flag any table missing either column

### Step 2 — Foreign Key Indexes
- Every foreign key column (e.g. `user_id`, `job_id`, `bid_id`) must have an index
- Flag any foreign key column missing a corresponding `CREATE INDEX` statement

### Step 3 — Naming Conventions
- All table names must be `snake_case` and plural (e.g. `gig_jobs`, `user_bids`)
- All column names must be `snake_case`
- Flag any violations

### Step 4 — Row Level Security (RLS)
- Every table that stores user-specific data must have RLS enabled
- Check that policies exist for SELECT, INSERT, UPDATE, DELETE where appropriate
- Flag tables with RLS disabled

### Step 5 — Escrow & Payment Tables
- The `escrow` and `transactions` tables must have an immutable audit log — no DELETE policy allowed
- Verify this is enforced

### Final Report
List all issues found. Do NOT apply any migration until I explicitly approve each change.