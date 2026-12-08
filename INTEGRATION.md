# LENORY CLASSROOM — Integration Guide for Next Developer

## Current state

Complete **frontend prototype** with:

- Mock authentication (email + Google placeholder + demo role switcher)
- Full navigation and all required routes
- Lecturer dashboard, classroom CRUD, invitations, sessions, files, attendance, settings
- **Live practical classroom** (lecturer + student, desktop + mobile)
- Code synchronization UI, file explorer, Bridge connection panel
- Classroom chat, participants, AI assistant panel (mock)
- Dark/light themes, responsive layouts

No real backend calls yet. All data lives in `src/data/mock.ts` and mutable in-memory stores in `src/services/classroom.ts`.

## Replace mock services

### 1. Authentication (`src/services/auth.ts`)

- Use the **existing LENORY Supabase Auth project**.
- Keep the `AuthService` interface; implement with `@supabase/supabase-js`.
- Public env only: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`.
- Never put service-role keys in the frontend.

### 2. Classroom API (`src/services/classroom.ts`)

Point methods at:

| Method | Planned endpoint |
|--------|------------------|
| getMyClassrooms | `GET /api/classroom` |
| createClassroom | `POST /api/classroom` |
| getInvitations / accept | `GET/POST /api/classroom/invitations` |
| sessions / start / end | `/api/classroom/sessions` |
| code sync | `POST/GET .../sessions/:id/sync` and `.../code` |

Base URL: `import.meta.env.VITE_API_BASE_URL`.

### 3. Realtime

- Session presence, chat, and code sync should use Supabase Realtime or a dedicated WebSocket once available.
- Screen share: WebRTC (or stream from Bridge).

### 4. LENORY Classroom Bridge

- Desktop app (Windows) — not part of this repo.
- Live UI already exposes connection status and project path placeholders.
- Bridge should POST code snapshots to the session sync endpoint.

### 5. LENORY AI

- `src/services/ai.ts` → existing LENORY AI API + shared credit wallet.
- Do not create a second wallet.

### 6. Payments

- Entitlements UI is placeholder only.
- Use existing LENORY Paystack merchant + webhooks.
- Admin configures pricing from the existing admin dashboard.

### 7. Admin

- Do not invent a separate admin auth.
- Embed or link Classroom admin views from the existing LENORY admin dashboard.

## Demo flow to verify

1. Open `/login` → **Demo Lecturer**.
2. Dashboard → open **Java Programming Practical** (or create a new classroom).
3. Invite a student (email or LENORY ID).
4. Start / join the **live** session (banner or Sessions tab).
5. Toggle screen share, switch files, publish files, use chat.
6. Header → switch to **Student** → join same live room → Follow Lecturer, mobile tabs.

## Scripts

```bash
npm install
npm run dev      # http://localhost:5173
npm run build
npm run preview
```
