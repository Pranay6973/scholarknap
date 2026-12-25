# Cosmo Hacks 2026 — Devpost Submission Kit

> **Submission Checklist Reminders**
> - State your division (**Middle/High School** OR **College/University**) in the **first 10 seconds** of your demo video! *(Required for prize eligibility.)*
> - Confirm your division and country in Devpost registration questions.
> - Submit by **January 18, 2027 at 4:00 PM CST** (**Jan 19, 2027 at 3:30 AM GMT+5:30**).
> - Include your public GitHub repository URL and 2–3 minute demo video URL.
> - Complete any eligible workshop attendance forms / recording takeaways for up to **+21 bonus points**!

---

## Project Title
**ScholarKnap — Optimal College Funding & Scholarship Knapsack Engine**

## Elevator Pitch
Stop guessing how to pay for college. ScholarKnap combines the live GradBuddy Plan API, an exact 0/1 Knapsack Dynamic Programming solver, and Monte Carlo repayment modeling to help students pack the highest-ROI funding stack for their real time budget.

---

## Devpost Description (Copy & Paste)

### Inspiration
Millions of high school and college students — especially first-generation and low-income families — face overwhelming college cost decisions with limited time and incomplete information. Students routinely compare sticker prices instead of real net costs, spend dozens of hours applying to low-odds national sweepstakes while missing high-ROI local grants, and overlook how much interest and salary uncertainty change post-graduation life.

Inspired by **Cosmo Hacks 2026's** theme (*Tech for Student & Community Life*) and **GradBuddy's** workshop (*"Packing Your Knapsack for College: Big Life Decisions as Optimization Problems"*), we built **ScholarKnap**.

### What It Does
- **Zero-Mock-Data, Local-First Privacy**: Starts completely blank on signup — no fake scholarships, no dummy offers, no pre-filled activity. Accounts use salted Web Crypto **PBKDF2-SHA256 (600,000 iterations)** locally with no central database storing family income.
- **Live GradBuddy College & Aid Planner**: Searches thousands of real U.S. colleges and major salaries via the live `plan.gradbuddy.io` HiGHS-WASM engine, models housing & 2+2 community college transfer strategies, and generates cryptographically signed GradBuddy plan links.
- **Exact 0/1 Knapsack Dynamic Programming Lab**: Students enter their real scholarships (manually or via formula-safe RFC-4180 CSV import), set their real application time budget (e.g., 15 hours), and choose a risk mode (`Safe` / `Balanced` / `Upside`). ScholarKnap solves the exact DP knapsack to pack the optimal subset — displaying the **Pareto Frontier**, **marginal +5 hour gain**, lock/exclude toggles, and an **`Inspect DP Math`** recurrence viewer.
- **Two-Step Grant Preservation**: Automatically fetches GradBuddy's baseline estimated institutional grant first, then appends external knapsack awards so outside scholarships never accidentally wipe out institutional aid.
- **Monte Carlo Repayment Simulator**: Runs 500 seeded trials modeling salary shocks, wage growth variance, and interest-rate drift — charting P10/P50/P90 balance curves and the probability of staying under the **10% CFPB comfort rule** and **20% GradBuddy DTI guideline**.
- **Actionable Calendar Export & Head-to-Head Compare**: Export packed scholarship deadlines as RFC-5545 **`.ics`** calendar files (with 3-day `VALARM` reminders) and snapshot up to 4 live GradBuddy offers side by side with flip-cards revealing federal vs. private loan mixes.
- **Financial Aid Appeal Studio & Privacy-First Sharing**: Generates a tailored appeal letter grounded in the student's net price gap and encodes non-PII plan snapshots into Zod-validated URL hashes (income excluded by default) for counselors, parents, and peers.

### How We Built It
- **Frontend**: React 19, TypeScript (strict mode), Vite 7, Tailwind CSS v4, Recharts
- **UI System**: **37 verbatim components** pulled directly from the official [reactbits.dev](https://reactbits.dev) registry (`MANIFEST.md` includes exact registry URLs and SHA-256 prefixes)
- **Optimization & Modeling**: Pure TypeScript Exact 0/1 Knapsack DP (`src/lib/knapsack.ts`) + deterministic Mulberry32/Box-Muller Monte Carlo simulator (`src/lib/monteCarlo.ts`)
- **External API**: Live GradBuddy Plan API (`https://plan.gradbuddy.io`: `/health`, `/v1/colleges`, `/v1/colleges/{unit_id}/majors`, `POST /v1/plan`)
- **Validation & Security**: Zod runtime schema validation, strict Content Security Policy, HTTPS/allowlist URL hardening, zero tracking cookies, zero backend secrets
- **Testing & CI**: Vitest unit test suite + ESLint + GitHub Actions CI workflow

### Intended Users
- **High school students (Grades 9–12)** comparing college offers and applying for local/priority grants.
- **College & community college transfer students** optimizing work-study, housing, and 2+2 transfer pathways.
- **First-generation & low-income families** who need clear net-price math, privacy-safe sharing, and appeal letter templates.
- **School counselors & mentors** reviewing non-PII plan snapshots with students.

### Team Members
- **[Your Name]** — Full-stack architecture, optimization engine, GradBuddy API integration, testing & design *(Solo entry — update if adding teammates from the same division!)*

### What We Learned
- **Outside scholarships can accidentally overwrite estimated institutional grants** in API planners unless you run a two-step baseline-then-stack workflow.
- **Dynamic programming over half-hour effort units** instantly reveals why local/priority grants often return 3×–8× more dollars per hour than competitive national mega-essays.
- **Accessibility and theme polarity (dark & light mode)** dramatically improve readability for students and parents reviewing dense financial tables across phones and laptops.

### Challenges We Ran Into
1. **Grant Overwrite Trap in Loan Planners**: Passing outside scholarships directly into `POST /v1/plan` replaces default estimated institutional grants. We solved this with a two-step baseline-then-stack request pipeline.
2. **Modeling Time-ROI Without Misleading Students**: Raw award dollars ignore win odds and essay hours. By framing scholarship hunting as a 0/1 knapsack with half-hour integer weights and risk-adjusted utility curves, students clearly see why local/priority awards often beat lottery-style national essays by 5× per hour.
3. **Privacy-by-Default Sharing**: Counselors and families need to review plans together without uploading sensitive financial data to a database. Zero-backend Zod-validated URL hash encoding (with income excluded by default) solves this cleanly.

### Accomplishments That We're Proud Of
- Integrating the **real live GradBuddy HiGHS-WASM engine** end to end, including cryptographically signed verification links.
- Turning the workshop's knapsack concept into a fast, interactive, mathematically optimal DP solver with live Pareto sensitivity curves.
- Using **100% verbatim official `reactbits.dev` UI components** across the entire experience.
- Passing strict TypeScript checking, unit tests, security review, and production builds with zero errors.

### What's Next
- Importing real PDF financial aid award letters via local client-side OCR parsing.
- Allowing counselors to import custom high school local scholarship CSV bulletins directly into the DP matrix.
- Adding multi-language support (Spanish, Mandarin, Vietnamese) for first-generation families.

### AI Disclosure
We used AI coding assistance during development to accelerate TypeScript scaffolding, API contract testing, unit test authoring, security auditing, and documentation. All interactive UI components come verbatim from `reactbits.dev`. We fully understand and can explain the DP knapsack algorithm, Monte Carlo simulation, GradBuddy two-step grant preservation flow, and security controls.

---

## 2.5-Minute Demo Video Script (Read Aloud!)

- **[0:00–0:15] Division + Hook**  
  *"Hi judges! I'm competing in the **[College/University OR Middle/High School]** division for Cosmo Hacks 2026. Every year, students lose billions in unclaimed aid and take on avoidable debt because they guess instead of optimizing. Meet **ScholarKnap** — powered by the live GradBuddy Plan API and exact dynamic programming."*
- **[0:15–0:55] Live GradBuddy Planner**  
  *(Show Planner tab: search UT Austin or another school, select Computer Science, slide Family Income & Hours Budget, point to `LIVE GRADBUDDY · highs-wasm` badge)*  
  *"ScholarKnap queries thousands of real U.S. colleges and major salaries directly from `plan.gradbuddy.io`. Notice our two-step grant preservation: it captures institutional aid first, then layers outside scholarships on top. Down here, our Monte Carlo simulator runs 500 trials to show P10/P50/P90 payoff bands and affordability comfort."*
  *(Briefly show the **Signed GradBuddy Plan** ticket!)*
- **[0:55–1:40] Exact Knapsack Lab**  
  *(Switch to Knapsack Lab tab, drag Application Time Budget slider from 10h to 30h, switch Safe → Balanced → Upside, lock an award)*  
  *"Inspired by GradBuddy's knapsack workshop, this solver runs an exact 0/1 Dynamic Programming knapsack over half-hour effort units. Watch the Pareto frontier and marginal +5 hour gain update instantaneously — showing students why high-odds local and priority grants often deliver 5× more dollars per hour than mega-essays."*
- **[1:40–2:10] Compare 4 Offers + Appeal & Share**  
  *(Switch to Compare tab, flip a card to show loan breakdown; switch to Appeal & Share tab, show live letter & share hash with income toggle off)*  
  *"Students can snapshot up to 4 live offers, flip each card to inspect federal vs. private loan mixes, generate a tailored financial aid appeal letter grounded in real net-price gaps, and share a zero-backend URL snapshot with counselors without exposing family income."*
- **[2:10–2:30] Close**  
  *"Built with strict TypeScript, 37 verbatim React Bits UI components, Zod validation, and full Vitest unit coverage — ScholarKnap turns paying for college from stressful guesswork into a solvable optimization problem. Thank you!"*
