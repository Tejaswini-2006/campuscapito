# CampusPilot – Smart Study & Exam Planner

- **Hackathon Challenge:** Build Smarter Ecosystems
- **Vertical:** CAMPUS ENVIRONMENT

## Problem
Students often enter exam season without a clear plan for **what** to study, **when** to study it, and **for how long**. They spend excessive time revising easy topics they already feel comfortable with, neglect high-weightage weak areas, skip spaced repetition, and discover syllabus gaps too late to recover.

## Solution
**CampusPilot** is an adaptive, priority-driven study and exam planner built for campus students. It dynamically ranks syllabus topics, splits daily available study time across competing exams, inserts spaced-repetition revision slots (+1, +3, and +7 days after completion), flags subjects at risk of running out of time, visualizes progress analytics, and provides an AI study assistant backed by Gemini with a deterministic offline rule-based fallback.

## Priority & Scheduling Algorithm
Each incomplete topic is scored daily using:

$$\text{priority} = \frac{\text{weightage} \times \text{difficulty} \times (6 - \text{confidence})}{\max(\text{daysLeft}, 1)}$$

Where:
- `weightage` $\in \{1..5\}$ — exam mark importance
- `difficulty` $\in \{1..5\}$ — conceptual complexity
- `confidence` $\in \{1..5\}$ — student's current mastery (lower confidence amplifies priority via `6 - confidence`)
- `daysLeft` — calendar days remaining until the subject's exam date (clamped to $\ge 1$)

### Working Methodology
1. **Effort Estimation:** Each incomplete topic estimates remaining effort from $\max(0.5,\ \text{difficulty} \times (6 - \text{confidence}) \times 0.35 - \text{loggedHours})$.
2. **Spaced Repetition (+1 / +3 / +7 Days):** When a topic is marked completed (or finishes in the simulated timeline), 30-minute revision slots are scheduled 1, 3, and 7 days later (capped at the exam date).
3. **Proportional Daily Allocation:** After placing that day's revision slots, remaining daily available hours are distributed across active incomplete topics in proportion to their priority score (in 0.25h increments), strictly respecting each subject's exam cutoff.
4. **Automatic Replanning:** Marking a topic complete, logging study hours, changing confidence, or adjusting daily hours immediately recalculates the full schedule and subject risk labels.
5. **Risk Detection (`src/lib/risk.ts`):** Estimates contention-adjusted available hours per subject before its exam date and classifies subjects as:
   - **Safe:** `hoursNeeded <= 85%` of available hours
   - **At Risk:** `hoursNeeded` between `85%` and `115%` of available hours
   - **Critical:** `hoursNeeded > 115%` of available hours, or exam passed with incomplete topics

## Tech Stack
- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, Lucide React
- **Analytics Charts:** Recharts
- **Backend Proxy:** Express + `@google/genai` (`gemini-4-hydrogen`) for server-side study guide generation + deterministic offline rule-based fallback
- **Testing:** Vitest
- **Persistence & Export:** Browser `localStorage`, RFC 4180 `.csv`, RFC 5545 `.ics`

## Assumptions
- Daily study hours (`0.5`–`16` hrs/day) apply consistently across days until exam dates.
- Revision slots require `0.5h` each and are only scheduled on or before the subject's exam date.
- All dates use local calendar `YYYY-MM-DD` arithmetic to prevent timezone day-shift issues.
- The `GEMINI_API_KEY` environment variable is optional; if omitted or offline, CampusPilot generates summaries, key points, and 5 MCQs locally using keyword-frequency and sentence-scoring rules.

## Setup & Run Instructions
1. **Install dependencies**
   ```bash
   npm install
   ```
2. **Configure optional Gemini API key**
   ```bash
   cp .env.example .env
   # Set GEMINI_API_KEY in .env (never commit .env)
   ```
3. **Start development server (port 3000)**
   ```bash
   npm run dev
   ```
4. **Build and run production bundle**
   ```bash
   npm run build
   npm start
   ```

## Test Instructions
Run the Vitest unit test suite (14 tests covering `src/lib/planner.ts` and `src/lib/risk.ts`):
```bash
npm test
```

## Deployed URL
`https://your-campuspilot-deployment.example.com` *(placeholder — update after deploying)*
