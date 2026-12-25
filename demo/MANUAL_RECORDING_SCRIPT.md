# ScholarKnap — Exact Shot-by-Shot Demo Recording Script (2:30 – 2:50)

> **Before You Hit Record**
> - Use **OBS Studio** or **Clipchamp** / **Win+Alt+R** at `1920×1080` (100% browser zoom, fullscreen `F11` optional).
> - Stay in **Dark Mode the entire video** (do **not** toggle Light Mode during recording — just *mention* that Light Mode is supported).
> - Use a fresh **private/incognito window** so your workspace starts completely clean and empty!
> - **REQUIRED BY COSMO HACKS 2026 RULES:** You **MUST** say your division (**College/University** OR **Middle/High School**) right at the start of the video. Otherwise your entry is ineligible for prizes.
> - **Golden Rule:** Click **slowly**, hold the mouse still for `1 second` on every result, and **actually breathe on `[PAUSE]`**.

---

## Pre-Recording Prep (Have Ready on Notepad)
- **Email:** `demo@example.com` (any fresh local email)
- **Password:** `ScholarKnap2026!`
- **School to pick:** `The University of Texas at Austin` (or any school you genuinely care about)
- **Major:** `Computer Science`
- **Income:** `65000`
- **Scholarship 1:** `Texas Excellence Grant` | Amount: `3500` | Hours: `4` | Odds: `60` | Recurring: `ON`
- **Scholarship 2:** `Local Engineering Society` | Amount: `2000` | Hours: `2` | Odds: `75` | Recurring: `OFF`
- **Scholarship 3 (intentional skip demo):** `National Lottery Essay` | Amount: `5000` | Hours: `12` | Odds: `5` | Recurring: `OFF`

---

## SHOT 1 — `[0:00 – 0:20]` Landing Page & Division Hook
**What to do on screen:**
1. Start on the **Landing Page** in **Dark Mode** (sidebar collapsed at `64px`).
2. Hold still for 2 seconds so judges read *"College funding with math. Pack every hour, cut debt."*
3. Slowly move your cursor to click the **right-edge chevron handle** on the sidebar to expand it (`64px` → `240px`), pause 1s, then collapse it back.
4. Click the `Knapsack` tab inside the right-hand spec preview card, then `Monte Carlo`, then scroll down briefly to the **6 module cards**.

**Exact words to speak:**
> "Hi judges. I'm **[Your Name]**, competing in the **[College/University OR Middle/High School]** division for Cosmo Hacks 2026."
> `[PAUSE 1s]`
> "Every year, students leave billions in unclaimed aid on the table — not because scholarships don't exist, but because they guess which essays are worth their time."
> `[PAUSE 0.8s]`
> "This is **ScholarKnap** — a zero-mock-data college funding optimizer built for both Dark Mode, shown here, and full Light Mode."

---

## SHOT 2 — `[0:20 – 0:48]` Sign Up & 3-Step Live Onboarding
**What to do on screen:**
1. Click **`Sign up ↗`** (top-right button).
2. Type your Name, Email, and Password (`ScholarKnap2026!`) — keep it brisk.
3. Click **`Create Private Account`**.
4. **Step 1:** Choose your real division, keep state `TX`, degree `Bachelor's`, click **`Continue →`**.
5. **Step 2:** Type `University of Texas at Austin`, click **`The University of Texas at Austin`** from the live dropdown, confirm `Computer Science` loads, click **`Continue →`**.
6. **Step 3:** Enter Annual Household Income `65000`, keep Hours Budget `15`, click **`Open My Workspace →`**.

**Exact words to speak:**
> "When a student signs up, passwords are salted and hashed locally with Web Crypto **PBKDF2-SHA256 at 600,000 iterations**. No central database ever stores family income."
> `[PAUSE 0.5s]`
> "In onboarding, we search thousands of real U.S. colleges directly from the live **GradBuddy Plan API**, select **The University of Texas at Austin** and **Computer Science**, and enter our real household budget."

---

## SHOT 3 — `[0:48 – 1:22]` Empty Workspace → Live GradBuddy Calculation
**What to do on screen:**
1. Pause `1 second` on the 4 KPI cards showing **`—`** dashes and the full untruncated `The University of Texas at Austin` header bar.
2. Scroll slightly down if needed and click **`Calculate Live Plan`**.
3. Wait smoothly for the real API response (`1–2s`). Do NOT move the mouse around randomly!
4. Slowly scroll past:
   - Headline result card (`LIVE GRADBUDDY · highs-wasm`, `Sticker Cost / yr`, `Est. Start Salary`, `P50 Debt-Free`)
   - **Funding Stack Composition** + **DTI Comfort Score**
   - **500-Trial Monte Carlo Fan Chart** (hover cursor gently across 1 point)
   - Bottom **Signed GradBuddy Plan Ticket** (point at `Open Verified Plan on GradBuddy`)

**Exact words to speak:**
> "Notice our workspace starts **completely blank** — zero fake offers, zero placeholder activity."
> `[PAUSE 0.6s]`
> "Now I click **Calculate Live Plan**."
> `[PAUSE 1.5s while it loads]`
> "GradBuddy's live **HiGHS-WASM engine** computes real tuition, estimated institutional grants, starting salary, and federal-versus-private loan allocation — returning a **cryptographically signed** verification link."
> `[PAUSE 0.5s]`
> "We use **two-step grant preservation** so stacking your own scholarships never wipes institutional aid — and our **500-trial Monte Carlo simulator** shows your P10, P50, and P90 payoff bands."

---

## SHOT 4 — `[1:22 – 1:58]` 0/1 Knapsack Lab + DP Math + `.ics` Export
**What to do on screen:**
1. Click the **`Knapsack Lab`** icon on the left sidebar (2nd icon).
2. Add **Scholarship 1:** `Texas Excellence Grant`, Amount `3500`, Hours `4`, Odds `60`, toggle Recurring ON → click **`Add Scholarship`**.
3. Add **Scholarship 2:** `Local Engineering Society`, Amount `2000`, Hours `2`, Odds `75` → click **`Add Scholarship`**.
4. Add **Scholarship 3:** `National Lottery Essay`, Amount `5000`, Hours `12`, Odds `5` → click **`Add Scholarship`**.
5. Point at the **KPI cards** updating live (Expected Savings + ROI/hr + packed vs. total).
6. Scroll to **Your Scholarship Matrix** → click **`Inspect DP Math`** so the recurrence formula appears (`dp[i][w] = max(...)`).
7. Briefly point at **`Export Deadlines (.ics)`** (no need to open Calendar app).

**Exact words to speak:**
> "Here's what makes ScholarKnap unique: our **exact 0/1 Knapsack Dynamic Programming solver**."
> `[PAUSE 0.5s]`
> "I'm adding three real awards — including one big 12-hour national essay with only 5% win odds."
> `[PAUSE 0.8s after adding all 3]`
> "Inside a 15-hour budget, the solver automatically **skips** the low-odds lottery essay and packs the two high-return awards — maximizing expected dollars per hour."
> "You can inspect the exact recurrence formula, exclude or lock any award, import a formula-safe CSV, or export your deadlines as a standard **`.ics` calendar file** with 3-day reminders."

---

## SHOT 5 — `[1:58 – 2:18]` Compare Offers Flip Card + Appeal & Share
**What to do on screen:**
1. Click **`Planner`** (1st sidebar icon) → click **`Save Offer`** (or click **`Compare Offers`** directly and click **`+ Save Current Offer`**).
2. Click **`Compare Offers`** (3rd sidebar icon) → click the saved card **once** to flip it and show the **Federal vs. Private loan mix**!
3. Click **`Appeal & Share`** (4th sidebar icon) → show the tailored **Live Draft Preview** and the **zero-PII `#plan=` share link** (`Exclude family income` toggle ON).

**Exact words to speak:**
> "In **Compare Offers**, you can snapshot up to four real GradBuddy scenarios and flip any card to inspect exact Federal-versus-Private loan mixes."
> `[PAUSE 0.6s]`
> "And in **Appeal & Share**, ScholarKnap drafts a tailored financial aid reconsideration letter from your real cost gap and creates a privacy-safe share link that excludes household income by default."

---

## SHOT 6 — `[2:18 – 2:40]` Activity, Security Audit & Confident Close
**What to do on screen:**
1. Click **`Activity & Security`** (5th sidebar icon — shield icon).
2. Show your **real chronological timeline** (only the actions you just performed!).
3. Point gently at the **Local Security & Data Audit** panel (`PBKDF2-SHA256 600,000 iters`, `Central Admin DB: None (by design)`).
4. Hold still for 1.5 seconds and stop recording.

**Exact words to speak:**
> "Every real action I just took is logged in my local timeline — and our security panel confirms there is **no central admin database** holding student finances."
> `[PAUSE 0.6s]`
> "Real GradBuddy data. Exact 0/1 Knapsack math. Strict local-first privacy. That's **ScholarKnap** — thank you for judging!"

---

## Quick Recording Checklist
- [ ] Video length is **between 2:00 and 3:00** (aim for `2:35`)
- [ ] Said your **division** in the first 10 seconds
- [ ] Audio is clear (record in a quiet room, close Discord/notifications)
- [ ] Upload to **YouTube** as **Unlisted** or **Public** (verify judges can open it without signing in!)
