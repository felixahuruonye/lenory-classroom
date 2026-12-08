# LENORY CLASSROOM

Live digital teaching and practical-learning platform. Frontend prototype for the LENORY ecosystem.

## Stack

- React 18 + TypeScript
- Vite
- Tailwind CSS
- React Router 6
- TanStack Query
- Lucide icons

## Quick start

```bash
cd lenory-classroom
npm install
npm run dev
```

Open http://localhost:5173

### Demo accounts

| Role     | Email / ID                                      | Notes                          |
|----------|-------------------------------------------------|--------------------------------|
| Lecturer | `adeola.okonkwo@unilag.edu.ng`                  | Full classroom management      |
| Student  | `chioma.eze@student.unilag.edu.ng` / LEN-90122  | Join sessions, follow code     |

Use the **Demo Lecturer** / **Demo Student** buttons on the login page, or the role switcher in the header.

Any password works in mock mode.

## Routes

| Path | Description |
|------|-------------|
| `/login` | Sign in (mock + Google placeholder) |
| `/auth/callback` | OAuth callback placeholder |
| `/dashboard` | Lecturer / student dashboard |
| `/classrooms` | Classroom list |
| `/classrooms/create` | Create classroom |
| `/classrooms/:id` | Classroom management (tabs) |
| `/classrooms/:id/live` | **Live practical classroom** |
| `/invitations` | Accept / decline invitations |
| `/profile` | Profile, theme, demo role switch |

## Architecture

```
src/
  components/ui/     # Button, Card, Modal, Toast, Input, Badge, …
  contexts/          # Auth, Theme
  data/mock.ts       # Realistic demo data (Java practicals, students, chat)
  layouts/           # App shell
  pages/             # Route screens
  services/          # auth, classroom, ai — mock implementations
  types/             # Shared TypeScript interfaces
  lib/utils.ts       # cn(), formatters
```

### Service layer (integration points)

All backend calls go through `src/services/*`.

- **auth.ts** — Replace `MockAuthService` with Supabase Auth (same project as LENORY AI).
- **classroom.ts** — Replace mock store with `fetch` to planned endpoints (`/api/classroom/...`). Base URL: `VITE_API_BASE_URL`.
- **ai.ts** — Wire to existing LENORY AI backend + shared credit balance.

Documented endpoint contracts are listed on `classroomService.endpoints`.

### Live classroom

- Role-aware UI (lecturer controls vs student view)
- Screen share panel (mock WebRTC placeholder)
- Code sync viewer with syntax-friendly mono font, line numbers, Follow Lecturer
- File explorer + publish toggles for lecturers
- LENORY Classroom Bridge connection panel (mock connected state)
- Chat + participants
- Mobile tabbed UI (Screen / Code / Chat / People)
- Classroom AI assistant drawer (mock responses)

### What is intentionally mock / future

- Real screen sharing (WebRTC)
- LENORY Classroom Bridge desktop app
- Mobile Java IDE execution
- Paystack payments / entitlements
- Recording & transcripts (LENORY Live)
- Supabase Auth & Realtime

## Design

- Dark / light themes
- Brand indigo (`brand-*` Tailwind tokens)
- Mobile-first student experience, desktop-first lecturer experience
- PWA-ready HTML meta (installable where supported)

## Next developer checklist

1. Connect Supabase Auth using existing LENORY project (anon key only).
2. Implement REST/Realtime endpoints matching `classroomService.endpoints`.
3. Replace in-memory arrays in `classroom.ts` with API calls.
4. Integrate WebRTC or Bridge for screen + code sync.
5. Embed admin views into existing LENORY admin dashboard.
6. Activate Paystack via existing merchant account when pricing is configured.
