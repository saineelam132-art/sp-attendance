# ISHRAE GVPCE — Volunteer Attendance & Letter Portal

A website for the **ISHRAE Student Chapter, Gayatri Vidya Parishad College of Engineering (Autonomous), Visakhapatnam**.

Volunteers submit their event attendance **once**, on their phone → a coordinator verifies it → an admin approves it →
the club issues correctly formatted, **QR-verified On-Duty letters** (personal, team-wise and section-wise) as PDF
and Word. No more hand-written letters.

**Contents**
1. [What's in it](#1-whats-in-it)
2. [Run it on your computer](#2-run-it-on-your-computer)
3. [Connect the database (Supabase)](#3-connect-the-database-supabase)
4. [Emails (Gmail)](#4-emails-gmail)
5. [Put it on the internet (Vercel)](#5-put-it-on-the-internet-vercel)
6. [Before the first real event — checklist](#6-before-the-first-real-event--checklist)
7. [Running an event, start to finish](#7-running-an-event-start-to-finish)
8. [The volunteer side](#8-the-volunteer-side)
9. [Letters](#9-letters)
10. [The staff area](#10-the-staff-area)
11. [Security and privacy](#11-security-and-privacy)
12. [Where things are in the code](#12-where-things-are-in-the-code)
13. [Troubleshooting](#13-troubleshooting)
14. [Handing over to next year's team](#14-handing-over-to-next-years-team)
15. [Saving changes with Git](#15-saving-changes-with-git)

---

## 1. What's in it

| For | Pages |
|---|---|
| **Everyone** | Home, Events (Upcoming / Ongoing / Completed with volunteer counts), event pages, optional **Volunteer wall** (names + teams only), **Verify a letter** (QR target) |
| **Volunteers** (no account needed) | **Submit attendance** with a live letter preview · **Check status** · fix and resubmit if rejected · download their letter |
| **Coordinators** | Review their events' submissions: verify / reject with reason / edit / bulk verify, with warnings |
| **Admins** (President / Secretary) | Everything: events, teams, sessions, branches & Faculty Advisors, staff accounts, letter templates, final approval, issuing letters, ZIP, emailing, Excel export, activity log |
| **Faculty Advisor** (optional, read-only) | See everything; digitally **approve** letters |

Built with **Next.js** (website), **Supabase** (database, logins, file storage), **Gmail** (emails) and **Vercel**
(hosting) — all on free plans.

## 2. Run it on your computer

### 2.1 Install the tools (once)

| Tool | Why | Get it |
|---|---|---|
| **Node.js 20 or newer** | Runs the website | https://nodejs.org (the "LTS" version) |
| **Git** | Downloads the code and saves changes | https://git-scm.com |
| **VS Code** (recommended) | Code editor | https://code.visualstudio.com |

Open a **new** terminal and check (each prints a version number):

```bash
node -v
```

```bash
git --version
```

### 2.2 Download and start

```bash
git clone https://github.com/saineelam132-art/sp-attendance.git
```

```bash
cd sp-attendance
```

```bash
npm install
```

```bash
npm run dev
```

Open **http://localhost:3000**. Keep the terminal open; `Ctrl + C` stops the site.

Without database keys the site runs in **demo mode**: an orange bar at the top, sample events, and staff login
switched off. Section 3 connects the real database.

**On your phone:** same Wi-Fi as the computer, then open the "Network" address that `npm run dev` prints
(e.g. `http://192.168.1.5:3000`). If Windows asks about the firewall, click **Allow**.

| Command | What it does |
|---|---|
| `npm run dev` | Runs the site for development (updates as you save files) |
| `npm run build` | Builds the real version — if this fails, something is broken. Run it before pushing. |
| `npm start` | Runs the built version (after `npm run build`) |
| `npm run lint` | Checks the code for common mistakes |

## 3. Connect the database (Supabase)

About 15 minutes, once.

### 3.1 Create the project
1. https://supabase.com → **Start your project** → sign in with GitHub.
2. **New project** → name `ishrae-gvpce`, a strong **database password** (save it somewhere safe), region **South Asia (Mumbai)** → **Create new project**. Wait ~2 minutes.

### 3.2 Create the tables
Supabase → **SQL Editor** → **New query**. For each file below: open it in VS Code, copy **everything**, paste,
click **Run**. You should see *"Success. No rows returned"*. **In this order:**

| # | File | What it adds |
|---|---|---|
| 1 | `supabase/migrations/0001_init.sql` | Tables and security rules |
| 2 | `supabase/migrations/0002_storage.sql` | File folders for posters and certificates |
| 3 | `supabase/migrations/0003_review_rules.sql` | Who may verify / approve (enforced by the database) |
| 4 | `supabase/migrations/0004_letters.sql` | Letter templates, issued letters, signatures |
| 5 | `supabase/migrations/0005_delivery_and_approval.sql` | Emailing letters, Faculty Advisor approval |
| 6 | `supabase/migrations/0006_rate_limits.sql` | Protection against spam / guessing |
| 7 | `supabase/seed.sql` *(optional)* | Sample events, branches, sections, **made-up** volunteers — good for trying things out |

> **Updating an existing database?** Run only the migration files you haven't run yet. **Never** run `seed.sql` twice.

### 3.3 Put the keys in `.env.local`
1. In VS Code, copy `.env.example` and name the copy **`.env.local`** (same folder).
2. Supabase → **Connect** (top bar) or **Project Settings → API Keys**:
   - **Project URL** → after `NEXT_PUBLIC_SUPABASE_URL=`
   - **Publishable key** (`sb_publishable_…`) → after `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=`
   - **Secret key** (`sb_secret_…`, click *Reveal*) → after `SUPABASE_SECRET_KEY=`
   (Older projects show "anon" and "service_role" keys — those work too.)
3. Stop the site (`Ctrl + C`) and run `npm run dev` again. The orange bar disappears.

> ⚠️ **Never** share the secret key or upload `.env.local`. Git already ignores it.

### 3.4 Make yourself the first admin
1. Supabase → **Authentication → Users → Add user → Create new user** → your email + a password, tick **Auto Confirm User** → **Create user**.
2. Supabase → **SQL Editor → New query** → paste (with your details) → **Run**:

   ```sql
   update public.profiles
   set role = 'admin', full_name = 'Your Name', title = 'Chapter President'
   where email = 'your-email@example.com';
   ```

3. On the website: **Staff login**. 🎉 Everyone else is added from the **Staff** page — no more SQL.

## 4. Emails (Gmail)

Used for the "we got your submission" email and for emailing letters. Optional, but recommended.

1. Sign in to a **club Gmail account** (e.g. create `ishrae.gvpce.chapter@gmail.com`).
2. Turn on **2-Step Verification**: https://myaccount.google.com/security
3. Create an **App Password**: https://myaccount.google.com/apppasswords → name it `website` → copy the 16 letters.
4. In `.env.local`:
   ```
   SMTP_USER=ishrae.gvpce.chapter@gmail.com
   SMTP_PASS=the16letterpassword
   ```
5. Restart `npm run dev` and submit a test entry with your own email.

Gmail allows about **500 emails a day** — plenty for an event of 20–30 volunteers. Without these settings
everything still works; volunteers are asked to screenshot their reference number instead.

## 5. Put it on the internet (Vercel)

Vercel hosts the website for free and updates it automatically whenever `main` changes on GitHub.

### 5.1 First deployment
1. **Merge your work into `main`** first (section 15) — Vercel publishes the `main` branch.
2. https://vercel.com → **Sign up / Log in with GitHub**.
3. **Add New… → Project** → find `sp-attendance` → **Import**. (If it isn't listed, click *Adjust GitHub App Permissions* and allow the repository.)
4. **Project Name:** e.g. `ishrae-gvpce` — your address will be `https://ishrae-gvpce.vercel.app`.
5. Open **Environment Variables** and add each line from your `.env.local` (name on the left, value on the right):

   | Name | Value |
   |---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | from Supabase |
   | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | from Supabase |
   | `SUPABASE_SECRET_KEY` | from Supabase |
   | `NEXT_PUBLIC_SITE_URL` | **your real address**, e.g. `https://ishrae-gvpce.vercel.app` (no `/` at the end) |
   | `SMTP_USER`, `SMTP_PASS` | Gmail details (section 4) |
   | `EMAIL_FROM_NAME` | `ISHRAE GVPCE Student Chapter` |

6. Click **Deploy** and wait ~2 minutes. Open the address it shows.

### 5.2 After the first deployment
- **`NEXT_PUBLIC_SITE_URL` must be the real address.** QR codes and email links point to it. If you change it
  (or any `NEXT_PUBLIC_…` value), go to **Deployments → ⋯ → Redeploy** — these values are baked in when the site is built.
- Supabase → **Authentication → URL Configuration → Site URL** → set it to the same address.
- Try it: sign in, submit a test entry on your phone, issue a letter, scan its QR code.

### 5.3 Updating the live site
Merge changes into `main` on GitHub → Vercel rebuilds automatically within a few minutes. If a build fails, the old
version stays online; open the failed deployment on Vercel to read the error.

### 5.4 Free-plan things to know
- **Supabase pauses a free project after about a week with no activity.** If the site says it can't load data,
  open the Supabase dashboard and click **Restore project** (takes a minute). Visiting the site during the
  semester keeps it awake.
- Vercel's free "Hobby" plan is meant for non-commercial projects — a student chapter site is fine.
- Making a ZIP of many letters can take ~10–30 seconds; that's normal.

## 6. Before the first real event — checklist

- [ ] **Settings:** chapter Faculty Advisor's name/title, the HOD to CC on team letters, the President's name, and the **roll-number rule** (use the tester box with a few real roll numbers).
- [ ] **Branches & advisors:** every branch with its **HOD**, and every Year + Section with its **Faculty Advisor**. (The volunteer form only offers sections listed here.)
- [ ] **Signatures** (optional): President and Faculty Advisor in Settings; team coordinators on each event's Letters page.
- [ ] **Letter templates:** read the default wording; adjust if your Faculty Advisor prefers different words.
- [ ] **Staff:** add coordinators (and a Faculty Advisor account if wanted).
- [ ] **Remove the sample data** if you ran `seed.sql`. In Supabase **SQL Editor**:

  ```sql
  -- Deletes ALL letters and submissions, then the sample events. Only do this before real use!
  delete from public.letters;
  delete from public.submissions;
  delete from public.events where slug in (
    'iot-in-modern-ac-2026', 'energy-conservation-week-2026', 'hvac-load-calculation-2027',
    'cold-storage-industrial-visit-2027', 'chiller-plant-expert-talk-2026');
  ```
- [ ] **`NEXT_PUBLIC_SITE_URL`** is the real address on Vercel (section 5.2).

## 7. Running an event, start to finish

| When | Who | What to do |
|---|---|---|
| Before the event | Admin | **Events → New event**: name, dates, **volunteer work period** (include prep days), submission window (e.g. opens on event day, closes 3 days after), teams with each team's **coordinator name + title**, sessions, tick the **coordinators**. |
| Event day | Volunteers | Open the event page → **Submit volunteer attendance** (≈ 2 minutes on a phone). They get a reference number by email. |
| After the event | Coordinators | **Dashboard → Review submissions**: check the orange warnings, **Verify** (tick several → *Verify selected*), or **Reject** with a reason. Volunteers fix rejected entries themselves. |
| | Admin | Same screen, **Verified** tab → *Select all* → **Approve selected**. |
| | Admin | **Dashboard → Letters** → **Issue all letters**. Then **Email N letters to volunteers**, and download **All letters (PDF, ZIP)** for team and section letters. |
| | Faculty Advisor (optional) | **Letters** page → **Approve all**. |
| | Volunteers | **Check status** → download their letter, print, give to their Faculty Advisor, who can scan the QR code. |
| End | Admin | Set the event's status to **Closed**. **Volunteer list (Excel)** for your records. |

## 8. The volunteer side

**Submit** (`/events/<event>/submit`, only while the window is open): name, roll number, branch → year →
semester → section, email, phone, team, the **days worked** (date + Morning / Afternoon / Full Day / Custom
times), optional certificate (PDF/JPG/PNG ≤ 2 MB), and an "I confirm" tick. A **live preview** of their personal
letter updates as they type.

**Checks** (`src/lib/submission.ts` — the same rules run on the phone and on the server): roll number matches the
pattern in Settings · 10-digit Indian mobile · valid email · dates inside the **work period** · Custom end after
start · no overlapping days · **one submission per roll number per event** (a second try is pointed to Check status).

**Day counting:** Morning = ½, Afternoon = ½, Full Day = 1, Custom: under 4 hours = ½, 4 hours or more = 1
(a coordinator can change it by hand).

**Check status** (`/check-status`): roll number + reference number (the email link fills both in). Shows
Submitted → Verified → Approved → Letter issued, or the rejection reason. **Pending** or **Rejected** entries can be
edited and resubmitted (the roll number is locked). Once the letter is issued: **Download PDF / Word**.

## 9. Letters

| Letter | FROM | TO | CC | Table |
|---|---|---|---|---|
| **Personal** (one per volunteer) | the volunteer | their section's Faculty Advisor | their branch HOD | date · session/time · days, with total |
| **Team** (one per team) | the team coordinator | the chapter Faculty Advisor | the HOD chosen in Settings | S.No · Name · Year · Branch and Section · Dates · No. of Days |
| **Section-wise** (one per Year + Branch + Section) | the Chapter President | that section's Faculty Advisor | that branch's HOD | S.No · Name · Roll No. · Team · Dates · No. of Days |

Every letter has the GVPCE banner, a **reference number** (e.g. `LTR26-85UVKH`) and a **QR code**. Personal letters
also say *"Verified by: <coordinator>, ISHRAE GVPCE Student Chapter"*.

- **Wording** — Admin → **Letter templates**: choose the letter type, then *Default — all events* or one event.
  Edit with `{{placeholders}}` (listed on the page) and watch the live preview. Tick **Chapter President** /
  **Faculty Advisor** to add "Recommended by" signature blocks.
- **Issuing** — each event's **Letters** page: *Issue all letters*, or one at a time. An issued letter is a
  **frozen copy** — it never changes. If details change, **Re-issue**: the old QR code then says *"Replaced by a newer letter"*.
- **Downloads** — PDF (to print), Word (for small edits), or **ZIP** of everything (three folders).
- **Email** — *Email N letters to volunteers* sends each their personal letter as a PDF (only ones not sent yet; *Email again* for one person).
- **Faculty approval** — a Faculty account can **Approve** letters; *"Digitally approved by <name>, Faculty Advisor, on <date>"* then appears on the PDF/Word and the QR page. Re-issued letters need approving again.
- **Verify** — the QR opens `/verify/<reference>`: **genuine** (with event, dates and names), **replaced**, or **not found**.

## 10. The staff area

| Page | Who | What it does |
|---|---|---|
| **Dashboard** | everyone | Each event with Pending / Verified / Approved / Rejected counts; **Review submissions** and **Letters** buttons. Coordinators only see their events. |
| **Review submissions** | coordinators, admins (faculty read-only) | Filters (status / team / date), search, **Verify** / *Verify selected*, **Reject** with reason, **Undo**, **Edit** (incl. ½ ↔ 1 day), **View certificate**, warnings. Admins: **Approve** / *Approve selected*. |
| **Letters** (per event) | admins issue; coordinators & faculty download | Issue / re-issue, PDF & Word, ZIP, email, Excel/CSV, team signatures, faculty approval |
| **Events** | admin | Create / edit events, work period, submission window, poster, teams, sessions, coordinators |
| **Letter templates** | admin | Wording of all three letters, default or per event |
| **Branches & advisors** | admin | Branch codes + HODs; Year + Section → Faculty Advisor |
| **Staff** | admin | Add / change / reset password / remove admins, coordinators, faculty |
| **Settings** | admin | Chapter Faculty Advisor, CC HOD, President, signatures, roll-number rule |
| **Activity log** | admin | Who did what, when — filter and search |
| **My account** | everyone | Change your own password |

## 11. Security and privacy

- **Public pages never show roll numbers, phone numbers or emails** — only counts, and names + teams on the optional volunteer wall.
- The rules live **inside the database** (Row Level Security), so they hold even if someone finds the public key:
  public visitors can't read submissions at all; coordinators see only their events; faculty read only;
  **only admins give final approval**, and approved entries are locked for coordinators;
  "Verified by" / "Approved by" are recorded automatically and can't be faked.
- Volunteers have no accounts; they reach their own data with **roll number + reference number**.
- Certificates and signatures are in **private** storage; staff get 2-minute links.
- **Rate limits** stop scripts from flooding the form or guessing reference numbers (generous enough for a whole class on college Wi-Fi).
- Exports protect against spreadsheet "formula" tricks. Every important staff action is in the **activity log**.

## 12. Where things are in the code

```
supabase/
  migrations/              Database tables + security rules (run in order, see 3.2)
  seed.sql                 Sample data for trying things out
public/
  gvp-logo.png             College logo (header)
  gvp-banner.png           Letterhead banner (Home page and every letter)
src/
  app/                     One folder = one page (the address follows the folder name)
    page.tsx               Home  →  /
    events/                Events list, event page, submit form, volunteer wall
    check-status/          Volunteer status page + "edit my submission"
    verify/                Public letter check (QR target)
    letters/[ref]/[format]/  Download one letter as PDF or Word
    login/                 Staff login
    admin/                 Staff area: dashboard, events, review, letters (+ ZIP), export,
                           branches, staff, settings, activity, account
    layout.tsx             Header + footer around every page
    globals.css            THEME COLOURS
  components/              Re-usable pieces: header, footer, event card, badges, form fields, letter view
  proxy.ts                 Runs before staff pages: keeps the login fresh, sends visitors to /login
  lib/
    site.ts                Chapter name, tagline, About text   ← edit text here
    defaults.ts            Default teams and sessions for new events
    attendance.ts          Day counting (½ / 1), overlaps, date formats
    submission.ts          All volunteer form checks (phone AND server)
    submissions*.ts        Loading submissions; coordinator warnings
    letters/               Letter wording (templates), builders, PDF, Word, QR, issuing, files
    email.ts               Sends email through Gmail
    rate-limit.ts          "Too many attempts" protection
    auth.ts                Who is logged in; requireStaff() / requireAdmin()
    activity.ts            Writes the activity log
    supabase/              Connections to Supabase (normal, and secret-key "admin" one)
```

**Common small changes**
- Chapter name / About text → `src/lib/site.ts`
- Colours → `src/app/globals.css` (`navy` = dark blue, `ice` = sky blue, `flame` = light orange)
- Logo / banner → replace `public/gvp-logo.png` / `public/gvp-banner.png` (same names)
- Default teams or session times → `src/lib/defaults.ts`
- Letter wording → no code: Admin → **Letter templates**

## 13. Troubleshooting

| Problem | Fix |
|---|---|
| Orange "Demo mode" bar won't go away | Check `.env.local` (or Vercel's Environment Variables) has the three Supabase values, then restart `npm run dev` (or Redeploy on Vercel). |
| "Your account doesn't have access yet" | An admin must give the account a role on the **Staff** page (or the SQL in 3.4 for the first admin). |
| Forgot a staff password | Another admin: **Staff → Set new password**. |
| Site can't load events / data | The free Supabase project may be **paused** — Supabase dashboard → **Restore project**. |
| Volunteers don't get emails | Check `SMTP_USER` / `SMTP_PASS` (an **App Password**, not the normal Gmail password). Check the Gmail account's *Sent* folder. |
| QR code opens `localhost` | `NEXT_PUBLIC_SITE_URL` was wrong when the letter was issued. Fix it, **Redeploy**, then **Re-issue** the letters. |
| Letter shows `[Faculty Advisor's name]` | Fill in **Branches & advisors**, then re-issue. |
| A volunteer's section isn't in the list | Add it in **Branches & advisors**. |
| "Too many attempts from your network" | Wait a few minutes (limits reset each hour). |
| "This event already has volunteer submissions, so it can't be deleted" | Set its status to **Closed** instead. |
| `npm run build` fails | Read the first red error; it names the file and line. Undo your last change if unsure. |

## 14. Handing over to next year's team

1. Add the new office bearers on **Staff** as **Admin** (and new coordinators).
2. Give them access to: the **GitHub** repository (Settings → Collaborators), the **Supabase** project (Organization → Members), the **Vercel** project (Settings → Members / or transfer), and the **club Gmail** account.
3. The new admins remove the old accounts. (Nobody can remove their own admin access, so there's always at least one.)
4. Update **Settings** (President's name, signatures) and **Branches & advisors** for the new academic year.

## 15. Saving changes with Git

Work on a separate **branch** and merge into `main` when it's checked — Vercel publishes `main`.

**On the GitHub website (easiest):** open the repository → **Compare & pull request** (or **Pull requests → New**,
base `main` ← your branch) → **Create pull request** → **Merge pull request** → **Confirm merge**.

**From a terminal:**

```bash
git checkout main
```

```bash
git pull
```

```bash
git merge origin/claude/affectionate-volta-k251lp
```

```bash
git push
```
