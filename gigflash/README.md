# ⚡ GigFlash

> **A time-bound micro-gig marketplace** — post small digital tasks, get instant bids, and pay through escrow. Built for Indian college students.

**Current Phase: Phase 1 — Scaffold + Auth Foundation**

---

## Tech Stack

| Layer              | Technology                               |
|--------------------|------------------------------------------|
| Backend            | Node.js + Express                        |
| Database           | PostgreSQL via Supabase                  |
| Real-time          | Socket.io                                |
| Background Jobs    | BullMQ + Redis                           |
| Payments           | Razorpay (Orders API + Route for escrow) |
| Push Notifications | Firebase Cloud Messaging (FCM)           |
| Mobile App         | React Native + Expo (SDK 52+)            |
| Auth               | Supabase Auth (email/password + Google)  |
| File Storage       | Supabase Storage                         |
| Hosting            | Railway (backend + Redis), Vercel (web)  |
| Shared Types       | TypeScript in `/shared`                  |

---

## Folder Structure

```
gigflash/
├── backend/
│   ├── src/
│   │   ├── routes/         ← Express route files
│   │   ├── controllers/    ← Business logic
│   │   ├── middleware/     ← Auth, error handler, rate limiter
│   │   ├── services/       ← Supabase, Razorpay, FCM clients
│   │   ├── queues/         ← BullMQ job definitions
│   │   ├── sockets/        ← Socket.io event handlers
│   │   ├── db/migrations/  ← SQL migration files
│   │   └── utils/          ← Helper functions
│   ├── .env.example
│   ├── package.json
│   └── index.js
├── mobile/
│   ├── src/
│   │   ├── screens/        ← App screens
│   │   ├── components/     ← Reusable UI components
│   │   ├── navigation/     ← React Navigation configs
│   │   ├── hooks/          ← Custom React hooks
│   │   ├── services/       ← API client, Socket.io client
│   │   ├── store/          ← Zustand global state
│   │   └── utils/          ← Helpers and constants
│   └── app.json
├── shared/
│   ├── types.ts            ← TypeScript interfaces
│   └── constants.ts        ← Shared enums and config
└── README.md
```

---

## Getting Started

### Prerequisites

- Node.js ≥ 18
- npm or yarn
- Expo CLI (`npm install -g expo-cli`)
- A [Supabase](https://supabase.com) project
- Redis instance (local or hosted, e.g. Railway)

### 1. Clone & Install

```bash
git clone <repo-url>
cd gigflash

# Backend
cd backend
cp .env.example .env      # Fill in real values
npm install

# Mobile
cd ../mobile
cp .env.example .env      # Fill in real values
npm install
```

### 2. Run the SQL Migration

Open your Supabase project dashboard → **SQL Editor** → paste the contents of:

```
backend/src/db/migrations/001_create_users.sql
```

### 3. Start the Backend

```bash
cd backend
npm run dev
```

Server runs on `http://localhost:3000`.
Health check: `GET /health`

### 4. Start the Mobile App

```bash
cd mobile
npx expo start
```

---

## Environment Variables

### Backend (`backend/.env`)

| Variable                   | Description                                  | Where to get it                                      |
|----------------------------|----------------------------------------------|------------------------------------------------------|
| `PORT`                     | Server port                                  | Default: `3000`                                      |
| `SUPABASE_URL`             | Supabase project URL                         | Supabase Dashboard → Settings → API                  |
| `SUPABASE_ANON_KEY`        | Supabase anonymous/public key                | Supabase Dashboard → Settings → API                  |
| `SUPABASE_SERVICE_ROLE_KEY`| Supabase service role key (admin privileges) | Supabase Dashboard → Settings → API                  |
| `REDIS_URL`                | Redis connection string                      | Railway, Upstash, or `redis://localhost:6379`         |
| `JWT_SECRET`               | Secret for JWT signing                       | Generate with `openssl rand -hex 32`                 |

### Mobile (`mobile/.env`)

| Variable                      | Description                   | Where to get it                     |
|-------------------------------|-------------------------------|-------------------------------------|
| `EXPO_PUBLIC_API_URL`         | Backend API base URL          | `http://localhost:3000/api/v1`      |
| `EXPO_PUBLIC_SUPABASE_URL`    | Supabase project URL          | Supabase Dashboard → Settings → API |
| `EXPO_PUBLIC_SUPABASE_ANON_KEY`| Supabase anonymous/public key| Supabase Dashboard → Settings → API |

---

## API Endpoints (Phase 1)

| Method | Endpoint                  | Auth     | Description               |
|--------|---------------------------|----------|---------------------------|
| GET    | `/health`                 | Public   | Server health check       |
| POST   | `/api/v1/auth/register`   | Public   | Create new user account   |
| POST   | `/api/v1/auth/login`      | Public   | Log in with email/password|
| POST   | `/api/v1/auth/logout`     | Required | Sign out current user     |
| GET    | `/api/v1/auth/me`         | Required | Get current user profile  |
| POST   | `/api/v1/auth/google`     | Public   | Initiate Google OAuth     |

All responses follow the shape:
```json
{ "success": boolean, "data": any | null, "error": string | null }
```

---

## License

Private — All rights reserved.
