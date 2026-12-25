<p align="center">
  <img src="public/favicon.svg" alt="ScholarKnap logo" width="84" height="84" />
</p>

<h1 align="center">ScholarKnap</h1>

<p align="center">
  <strong>Pack your optimal college funding stack.</strong><br/>
  <a href="https://scholarknap.vercel.app/">Live Demo</a> &middot;
  <a href="SECURITY.md">Security</a> &middot;
  <a href="LICENSE">MIT License</a>
</p>

> **Built and engineered by Pranay Gupta** (Class 10, India — **Middle / High School** division)  
> Built for **Cosmo Hacks 2026** (*Tech for Student & Community Life* + **GradBuddy Track**).

ScholarKnap helps high school students, college students, first-generation families, and counselors replace guesswork with math when paying for college. It pairs the **live GradBuddy Plan API (`plan.gradbuddy.io`, HiGHS-WASM optimization engine)** with an **exact 0/1 Dynamic Programming Scholarship Knapsack solver**, **Monte Carlo repayment uncertainty modeling**, a **multi-offer comparator**, a **financial aid appeal letter studio**, and **privacy-first shareable snapshots**.

---

## Why This Matters

Students and families routinely face three traps:
1. **Comparing sticker price instead of true net cost** — ignoring institutional grants, free-tuition programs, housing choices, and 2+2 community college transfer paths.
2. **Wasting limited time on low-odds national sweepstakes** — instead of packing high-ROI local, civic, state-priority, and department grants into a realistic application time budget.
3. **Under-estimating post-grad interest and salary variance** — and missing the opportunity to request a data-backed financial aid re-evaluation.

ScholarKnap addresses all three in one fast, local-first, privacy-first web application with **zero mock data**.

---

## Architecture

```mermaid
flowchart LR
    U[Student / Counselor] --> UI["React 19 + TypeScript UI\n(Light & Dark Monochrome Shell)"]
    UI --> GB["GradBuddy Plan API\nplan.gradbuddy.io (HiGHS-WASM)"]
    UI --> DP["Exact 0/1 Knapsack DP\nsrc/lib/knapsack.ts"]
    UI --> MC["Monte Carlo Simulator\nsrc/lib/monteCarlo.ts"]
    UI --> AP["Appeal Letter Studio\nsrc/lib/appealLetter.ts"]
    UI --> SH["Zero-PII URL Hash Share\nsrc/lib/shareState.ts"]
    GB -->|Two-step grant preservation| DP
    DP --> MC
```

### Key Technical Highlights
- **Live GradBuddy Plan API Integration** (`src/lib/gradbuddyClient.ts`)
  - Loads real U.S. colleges (`GET /v1/colleges`) and major salaries (`GET /v1/colleges/{unit_id}/majors`).
  - Solves optimal loan allocations and repayment schedules (`POST /v1/plan`) with cryptographically signed `uat.gradbuddy.io` verification links.
  - Implements **two-step grant preservation**: captures GradBuddy's baseline estimated institutional grant first, then appends ScholarKnap's scholarship stack so outside awards never overwrite institutional aid.
  - Fails honestly with zero fake fallback numbers if the API is unreachable or rejects a degree combination; accurately parses over-budget `no-plan` responses instead of displaying misleading zeroes.
- **Exact 0/1 Dynamic Programming Knapsack Solver** (`src/lib/knapsack.ts`)
  - Directly inspired by GradBuddy's *"Packing Your Knapsack for College"* workshop.
  - Integer half-hour effort weights for guaranteed optimality (`O(N × W)`), renewability across degree years, eligibility tag filtering, lock/exclude overrides, and risk modes (`Safe`, `Balanced`, `Upside`).
  - Computes the live **Pareto Frontier** (Hours vs. Expected Savings vs. Estimated Debt) and **Marginal +5 Hour ROI**.
- **Deterministic Monte Carlo Repayment Engine** (`src/lib/monteCarlo.ts`)
  - Seeded Mulberry32 PRNG + Box-Muller Gaussian sampling across 500–600 graduation paths.
  - Models salary shock, wage growth uncertainty, and APR drift — outputting P10/P50/P90 balance curves and the probability of staying below the **10% CFPB comfort rule** and **20% GradBuddy DTI guideline**.

---

## Project Structure

```text
scholarknap/
├── .github/workflows/ci.yml   # Automated typecheck, lint, test, and build CI
├── public/favicon.svg         # Monochrome brand mark
├── src/
│   ├── components/            # App shell, views, modals, and brand logo
│   │   └── reactbits/         # Motion and interactive UI primitives
│   ├── data/                  # Domain constants and eligibility tags
│   ├── lib/                   # Core engines (Knapsack DP, Monte Carlo, API, auth)
│   │   └── __tests__/         # Vitest unit and security test suites
│   ├── types/                 # Strict TypeScript API contracts
│   ├── App.tsx                # Application state and view orchestration
│   └── index.css              # Design tokens and Light/Dark themes
├── index.html                 # Strict CSP and metadata
├── SECURITY.md                # Security architecture and audit notes
├── LICENSE                    # MIT License
└── package.json
```

---

## Features

- [x] Product landing page with custom monochrome vector brand mark (`BrandLogo.tsx` + `public/favicon.svg`)
- [x] Client-side Sign Up / Log In with salted Web Crypto **PBKDF2-SHA256** password hashing (600,000 iterations)
- [x] 3-step onboarding pulling real U.S. colleges and majors live from `plan.gradbuddy.io`
- [x] **Zero mock data**: workspaces start completely empty until the user adds real scholarships or imports CSV
- [x] Live GradBuddy Plan API integration (`plan.gradbuddy.io`: colleges, majors, optimal loan engine, signed links)
- [x] Two-step grant preservation (keeps estimated institutional aid when adding outside scholarships)
- [x] Exact 0/1 Dynamic Programming Scholarship Knapsack solver with Pareto Frontier and Marginal +5hr gain
- [x] 2+2 Community College Transfer savings overlay synced across KPIs, Planner, and Compare tabs
- [x] Deterministic 500-trial Monte Carlo repayment uncertainty simulator (P10 / P50 / P90)
- [x] Multi-offer comparator (up to 4 saved real GradBuddy offers) with flip-cards and grouped bar chart
- [x] Parameterized Financial Aid Appeal Letter studio (copy + `.txt` download)
- [x] Privacy-first zero-backend shareable URL hash snapshots (`#plan=...`, income excluded by default)
- [x] Real activity log (empty until user acts), JSON backup export, reset data, and delete account controls
- [x] Responsive Light Mode and Dark Mode with crisp monochrome architectural styling

---

## Local Development

```bash
npm install
npm run dev
```

### Verification Commands

```bash
npm run typecheck   # Strict TypeScript check
npm run lint        # ESLint check (--max-warnings 0)
npm test            # Vitest unit tests (knapsack DP, Monte Carlo, API parsing, security)
npm run build       # Production Vite build
```

---

## Privacy & Security

- **Zero backend / zero trackers**: family income stays inside your browser and direct HTTPS requests to `plan.gradbuddy.io`, with local-first client-side account isolation.
- **Strict Content Security Policy** in `index.html` restricting `connect-src` exclusively to `'self'` and `https://plan.gradbuddy.io`.
- **Safe URL, CSV, & input validation**: Zod schemas validate API responses and URL hash share payloads (`#plan=...`); income is **excluded by default** from share links and signed GradBuddy links. External links enforce `https:` and host allowlists.
- See [`SECURITY.md`](SECURITY.md) for full details.

---

## Credits & Acknowledgments

- **GradBuddy Plan API** (`plan.gradbuddy.io`) — live college costs, major salaries, and HiGHS-WASM optimization engine.
- **Interactive UI Primitives** — selected components sourced from [reactbits.dev](https://reactbits.dev) (see [`src/components/reactbits/MANIFEST.md`](src/components/reactbits/MANIFEST.md)).
- **Core Stack** — React 19, TypeScript, Vite 7, Tailwind CSS v4, Recharts, Zod v4, Lucide Icons, GSAP, Motion, and Vitest.

---

## AI Disclosure (Cosmo Hacks 2026)

AI coding assistance was used during development to scaffold TypeScript modules, write unit tests, verify the GradBuddy API contract, audit security checks, and draft documentation. All core algorithms (0/1 Knapsack DP, Monte Carlo simulation, grant-preserving API flow, and input/CSV/ICS sanitization) are covered by automated Vitest suites and documented directly in source.

---

## License

MIT License — see [`LICENSE`](LICENSE).
