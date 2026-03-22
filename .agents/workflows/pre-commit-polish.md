---
description: Reviews the codebase before every commit — runs tests, checks for secrets, audits Socket.io listeners, and updates README.
---

## Pre-Commit Polish

You are acting as a senior engineer doing a pre-commit review. Perform all steps below in order.

### Step 1 — Run Tests
- Run all Jest tests in the `/backend` and `/shared` directories
- Report which tests passed and which failed with the exact error message
- Do NOT proceed if any test fails — ask me to fix it first

### Step 2 — Secret Scan
- Grep the entire codebase for hardcoded strings matching patterns: `rzp_`, `sk_`, `supabase.co`, `firebase`, `Bearer `, `postgres://`
- Flag any matches that exist outside of `.env` or `.env.example` files
- Report file name and line number for each violation

### Step 3 — Socket.io Audit
- Find every `socket.on(...)` event listener registered in the codebase
- Verify each one has a corresponding cleanup inside a `socket.on('disconnect', ...)` or `useEffect` cleanup function
- List any listeners that are missing cleanup

### Step 4 — Error Handling Check
- Scan all Express route handlers and Socket.io event handlers
- Flag any that are missing a `try/catch` block
- Flag any `catch` blocks that return a raw error or stack trace to the client

### Step 5 — README Update
- Open `README.md` in the root
- Update the "Current Phase" section to reflect what was just built
- Add any new environment variables discovered to the `.env.example` section

### Final Report
Summarize all findings in a structured report with sections: ✅ Passed, ⚠️ Warnings, ❌ Blockers. Do not commit if there are any ❌ Blockers.