# CampusPilot Security Policy & Threat Model

## Threat Model Overview

CampusPilot handles student coursework schedules, study logs, and user-provided lecture notes processed by an optional AI Study Assistant. The primary risks addressed are:

1. **API Key Exposure**: Leaking `GEMINI_API_KEY` into browser bundles or client network logs.
2. **Abuse & Denial of Wallet**: Unauthenticated, oversized, or automated floods against `/api/assistant`.
3. **Prompt Injection & Malformed Model Output**: User notes attempting to hijack assistant instructions or return unsafe/unexpected JSON structures.
4. **Cross-Site Scripting (XSS)**: Malicious HTML or script tags entered into subject titles, topic titles, or assistant outputs.
5. **Export Injection**: Malicious formulas in `.csv` exports (`=`, `+`, `-`, `@`) or broken/injected directives in `.ics` calendar exports.
6. **Tampered Client Storage**: Corrupted or manually modified `localStorage` payloads crashing the client.

## Implemented Controls

### 1. Server-Side Secret Isolation

- `GEMINI_API_KEY` is read strictly on the server inside `src/lib/assistantProxy.ts` (invoked by `api/assistant.ts` on Vercel and `server.ts` in local/Express environments).
- Zero `VITE_`-prefixed secrets exist anywhere in the codebase.
- `.env*` files are excluded from Git via `.gitignore`, with `.env.example` containing placeholders only.

### 2. Proxy Validation & Rate Limiting (`src/lib/assistantProxy.ts`)

- Enforces `POST`-only requests (`405` otherwise) and `application/json` `Content-Type` (`415` otherwise).
- Caps payload body size at 16 KB (`413`) and study input text at 4,000 characters.
- Validates request payloads with `AssistantRequestSchema` (Zod) and returns generic error messages without stack traces or internal key details.
- Enforces in-memory per-IP rate limiting (12 requests per 60 seconds, returning `429` with `Retry-After`).

### 3. Prompt-Injection Defense & Output Verification

- Wraps sanitized student material inside explicit `<student_study_material>...</student_study_material>` delimiters and instructs Gemini to treat it solely as inert academic material.
- Requests strict structured JSON (`responseSchema`) and validates the returned payload against `AssistantPayloadSchema` (Zod) before returning to the client; falls back to the deterministic offline study engine on any mismatch.

### 4. XSS, Export & Storage Hardening

- Zero uses of `dangerouslySetInnerHTML` or `innerHTML`; all content renders via React's auto-escaped text bindings after `sanitizePlainText` strips tags and control characters.
- `sanitizeCSVCell` (`src/lib/export.ts`) prefixes cells starting with `=`, `+`, `-`, `@`, `\t`, or `\r` with `'` before RFC 4180 quoting.
- `escapeICSText` escapes `\`, `;`, `,`, and newlines in `.ics` event fields.
- `loadAppState` (`src/lib/storage.ts`) parses `localStorage` inside `try/catch`, validates with `AppStateSchema` (Zod), and resets to safe defaults on corruption. Study data only—never secrets—is stored locally.

### 5. HTTP Security Headers (`vercel.json` & `server.ts`)

- `Content-Security-Policy`: `default-src 'self'` with no `unsafe-eval`, `object-src 'none'`, `frame-ancestors 'none'`.
- `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, and `Permissions-Policy`.
