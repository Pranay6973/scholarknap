# ScholarKnap — Confident 2:25 Voiceover Script (Cosmo Hacks 2026)

> **Recording Tips**
> - Match this script to **`demo/scholarknap-demo-dark.mp4`** (~2:25, recorded **100% in Dark Mode**, zero theme toggling!).
> - Sit upright, speak **slightly slower than normal**, smile slightly on your opening line, and actually **pause for the full beat** on every `[PAUSE]` marker — pauses make you sound calm, senior, and authoritative.
> - **REQUIRED BY COSMO HACKS RULES:** State your real division (**College/University** *or* **Middle/High School**) right in line 1!
> - **Free recording tool:** Audacity, OBS, or Windows Sound Recorder → drop audio directly underneath `demo/scholarknap-demo-dark.mp4` in CapCut / DaVinci Resolve / Clipchamp.

---

## **[0:00 – 0:18] Hook & Division (Strong, Calm Opener)**

> "Hi judges. I'm **[Your Name]**, competing in the **[College/University OR Middle/High School]** division for Cosmo Hacks 2026."
> `[PAUSE 1s]`
> "Every single year, students leave **billions** of dollars in unclaimed aid on the table — not because scholarships don't exist, but because they **guess** instead of optimizing."
> `[PAUSE 1s]`
> "This is **ScholarKnap** — a real, zero-mock-data product that turns paying for college into a **solvable optimization problem**."

---

## **[0:18 – 0:38] Landing Page, Privacy & Modes**

*(Video shows: Dark Mode Landing Page → slow scroll through features & workflow)*

> "ScholarKnap is built around three principles: **real data**, **exact math**, and **strict privacy**."
> `[PAUSE 0.8s]`
> "It supports **both** an obsidian Dark Mode — shown here throughout the demo — and a full editorial Light Mode for daylight readability."
> "Unlike typical hackathon calculators, there are **zero mock offers**, **zero fake scholarships**, **zero trackers**, and **no centralized database** storing a student's family income."

---

## **[0:38 – 1:05] Private Account & 3-Step Live Onboarding**

*(Video shows: Create Account → PBKDF2 hashing → Step 1 Division → Step 2 live search `The University of Texas at Austin` → Step 3 real budget)*

> "Watch how a real student starts."
> `[PAUSE 0.5s]`
> "When you create an account, passwords are salted and hashed locally using Web Crypto **PBKDF2-SHA256** with **600,000 iterations** — OWASP recommended."
> `[PAUSE 0.8s]`
> "Onboarding walks through three steps: division and residency, **live search** across thousands of real U.S. colleges from the **GradBuddy Plan API**, and your real household budget."
> "I'm choosing **The University of Texas at Austin** with Computer Science — every major and salary projection comes straight from the live API."

---

## **[1:05 – 1:35] Empty Workspace → Live GradBuddy HiGHS-WASM Calculation**

*(Video shows: Empty KPIs `—` → Full untruncated university header → click `Calculate Live Plan` → live result, ContextMeter, SloshGauge, Monte Carlo fan chart, signed ticket)*

> "Notice this workspace starts **completely empty** — dashes across every metric, zero fake numbers."
> `[PAUSE 0.6s]`
> "Now I click **Calculate Live Plan**."
> `[PAUSE 1.2s — let the live calculation appear!]`
> "In real time, GradBuddy's **HiGHS-WASM engine** computes tuition, estimated institutional grants, starting salary, and federal-versus-private loan allocation — and returns a **cryptographically signed** verification link."
> `[PAUSE 0.6s]`
> "On top of that, our **500-trial Monte Carlo simulator** models salary shocks, wage growth, and rate drift — showing your **P10, P50, and P90** payoff curves and debt-to-income comfort score."

---

## **[1:35 – 2:05] Personal 0/1 Knapsack Lab + DP Math + `.ics` Calendar Export**

*(Video shows: Knapsack Lab empty state → add 2 real scholarships → Pareto Frontier updates → click `Inspect DP Math` → toggle `Safe/Balanced/Upside` → `Export Deadlines (.ics)`)*

> "Here is what makes ScholarKnap truly **unique** — inspired by GradBuddy's *'Packing Your Knapsack for College'* workshop."
> `[PAUSE 0.8s]`
> "Students add the real scholarships they qualify for — or import a counselor's CSV, protected against **spreadsheet formula injection**."
> "Every entry triggers our **exact 0/1 Dynamic Programming Knapsack solver** using half-hour integer weights — computing the provably optimal funding stack for your real time budget."
> `[PAUSE 0.6s]`
> "You can inspect the exact **DP recurrence math**, switch between **Safe**, **Balanced**, and **Upside** risk modes, **save two-step grant preservation** so outside awards never wipe out institutional aid, and **export deadlines as an `.ics` calendar file** straight into Google or Apple Calendar."

---

## **[2:05 – 2:22] Compare Offers, Appeal Studio & Real Security Audit**

*(Video shows: Compare flip-card → Appeal letter & zero-PII share link → Activity & Local Security Audit)*

> "Snapshot up to **four** live offers and flip each card to compare exact loan mixes."
> "Draft a personalized **Financial Aid Appeal Letter** grounded in your real net-price gap, and share a **zero-PII URL snapshot** where family income is **excluded by default**."
> `[PAUSE 0.6s]`
> "Finally, the **Activity and Security Audit** panel logs **only** real actions you performed — zero credentials leaked, zero central admin database to breach."

---

## **[2:22 – 2:30] Confident Close**

> "Built with strict TypeScript, Zod validation, hardened Content Security Policy, 17 passing unit tests, and **0 npm vulnerabilities**."
> `[PAUSE 0.8s]`
> "**ScholarKnap.** Stop guessing how to pay for college — **pack it mathematically.** Thank you!"
