---
description: After every major feature or phase milestone, stages all changes, writes a structured commit message, and pushes to GitHub.
---

## Auto Commit to GitHub

After completing any major feature, phase, or significant code change,
perform the following steps automatically without waiting for me to ask.

### Step 1 — Determine What Changed
- Review all modified, added, and deleted files since the last commit
- Group changes into logical categories:
  - feat: new feature or screen
  - fix: bug fix
  - auth: authorization or security change
  - db: database migration or schema change
  - ui: design system or component change
  - refactor: code restructure without behavior change
  - config: environment, package.json, or config file change
  - docs: README or documentation update

### Step 2 — Stage All Changes
Run in terminal:

git add .

### Step 3 — Write a Structured Commit Message
Follow this exact format:
<type>(<scope>): <short summary under 60 chars>

<bullet point describing change 1>

<bullet point describing change 2>

<bullet point describing change 3>

Phase: <current phase name>

Examples:
feat(jobs): add real-time bidding with Socket.io

POST /api/v1/jobs/:jobId/bids creates and emits bid:new event

JobDetailScreen updates bid list in real time without refresh

BullMQ schedules 90-minute expiry on job post

Phase: Phase 2 — Job Posting & Real-time Bidding

auth(middleware): add role-based authorization to all routes

requireJobPoster middleware added to DELETE /jobs and bid accept

requireBidOwner middleware added to bid withdraw route

Input validation middleware applied to all POST/PATCH routes

Phase: Phase 3 — UI & Authorization

### Step 4 — Commit
Run in terminal:
git commit -m "<your structured message from Step 3>"

### Step 5 — Push to GitHub
Run in terminal:
git push origin main

If push is rejected due to upstream changes, run:
git pull origin main --rebase
git push origin main

### Step 6 — Confirm
After pushing, tell me:
- ✅ Committed: "<commit message summary>"
- ✅ Pushed to: github.com/divyanshAgarwal123/gigflash
- 📁 Files changed: X files (list the most important ones)

### Rules
- NEVER commit if there are console.log debug statements left in the code
- NEVER commit .env files — only .env.example
- NEVER commit node_modules
- NEVER push directly to a branch other than main unless I explicitly say so
- Always run git status before committing to verify what is being staged
- If git is not initialized in the project, run git init and set remote:
  git remote add origin https://github.com/divyanshAgarwal123/gigflash.git