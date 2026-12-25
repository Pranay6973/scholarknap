# ScholarKnap

> **Pack your optimal college funding stack.**  
> **Live Demo:** [https://scholarknap.vercel.app/](https://scholarknap.vercel.app/)  
> **Built and engineered by Pranay Gupta** (Class 10, India — **Middle / High School** division)  
> Built for **Cosmo Hacks 2026** (*Tech for Student & Community Life* + **GradBuddy Track**).

ScholarKnap helps high school students, college students, first-generation families, and counselors replace guesswork with math when paying for college. It pairs the **live GradBuddy Plan API (`plan.gradbuddy.io`, HiGHS-WASM optimization engine)** with an **exact 0/1 Dynamic Programming Scholarship Knapsack solver**, **Monte Carlo repayment uncertainty modeling**, a **multi-offer comparator**, a **financial aid appeal letter studio**, and **privacy-first shareable snapshots**.

Every interactive UI component is sourced **verbatim** from the official [reactbits.dev](https://reactbits.dev) registry (`src/components/reactbits/MANIFEST.md`).

---

## Why This Matters

Students and families routinely face three traps:
1. **Comparing sticker price instead of true net cost** (ignoring institutional grants, free-tuition programs, housing options, and 2+2 community college transfer paths).
2. **Wasting limited time on low-odds national sweepstakes** instead of packing high-ROI local, civic, state-priority, and department grants into their real application time budget.
3. **Under-estimating post-grad interest and salary variance** — and missing the opportunity to request a data-backed financial aid re-evaluation.

ScholarKnap solves all three in one fast, local-first, privacy-first web application with **zero mock data**.

---

## Architecture

```mermaid
flowchart LR
    U[Student / Counselor] --> RB["React Bits UI Shell\n(37 Verbatim Components)"]
    RB --> GB["GradBuddy Plan API\nplan.gradbuddy.io (HiGHS-WASM)"]
    RB --> DP["Exact 0/1 Knapsack DP\nsrc/lib/knapsack.ts"]
    RB --> MC["Monte Carlo Simulator\nsrc/lib/monteCarlo.ts"]
    RB --> AP["Appeal Letter Studio\nsrc/lib/appealLetter.ts"]
    RB --> SH["Zero-PII URL Hash Share\nsrc/lib/shareState.ts"]
    GB -->|Two-step grant preservation| DP
    DP --> MC
```

### Key Technical Highlights
- **Live GradBuddy Plan API Integration** (`src/lib/gradbuddyClient.ts`)
  - Loads thousands of real U.S. colleges (`GET /v1/colleges`) and major salaries (`GET /v1/colleges/{unit_id}/majors`).
  - Solves optimal loan allocations & repayment schedules (`POST /v1/plan`) with cryptographically signed `uat.gradbuddy.io` verification links.
  - Implements **two-step grant preservation**: captures GradBuddy's baseline estimated institutional grant first, then appends ScholarKnap's scholarship stack so outside awards never overwrite institutional aid.
  - Clear, honest error handling with zero fake fallback numbers if the API is unreachable or rejects a degree combination; parses over-budget `no-plan` responses without showing fake zeroes.
- **Exact 0/1 Dynamic Programming Knapsack Solver** (`src/lib/knapsack.ts`)
  - Directly inspired by GradBuddy's *"Packing Your Knapsack for College"* workshop.
  - Integer half-hour effort weights for guaranteed optimality (`O(N × W)`), renewability over degree years, eligibility tag filtering, lock/exclude overrides, and risk modes (`Safe`, `Balanced`, `Upside`).
  - Computes the live **Pareto Frontier** (Hours vs. Expected Savings vs. Estimated Debt) and **Marginal +5 Hour ROI**.
- **Deterministic Monte Carlo Repayment Engine** (`src/lib/monteCarlo.ts`)
  - Seeded Mulberry32 PRNG + Box-Muller Gaussian sampling across 500–600 graduation paths.
  - Models salary shock, wage growth uncertainty, and APR drift — outputting P10/P50/P90 balance curves and the probability of staying below the **10% CFPB comfort rule** and **20% GradBuddy DTI guideline**.
- **Verbatim React Bits UI Library** (`src/components/reactbits/`)
  - 37 official TS-TW components fetched directly from `https://reactbits.dev/r/{Name}-TS-TW.json` with SHA-256 verification recorded in [`MANIFEST.md`](src/components/reactbits/MANIFEST.md).
  - Includes `PillNav`, `Aurora`, `ClickSpark`, `SplitText`, `BlurText`, `ShinyText`, `BorderGlow`, `SpotlightCard`, `ElasticSlider`, `RubberSegment`, `SpringCheck`, `SquishSwitch`, `GlideSelect`, `SpecularButton`, `FuseButton`, `HoldButton`, `StarBorder`, `Counter`, `SloshGauge`, `ContextMeter`, `ActivityRibbon`, `FlipCard`, `TearTicket`, `Stepper`, `StatusMark`, `LatticeLoader`, `SwipeToast`, and more.

---

## Features Status

- [x] Product Landing Page with custom vector brand logo (`src/components/BrandLogo.tsx` + `public/favicon.svg`)
- [x] Client-side Sign Up / Log In with salted Web Crypto **PBKDF2-SHA256** password hashing (600,000 iterations)
- [x] 3-step First-Time Onboarding pulling real U.S. colleges & majors live from `plan.gradbuddy.io`
- [x] **Zero mock data anywhere**: workspaces start completely empty until the user adds real scholarships or imports CSV
- [x] Live GradBuddy Plan API integration (`plan.gradbuddy.io`: colleges, majors, optimal loan engine, signed links)
- [x] Two-step grant preservation (keeps estimated institutional aid when adding outside scholarships)
- [x] Exact 0/1 Dynamic Programming Scholarship Knapsack solver + Pareto Frontier + Marginal +5hr gain
- [x] 2+2 Community College Transfer savings overlay synced across KPIs, Planner, and Compare tabs
- [x] Deterministic 500-trial Monte Carlo repayment uncertainty simulator (P10 / P50 / P90)
- [x] Multi-offer comparator (up to 4 saved real GradBuddy offers) with flip-cards and grouped bar chart
- [x] Parameterized Financial Aid Appeal Letter studio (copy + `.txt` download)
- [x] Privacy-first zero-backend shareable URL hash snapshots (`#plan=...`, income excluded by default)
- [x] Real Activity Log (empty until user acts), JSON Backup Export, Reset Data, & Delete Account controls
- [x] Full animated Dark Mode & Light Mode toggle with responsive mobile & desktop layouts
- [x] Live Demo URL: [https://scholarknap.vercel.app/](https://scholarknap.vercel.app/)

## Local Development

```bash
npm install
npm run dev
```

### Verification Commands

```bash
npm run typecheck   # Strict TypeScript check
npm run lint        # ESLint check
npm test            # Vitest unit tests (knapsack DP, Monte Carlo, security)
npm run build       # Production Vite build
```

---

## Privacy & Security

- **Zero backend / zero login / zero trackers**: family income stays inside your browser and direct HTTPS requests to `plan.gradbuddy.io`.
- **Strict Content Security Policy** in `index.html` restricting `connect-src` exclusively to `'self'` and `https://plan.gradbuddy.io`.
- **Safe URL & input validation**: Zod schemas validate all API responses and URL hash share payloads (`#plan=...`); income is **excluded by default** from share links and signed GradBuddy links. External links enforce `https:` and host allowlists.
- See [`SECURITY.md`](SECURITY.md) for full details.

---

## AI Disclosure (Cosmo Hacks 2026)

AI coding assistance was used during development to scaffold TypeScript modules, write unit tests, verify the GradBuddy API contract, audit security checks, and draft documentation. Every UI component in `src/components/reactbits/` was pulled verbatim from the official `reactbits.dev` registry. All algorithms (0/1 Knapsack DP, Monte Carlo simulation, grant-preserving API flow, and security sanitization) are tested via Vitest and explained in the source code and demo script.

---

## License

MIT License — see [`LICENSE`](LICENSE).
