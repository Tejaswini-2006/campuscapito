# CampusPilot – Smart Study & Exam Planner

- **Hackathon Challenge:** Build Smarter Ecosystems
- **Vertical:** CAMPUS ENVIRONMENT

## Problem

Students often enter exam season without a clear plan for **what** to study, **when** to study it, and **for how long**. They spend excessive time revising easy topics they already feel comfortable with, neglect high-weightage weak areas, skip spaced repetition, and discover syllabus gaps too late to recover.

## Solution

**CampusPilot** is an adaptive, priority-driven study and exam planner built for campus students. It dynamically ranks syllabus topics, splits daily available study time across competing exams, inserts spaced-repetition revision slots (+1, +3, and +7 days after completion), flags subjects at risk of running out of time, visualizes progress analytics, exports schedules to CSV/iCalendar, and provides an AI study assistant backed by a secure serverless proxy with a deterministic offline rule-based fallback.

## Architecture Diagram

```text
+-----------------------------------------------------------------------+
| Browser SPA (React 19 + TypeScript Strict + Tailwind CSS + Recharts)  |
|                                                                       |
|  App.tsx + ErrorBoundary                                              |
|    ├── hooks/useStudyPlanner.ts <---> lib/storage.ts (Zod + localStorage)
|    ├── lib/planner.ts           (deterministic priority & +1/+3/+7d)  |
|    ├── lib/risk.ts              (Safe / At Risk / Critical engine)    |
|    ├── lib/export.ts            (CSV formula-safe & RFC 5545 .ics)    |
|    └── lib/assistant.ts         (input sanitizer + offline fallback)  |
+-----------------------------------+-----------------------------------+
                                    | POST /api/assistant (JSON <= 4000 chars)
                                    v
+-----------------------------------------------------------------------+
| Serverless Proxy (api/assistant.ts on Vercel / server.ts on Express)  |
|  - Method/Content-Type/Body-size checks + Per-IP Rate Limiter         |
|  - Zod request validation + <student_study_material> prompt isolation |
|  - Server-only GEMINI_API_KEY -> @google/genai (gemini-4-hydrogen)    |
|  - Zod output validation + generic error responses                    |
+-----------------------------------------------------------------------+
```

## Security Measures

- **No Client-Side Secrets:** `GEMINI_API_KEY` is read strictly on the server (`api/assistant.ts` / `server.ts`), never prefixed with `VITE_` or bundled into browser JS.
- **Hardened Proxy:** Enforces `POST`-only, `application/json`, 16 KB body limit, 4,000-character input cap, Zod schema checks, per-IP rate limiting (12 req/min), and generic error messages.
- **Prompt-Injection Defense:** Wraps notes in `<student_study_material>` delimiters, enforces structured JSON output (`responseSchema`), and validates responses with Zod before rendering.
- **XSS, Export & Storage Hardening:** Zero `dangerouslySetInnerHTML`/`innerHTML`, plain-text sanitization, CSV formula-injection neutralization (`=`, `+`, `-`, `@`, `\t`, `\r`), RFC 5545 `.ics` escaping, Zod-validated `localStorage` corruption recovery, and strict CSP/security headers in `vercel.json`. See `SECURITY.md` for full details.

## Priority & Scheduling Algorithm

Each incomplete topic is scored daily using:

$$\text{priority} = \frac{\text{weightage} \times \text{difficulty} \times (6 - \text{confidence})}{\max(\text{daysLeft}, 1)}$$

Where:

- `weightage` $\in \{1..5\}$ — exam mark importance
- `difficulty` $\in \{1..5\}$ — conceptual complexity
- `confidence` $\in \{1..5\}$ — student's current mastery (lower confidence amplifies priority via `6 - confidence`)
- `daysLeft` — calendar days remaining until the subject's exam date (clamped to $\ge 1$)

### Working Methodology

1. **Effort Estimation:** Remaining effort is estimated as $\max(0.5,\ \text{difficulty} \times (6 - \text{confidence}) \times 0.35 - \text{loggedHours})$.
2. **Spaced Repetition (+1 / +3 / +7 Days):** Completed topics automatically schedule 30-minute revision slots 1, 3, and 7 days later (capped at the exam date).
3. **Proportional Daily Allocation:** After placing revision slots, remaining daily hours are distributed across active incomplete topics proportionally by priority in `0.25h` increments, never exceeding exam dates.
4. **Risk Detection (`src/lib/risk.ts`):** Compares hours needed against contention-adjusted available hours before each exam:
   - **Safe:** `hoursNeeded <= 85%` of available hours
   - **At Risk:** `hoursNeeded` between `85%` and `115%` of available hours
   - **Critical:** `hoursNeeded > 115%` of available hours, or exam passed with incomplete topics

## Tech Stack

- **Frontend:** React 19, TypeScript (`strict: true`), Vite, Tailwind CSS v4, Recharts, Lucide React, Zod
- **Serverless / Backend Proxy:** Vercel Serverless Function (`api/assistant.ts`) & Express (`server.ts`) + `@google/genai`
- **Tooling & Testing:** ESLint, Prettier, Vitest + `@vitest/coverage-v8`

## Assumptions

- Daily study hours (`0.5`–`16` hrs/day) apply consistently across days until exam dates.
- Revision slots require `0.5h` each and are only scheduled on or before the subject's exam date.
- All dates use local calendar `YYYY-MM-DD` arithmetic to prevent timezone day-shift bugs.
- `GEMINI_API_KEY` is optional; if unset or unavailable, the assistant automatically switches to its deterministic offline rule-based study guide generator.

## Setup & Run Instructions

1. **Install dependencies**
   ```bash
   npm install
   ```
2. **Configure optional server-side Gemini API key**
   ```bash
   cp .env.example .env
   # Set GEMINI_API_KEY in .env (never commit .env)
   ```
3. **Start full-stack dev server (port 3000)**
   ```bash
   npm run dev
   ```

## Quality, Lint, Typecheck & Test Instructions

```bash
npm run lint          # ESLint (0 warnings allowed)
npm run typecheck     # TypeScript strict compiler check
npm test              # Vitest unit tests (33 tests)
npm run test:coverage # Vitest suite with v8 coverage report
npm run build         # Production Vite build
```

## Deployment (Vercel)

1. Push the repository to GitHub/GitLab/Bitbucket and import it into Vercel.
2. Keep the default Vite framework preset (`npm run build` -> `dist`); `api/assistant.ts` is automatically deployed as a Vercel Serverless Function at `/api/assistant`, and `vercel.json` applies the CSP and security headers.
3. In **Vercel Project Settings -> Environment Variables**, add `GEMINI_API_KEY` (server-side only—do **not** prefix with `VITE_`).
4. Deploy and open your live URL.

## Live URL

`https://your-campuspilot-deployment.vercel.app` _(placeholder — update after deploying)_
