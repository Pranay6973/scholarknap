# Security Policy & Audit Notes

ScholarKnap is designed as a privacy-first, client-side financial planning tool with zero server-side secret storage or user tracking.

## Built-In Security Controls

1. **Strict Content Security Policy (`index.html`)**
   - `default-src 'self'`, `script-src 'self'`, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`.
   - `connect-src 'self' https://plan.gradbuddy.io` restricts outbound fetches strictly to the official GradBuddy Plan API.
   - `referrer` policy set to `no-referrer`.
2. **Runtime Schema Validation (`zod`)**
   - All GradBuddy `/health`, `/v1/colleges`, and `/v1/colleges/{unit_id}/majors` responses are parsed with Zod before entering React state.
   - Shareable URL hash snapshots (`#plan=...`) are strictly validated against `SharePayloadSchema` with length caps (max 2,000 chars) to prevent malformed state injection.
3. **URL & Protocol Hardening (`src/lib/format.ts`)**
   - `isSafeHttpsUrl()` enforces `https:` protocol and optional hostname allowlists (`uat.gradbuddy.io`, `gradbuddy.io`, `www.gradbuddy.io`), blocking `javascript:`, `data:`, and open-redirect URLs.
   - All external anchors use `target="_blank" rel="noopener noreferrer"`.
4. **Injection & XSS Prevention**
   - Zero `dangerouslySetInnerHTML`, zero `eval`, zero `new Function`, zero HTML string interpolation.
   - Appeal letter inputs pass through `sanitizeSingleLine` / `sanitizeMultiLine` stripping null bytes and control characters with length caps.
   - Downloads sanitize filenames via allowlist regex (`[^a-zA-Z0-9._-]`).
5. **Privacy-by-Default**
   - Zero authentication, zero cookies, zero analytics beacons.
   - `fetch()` calls use `credentials: 'omit'` and `referrerPolicy: 'no-referrer'`.
   - Family income is excluded from shared URL hashes unless the user explicitly toggles the privacy switch.
   - GradBuddy signed links intentionally omit family income on the server side.

## Reporting Issues

Please open a GitHub Issue on the repository for any bug or security report.
