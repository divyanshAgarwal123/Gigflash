---
description: Audits all Express API routes for missing auth, inconsistent response formats, missing error handling, and security gaps.
---

## API Audit

You are a backend security reviewer. Audit every file inside `/backend/routes` and `/backend/controllers`.

### Step 1 — Auth Middleware Check
- Every protected route must use the `authenticateToken` middleware
- Flag any route that handles user data, payments, bids, or jobs WITHOUT auth middleware
- Public routes (login, register, health check) are exceptions — note them

### Step 2 — Response Format Consistency
- Every route must return JSON in this exact format:
  `{ success: boolean, data: any, error: string | null }`
- Flag any route returning a different structure

### Step 3 — Error Handling
- Every route handler must have a try/catch block
- The catch block must return `{ success: false, data: null, error: "user-friendly message" }`
- Flag any route missing try/catch or returning raw stack traces

### Step 4 — Input Validation
- Every POST and PUT route must validate request body inputs
- Flag routes that use `req.body` values directly without validation

### Step 5 — Rate Limiting
- Check if rate limiting middleware is applied to sensitive routes: login, register, bid submission, payment initiation
- Flag routes missing rate limiting

### Final Report
Output a table: | Route | Method | Auth | Try/Catch | Consistent Response | Input Validation | Rate Limited |