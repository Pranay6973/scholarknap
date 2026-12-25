# Security Policy & Audit Notes

ScholarKnap is designed as a privacy-first, local-first financial planning application with **zero backend database**, **zero third-party tracking**, and **zero centralized admin attack surface**.

## Built-In Security Controls

1. **Client-Side Account Isolation (`src/lib/auth.ts`)**
   - Passwords are salted (`crypto.getRandomValues`, 16 bytes) and hashed via Web Crypto **PBKDF2-SHA256** (`600,000` iterations, OWASP guidance). Legacy `120,000`-iteration accounts upgrade opportunistically on sign-in.
   - Generic error messages + dummy PBKDF2 derivation prevent account enumeration and timing differences.
   - Constant-time digest comparison (`constantTimeEqual`).
   - Strict Zod schemas validate accounts, sessions, profiles, scholarships, offers, and activity entries on load, with `JSON.parse` revivers stripping prototype-pollution keys (`__proto__`, `constructor`, `prototype`).
   - Password hashes and salts are **never** logged, included in JSON backups, or placed in share links.
   - **No `/admin` route by design**: because ScholarKnap has no central server or multi-tenant DB, a client-side admin route would be insecure theater. Self-service audit/export/reset/delete controls live inside each user's own `Activity & Account` view.
2. **Strict Content Security Policy (`index.html`)**
   - `default-src 'self'`, `script-src 'self'`, `img-src 'self' data:`, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`.
   - `connect-src 'self' https://plan.gradbuddy.io` restricts outbound fetches exclusively to the official GradBuddy Plan API.
   - `referrer` policy set to `no-referrer`.
3. **API, CSV, & Calendar Hardening**
   - `gradbuddyClient.ts` verifies `Content-Type: application/json`, Zod-parses `/health`, `/v1/colleges`, `/v1/colleges/{id}/majors`, and `/v1/plan` top-level responses, and sanitizes error text.
   - `KnapsackLabView.tsx` uses a quoted-field RFC-4180 CSV parser with `neutralizeCsvFormula()` defense against spreadsheet formula injection (`=`, `+`, `-`, `@`, `\t`, `\r`) and a hard cap of 200 items (`knapsack.ts` also enforces this cap).
   - `icsExport.ts` produces RFC-5545 calendar reminders with CRLF/control-char stripping, 75-char line folding, UTC-safe date parsing, and `isSafeHttpsUrl()` re-validation.
4. **URL & XSS Hardening (`src/lib/format.ts`)**
   - `isSafeHttpsUrl()` enforces `https:`, rejects embedded credentials (`username`/`password`), restricts ports to default `443` for allowlisted hosts (`uat.gradbuddy.io`, `gradbuddy.io`, `www.gradbuddy.io`), and blocks `javascript:`/`data:` URLs.
   - Zero `dangerouslySetInnerHTML`, zero `eval`, zero `new Function`.
   - External links use `target="_blank" rel="noopener noreferrer"`.
5. **Production Deployment Note**
   - Host/CDN deployments should additionally emit HTTP headers: `Content-Security-Policy` (adding `frame-ancestors 'none'; upgrade-insecure-requests`), `X-Content-Type-Options: nosniff`, `Permissions-Policy`, `Strict-Transport-Security`, and `Cross-Origin-Opener-Policy: same-origin`.

## Note on Local-First Storage

Because there is no server backend, financial profiles are stored in plaintext browser `localStorage` on the user's device. Local account authentication protects casual shared-device browsing rather than replacing a server-side multi-tenant database.

## Reporting Issues

Please open a GitHub Issue on the repository for any bug or security report.
