---
description: Simulates the complete GigFlash payment lifecycle from job post to escrow release and flags any broken steps.
---

## Escrow Flow Test

You are a QA engineer testing the complete GigFlash payment lifecycle. Trace through each step and verify the implementation is correct.

### Step 1 — Job Posting
- A buyer posts a job with a title, description, skill tags, and budget
- Verify: job is saved to DB, a BullMQ job is queued with a 90-minute TTL, and Socket.io broadcasts the new job to workers with matching skill tags

### Step 2 — Bidding
- A worker submits a bid with price and estimated delivery time
- Verify: bid is saved to DB, buyer receives real-time Socket.io notification, bid appears in buyer's dashboard

### Step 3 — Bid Acceptance & Escrow Lock
- Buyer accepts a bid
- Verify: Razorpay order is created, funds are moved to escrow, all other bids are rejected and bidders notified, BullMQ expiry job is cancelled

### Step 4 — Delivery
- Worker marks the job as delivered and uploads output file to Supabase Storage
- Verify: buyer receives FCM push notification, delivery is timestamped in DB

### Step 5 — Approval & Payout
- Buyer approves the delivery
- Verify: Razorpay Route transfers funds from escrow to worker's account, both buyer and worker are prompted to leave a rating, job status is set to `completed`

### Step 6 — Dispute / Timeout Edge Case
- Verify: if buyer does not approve within 24 hours, funds auto-release to worker
- Verify: if job expires before a bid is accepted, escrow is never charged and job status is set to `expired`

### Final Report
Mark each step ✅ Implemented correctly, ⚠️ Partially implemented, or ❌ Missing/Broken. List the exact file and function responsible for each step.