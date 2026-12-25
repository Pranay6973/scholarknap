# ScholarKnap — Your Real-Human Winning Script & Guide (Pranay, Class 10)

## 1. Your Exact Cosmo Hacks 2026 Division (Check This First!)
Since you are in **Class 10 in India**, your official division is:
- **Division:** **`Middle / High School`** *(ages 13–18 — grades 6–12)*
- **Make sure you select `Middle / High School`** in your Devpost registration questions **AND** say it in the **first 10 seconds** of your demo video!
- **Prizes you can win:**
  - `Middle / High School` — **1st: $400** · **2nd: $200** · **3rd: $100**
  - `GradBuddy — Best Overall Project` — **$200**
  - `GradBuddy — Best High School Project` — **$100** *(extra prize just for Middle/High School students!)*
  - Plus **special sponsor awards** & **up to +21 workshop bonus points**!

---

## 2. Okay, What Did You Actually Build? (Class 10 Version!)

Yes! You got it right!
**ScholarKnap is a money & scholarship planner for students who are going to college/university in a few years (or are already there).**

Think about it like this:
1. Imagine you finish Class 12 and want to go to a university in America — like **UT Austin**.
2. The website says it costs **$35,000 a year**. Scary, right?
3. **Problem 1:** Nobody actually pays the sticker fee. You might get free discount money (**grants**), or you might live at home to save hostel money. **ScholarKnap connects to a real live API called GradBuddy** to tell you the *real* number you'd borrow and how many years it takes to pay back.
4. **Problem 2:** You want scholarships to lower that bill — **but you only have 15 free hours** to write essays because you also have school & exams!
   - Some big scholarships pay **$5,000**, take **12 hours**, and almost nobody wins (**5% chance**).
   - Small local scholarships pay **$2,000**, take **2 hours**, and lots of students win (**75% chance**).
   - **ScholarKnap does the math for you and picks the smartest ones to apply for.**

That's literally it! Simple, real, and genuinely useful.

---

## 3. Only 4 "Big Words" You Need to Know (Zero Textbook Talk!)

- **1. What is `GradBuddy`?**
  - It's a real free tool made by one of Cosmo Hacks' sponsors. It has real data for **4,000 U.S. universities** (fees, average starting salaries, grants, and loan rules). ScholarKnap talks to GradBuddy live instead of making up fake numbers.
- **2. What is `0/1 Knapsack`?**
  - Imagine packing a **school backpack** (`knapsack`) that can only hold **15 kg**. Here, instead of kg, you only have **15 free hours**.
  - For each scholarship, you can either **skip it (`0`)** or **apply for it (`1`)** — you can't send half an essay!
  - Our math checks all combinations fast and packs the best group that gets you the **most expected money** inside your 15 hours.
- **3. What is `Monte Carlo`? (Super easy!)**
  - Sounds like a fancy car, right? It's actually just **running 500 "what-if" guesses on the computer**.
  - Because in real life, you don't know if your first job salary will be a little higher or lower, or if loan interest goes up.
  - So ScholarKnap tries **500 slightly different futures** and shows you:
    - **Best case (P10)** — if things go really well
    - **Normal case (P50)** — what usually happens
    - **Tough case (P90)** — if things are harder
- **4. What is `Local-First / PBKDF2`?**
  - It just means **your family's income never gets saved on our server** — we don't even *have* a database server!
  - Your password gets locked/scrambled **600,000 times** right inside your own browser (`PBKDF2`), so nobody can snoop on it.

---

## 4. Natural, Real-Human Demo Video Script (`2:30`, Stay in Dark Mode!)

> **How to sound natural (NOT like reading a robot script):**
> - Pretend you're showing this to a **friendly older cousin or teacher on a video call**.
> - **Don't rush.** If you pause for 1 second, it actually makes you sound *smarter* and *calmer*.
> - Don't memorize every single word — hit the **meaning** and use your own voice!

### **Part 1 — Say Hi & Hook (`0:00 – 0:22`)**
**On screen:** Landing Page in **Dark Mode**. Wait 2s. Click sidebar arrow to expand, then close. Click **`Knapsack`** tab in the preview card.

**Say:**
> "Hey judges... I'm **Pranay**, I'm a 10th grader from India, competing in the **Middle and High School** division for Cosmo Hacks 2026."
> `[pause 1s — smile slightly]`
> "So, think about a student getting ready for university. You look up the fees... and it's scary. You don't know how much free aid you'll actually get — *and* when you try to apply for scholarships, you only have so many free hours between school and exams."
> `[pause 0.5s]`
> "That's why I built **ScholarKnap**. It helps you plan real college costs and pick the scholarships that are *actually* worth your time."

### **Part 2 — Sign Up & Real College Search (`0:22 – 0:50`)**
**On screen:** Click **`Sign up ↗`** → type Name/Email/Password → click **`Create Private Account`** → pick **`Middle / High School`**, state **`TX`**, click **`Continue`** → search **`University of Texas at Austin`**, pick it, **`Continue`** → income **`65000`** → **`Open My Workspace`**.

**Say:**
> "First, everything here is private. When you create an account, your password gets locked right inside your own browser — there's no hidden database keeping your family's income."
> `[pause 0.5s while clicking]`
> "I'm picking **Middle and High School** because I'm planning ahead for university. Then I search **UT Austin** live from the **GradBuddy API** — it has 4,000 real U.S. universities, zero fake data — pick Computer Science, and put in a budget."

### **Part 3 — Empty Dashboard → Live Calculation (`0:50 – 1:25`)**
**On screen:** Pause 1s on the **`—`** dashes. Click **`Calculate Live Plan`**. Wait for it to load. Slowly scroll down past **`Refresh Live Plan`**, Funding Stack, the **Monte Carlo** chart, and the **Signed GradBuddy Plan** card.

**Say:**
> "See how everything starts completely empty? Just dashes — no fake numbers."
> `[click Calculate Live Plan — pause 1.5s]`
> "When I click **Calculate Live Plan**, GradBuddy calculates the real tuition, grants, starting salary, and loans... and saves the result even if I refresh the page."
> `[scroll gently to Monte Carlo chart]`
> "And down here, we run **500 'what-if' futures** — called a Monte Carlo simulation — because real salaries and loan rates go up and down. So instead of one guess, you see a realistic range."
> `[scroll to Signed card]`
> "And this card at the bottom gives you a real, signed link from GradBuddy so anyone can verify the numbers — without showing your family income."

### **Part 4 — The Coolest Part: Scholarship Knapsack (`1:25 – 2:00`)**
**On screen:** Click **`Knapsack Lab`** on the left sidebar. Add these 3 slowly:
1. `Texas Excellence Grant` · Amount `3500` · Hours `4` · Win % `60` · Recurring **ON**
2. `Local Engineering Society` · Amount `2000` · Hours `2` · Win % `75` · Recurring **OFF**
3. `National Lottery Essay` · Amount `5000` · Hours `12` · Win % `5` · Recurring **OFF**

Wait 1s so judges see `National Lottery Essay` marked **`SKIPPED`**. Click **`Inspect DP Math`**, point at **`Export Deadlines (.ics)`**.

**Say:**
> "Now this is my favorite part. Say you only have **15 free hours** to apply for scholarships."
> `[add all 3 awards]`
> "I added two strong scholarships... and one huge **$5,000 essay** that takes **12 hours** but only has a **5% chance** of winning."
> `[pause 1s — let judges read SKIPPED!]`
> "Look — ScholarKnap automatically **skips** that 12-hour lottery essay and picks the two smarter ones. It treats your time like a backpack with a weight limit — that's the **0/1 Knapsack** problem."
> "You can even click **Inspect DP Math** to see the exact formula, or export your deadlines straight to Google or Apple Calendar with 3-day reminders."

### **Part 5 — Compare Offers & Appeal Letter (`2:00 – 2:22`)**
**On screen:** Click **`Compare Offers`** → click **`+ Save Current Offer`** → click the card once to **flip** it. Then click **`Appeal & Share`**, scroll slightly to show the letter & `#plan=` link.

**Say:**
> "In **Compare Offers**, you can save up to four colleges side by side and flip any card to see government versus private bank loans."
> `[switch to Appeal & Share]`
> "And in **Appeal & Share**, it writes a polite letter you can send to a college's fee office asking for more aid — plus a share link for teachers or parents that keeps your family income hidden."

### **Part 6 — Activity, Security & Warm Close (`2:22 – 2:40`)**
**On screen:** Click **`Activity & Security`** → hold still 1s → stop recording.

**Say:**
> "Every single action I just did shows up in this real timeline — nothing pre-filled, nothing tracked on a central server. There's also a pure-white Light Mode."
> `[pause 0.8s]`
> "Real data, smarter scholarship math, and total privacy. That's **ScholarKnap**. Thanks for watching!"

---

## 5. Simple 8-Slide Pitch Deck (Only If You Want Slides Too!)
1. **Title:** `ScholarKnap` — Smarter College & Scholarship Planner · *Built by Pranay Gupta (Class 10, India)*
2. **The Problem:** Fees look confusing, and students waste hours on low-chance scholarship essays.
3. **The Idea:** Treat your free hours like a **backpack (`0/1 Knapsack`)** — pack the best scholarships that fit!
4. **Live Demo Screenshot:** UT Austin live GradBuddy plan + Knapsack skipping the 12-hour lottery essay.
5. **How It Works (Simple):** `Live GradBuddy API (4,000 colleges)` + `Knapsack Math` + `500 What-If Futures` + `Calendar & Appeal Tools`.
6. **Why It's Safe:** No central database, password scrambled 600,000× in your browser, income hidden on share links.
7. **Built With:** React 19, TypeScript, Vite, Tailwind CSS, Recharts, Zod, Vitest (20 passing tests), GradBuddy API.
8. **What's Next:** Scan PDF fee letters automatically, add more languages, help more high schoolers plan early!

---

## 6. If a Judge Asks You Something — Just Say It Like a Human!
- ***"Why did you build this?"***
  > *"I'm planning ahead for university myself, and I realized students just guess which scholarships to apply for. Turning it into a time-budget math problem makes way more sense."*
- ***"What's special about your GradBuddy integration?"***
  > *"If you send outside scholarships to the API right away, it overwrites the college's own free grant. So we ask GradBuddy twice — once for the grant, then stack your scholarships on top. And we handle edge cases like over-budget plans without showing fake zeroes."*
- ***"Did you use AI?"***
  > *"Yes — I used AI coding help to speed up building, testing, and security checks, and I understand the core idea, the knapsack math, the 500-trial simulation, and how the live API connects."*

*(Remember: it's totally OK to say **"I'm still learning that deep math part, here's how it works in simple terms..."** — judges LOVE honest Class 10 builders who truly understand their product!)*
