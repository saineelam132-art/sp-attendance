# ISHRAE GVPCE — Volunteer Attendance & Letter Portal

A website for the **ISHRAE Student Chapter, Gayatri Vidya Parishad College of Engineering (Autonomous), Visakhapatnam**.

Volunteers submit their event attendance once → a coordinator verifies it → the club issues correctly formatted, QR-verified On-Duty letters (personal, team-wise and section-wise). No more hand-written letters.

> **Status: Phase 6 of 7 done** — everything in the brief works end to end: volunteer form with live
> preview, coordinator review, admin approval, letters (PDF / Word / QR), one-click ZIP, emailing letters,
> Excel/CSV export, Faculty Advisor digital approval and the activity log.
> Phase 7 = final polish, accessibility pass and going live on Vercel.

---

## 1. What you need on your computer

| Tool | Why | Get it |
|---|---|---|
| **Node.js 20 or newer** | Runs the website on your computer | https://nodejs.org (download the "LTS" version) |
| **Git** | Downloads the code and saves your changes | https://git-scm.com |
| **VS Code** (recommended) | Code editor | https://code.visualstudio.com |

Check they are installed by opening a terminal and typing:

```bash
node -v
```

```bash
git --version
```

## 2. Run the website on your computer

1. Download the code (only the first time):

   ```bash
   git clone https://github.com/saineelam132-art/sp-attendance.git
   ```

2. Go into the folder:

   ```bash
   cd sp-attendance
   ```

3. Install the libraries the project needs (only the first time, or when `package.json` changes):

   ```bash
   npm install
   ```

4. Start the website in "development mode":

   ```bash
   npm run dev
   ```

5. Open **http://localhost:3000** in your browser. When you save a file, the page updates by itself.

To stop the website, press `Ctrl + C` in the terminal.

> Without database keys the site runs in **demo mode** (an orange bar at the top, sample events, login switched off).
> Follow section 3 to connect the real database.

### Test on your phone
Make sure your phone and computer are on the same Wi-Fi. `npm run dev` prints a "Network" address such as `http://192.168.1.5:3000` — open that on your phone.

### Other useful commands

| Command | What it does |
|---|---|
| `npm run build` | Builds the production version. Run this before pushing — if it fails, something is broken. |
| `npm start` | Runs the production build (after `npm run build`). |
| `npm run lint` | Checks the code for common mistakes. |


## 3. Connect the database (Supabase) — one-time setup, about 15 minutes

Supabase gives us a free online database, staff logins and file storage.

### 3.1 Create the project
1. Go to https://supabase.com → **Start your project** → sign in with GitHub.
2. **New project**. Name: `ishrae-gvpce`. Set a strong **database password** and save it somewhere safe. Region: **South Asia (Mumbai)**. Click **Create new project** and wait ~2 minutes.

### 3.2 Create the tables (run the SQL files)
In the Supabase dashboard, open **SQL Editor** (left menu) → **New query**, then for each file below:
open the file in VS Code, copy everything, paste into the editor, click **Run**. Do them **in this order**:

1. `supabase/migrations/0001_init.sql` — tables and security rules
2. `supabase/migrations/0002_storage.sql` — folders for posters and certificates
3. `supabase/migrations/0003_review_rules.sql` — who may verify / approve (enforced by the database)
4. `supabase/migrations/0004_letters.sql` — letter templates, issued letters, signature images
5. `supabase/migrations/0005_delivery_and_approval.sql` — emailing letters, Faculty Advisor approval
6. `supabase/seed.sql` — sample events, branches, sections and made-up volunteers (optional, but useful for testing)

> **Already set up an earlier phase?** Just run the migration files you haven't run yet (e.g. only `0005_delivery_and_approval.sql`). Never run `seed.sql` twice.

You should see "Success. No rows returned" each time.

### 3.3 Copy the keys into `.env.local`
1. In VS Code, copy the file `.env.example` and name the copy `.env.local` (same folder).
2. In Supabase, click **Connect** (top of the dashboard) or go to **Project Settings → API Keys**:
   - **Project URL** → paste after `NEXT_PUBLIC_SUPABASE_URL=`
   - **Publishable key** (`sb_publishable_…`) → paste after `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=`
   - **Secret key** (`sb_secret_…`, click *Reveal*) → paste after `SUPABASE_SECRET_KEY=`
   (Older projects show "anon" and "service_role" keys instead — those work too.)
3. Stop the website (`Ctrl + C`) and start it again with `npm run dev`. The orange "Demo mode" bar disappears.

> ⚠️ Never share the **secret key** or upload `.env.local` anywhere. Git already ignores it.

### 3.4 Create the first admin (you)
1. Supabase → **Authentication → Users → Add user → Create new user**. Enter your email and a password, tick **Auto Confirm User**, click **Create user**.
2. Supabase → **SQL Editor → New query**, paste this (with your email) and **Run**:

   ```sql
   update public.profiles
   set role = 'admin', full_name = 'Your Name', title = 'Chapter President'
   where email = 'your-email@example.com';
   ```

3. On the website, click **Staff login** and sign in. 🎉

From now on, add everyone else from the website's **Staff** page — no more SQL needed.

### 3.5 Confirmation emails (Gmail) — optional but recommended
Volunteers get an email with their reference number. We send it from a club Gmail account (free, ~500 emails/day).

1. Sign in to the club Gmail account (create one, e.g. `ishrae.gvpce.chapter@gmail.com`).
2. Turn on **2-Step Verification**: https://myaccount.google.com/security
3. Create an **App Password**: https://myaccount.google.com/apppasswords → name it `website` → copy the 16-letter password.
4. In `.env.local` set:
   ```
   SMTP_USER=ishrae.gvpce.chapter@gmail.com
   SMTP_PASS=the16letterpassword
   ```
5. Restart `npm run dev`. Submit a test entry with your own email to check.

If these are empty, the site still works; volunteers are simply asked to screenshot their reference number.

## 4. The volunteer form (`/events/<event>/submit`)

Shown only while the event's submission window is open. On one page the volunteer enters:
name, roll number, branch → year → semester → section (sections come from the **Branches & advisors** page),
email, phone, team, the **days worked** (date + Morning / Afternoon / Full Day / Custom times), an optional
certificate (PDF/JPG/PNG ≤ 2 MB), and a confirmation tick.

**Checks** (`src/lib/submission.ts` — the same rules run on the phone and on the server):
- roll number matches the pattern in **Settings**; 10-digit Indian mobile number; valid email
- dates must be inside the event's **volunteer work period**; Custom end time after start time
- no two days may overlap (e.g. Full Day and Morning on the same date)
- **one submission per roll number per event** — a second try is blocked and pointed to "Check status"

**Live letter preview:** the right-hand side (below the form on phones) shows the personal letter
updating as they type — FROM the volunteer, TO their section's Faculty Advisor, CC their branch HOD,
with the days table and total (Morning/Afternoon = ½, Full Day = 1, Custom: under 4 h = ½, else 1).
The wording lives in `src/lib/letters/personal.ts`.

**After submitting:** a reference number like `ISH26-7KQ3PX`, status *Pending verification*, and an email.
Certificates go to a **private** storage folder that only our server can read.

### Checking status and fixing mistakes (`/check-status`)
Volunteers enter their **roll number + reference number** (the link in the email fills both in). They see
a timeline — Submitted → Verified → Approved → Letter issued — or, if rejected, the coordinator's reason.
While the status is **Pending** or **Rejected** they can **edit and resubmit** (the roll number is locked);
the status then goes back to Pending. Once verified, only staff can change it.

## 5. Letters

### Three kinds
| Letter | FROM | TO | CC | Table |
|---|---|---|---|---|
| **Personal** (one per volunteer) | the volunteer | their section's Faculty Advisor | their branch HOD | date · session/time · days, with total |
| **Team** (one per team) | the team coordinator (name + title from the event's Teams) | the chapter Faculty Advisor (Settings) | the HOD chosen in Settings (Mechanical by default) | S.No · Name · Year · Branch and Section · Dates · No. of Days — like the sample letter |
| **Section-wise** (one per Year + Branch + Section) | the Chapter President (Settings) | that section's Faculty Advisor | that branch's HOD | S.No · Name · Roll No. · Team · Dates · No. of Days |

Every letter has the GVPCE banner on top, a **reference number** (e.g. `LTR26-85UVKH`) and a **QR code**.
Personal letters also print "Verified by: <coordinator>, ISHRAE GVPCE Student Chapter".

### Editing the wording — Admin → **Letter templates**
Pick the letter type, then **Default — all events** or one event (that event then gets its own wording).
Edit the salutation, subject, main text and closing using `{{placeholders}}` (the list is on the page) and watch
the live preview. Tick **Chapter President** / **Chapter Faculty Advisor** to add "Recommended by" signature
blocks. Already-issued letters never change; new letters use the saved wording.

### Issuing — Dashboard → **Letters** (on each event)
- **Issue all letters**: personal letters for every approved volunteer who doesn't have one yet, plus fresh team and section letters.
- Or issue / re-issue one at a time. **Re-issuing** makes a new letter; the old QR code then says *"Replaced by a newer letter"*.
- Download each as **PDF** (to print) or **Word** (if a faculty member asks for a small change).
- Upload each team coordinator's **signature** here; the President's and Faculty Advisor's signatures go in **Settings**.
- Issuing a personal letter moves the volunteer to **Letter issued**; they can then download it from **Check status**.

Coordinators (their events) and faculty can open the Letters page and download, but only admins issue.

### Downloading, emailing and exporting (Letters page → "Download everything")
- **All letters (PDF, ZIP)** / **(Word, ZIP)** — every current letter in three folders: Personal, Team, Section-wise.
- **Volunteer list (Excel)** — sheets *Volunteers* (one row each, with contacts, dates, status, letter no.), *Days* (one row per day) and *Summary* (per team). **CSV** for Google Sheets.
- **Email N letters to volunteers** — sends each volunteer their personal letter as a PDF attachment (only the ones not sent yet; **Email again** for one person). Needs the Gmail settings in section 3.5. Gmail allows about 500 emails a day.

### Faculty Advisor digital approval (optional)
Give a Faculty Advisor a **Faculty** account (Staff page). On an event's Letters page they can **Approve** one
letter or **Approve all**. The approval line — *"Digitally approved by <name>, Faculty Advisor, on <date>"* —
then appears on the PDF / Word file and on the QR check page. Faculty can't change anything else.
Re-issuing a letter creates a new one that needs approving again.

### Checking a letter — `/verify`
Scanning the QR opens `/verify/<reference>`, which shows **"This letter is genuine"** with the event, dates and
names (never roll numbers, phones or emails), **"Replaced by a newer letter"**, or **"Not found"**.

> **Important for QR codes:** set `NEXT_PUBLIC_SITE_URL` to the real website address (e.g. `https://ishrae-gvpce.vercel.app`)
> **before** issuing letters — the QR code points there. Letters issued while it said `localhost` must be re-issued.

### Who can download a letter
Staff who can see that event, and the volunteer for **their own** personal letter (the link on their status
page carries their roll number + reference number). Team and section letters are staff-only.

## 6. Using the staff area (`/admin`)

| Page | Who | What it does |
|---|---|---|
| **Dashboard** | everyone | Each event with Pending / Verified / Approved / Rejected counts, and a **Review submissions** button. Coordinators only see events they're assigned to. |
| **Review submissions** | coordinators, admins (faculty read-only) | Filter by status / team / date, search by name, roll no. or reference. **Verify** (one tap, or tick several → *Verify selected*), **Reject** with a reason the volunteer will see, **Undo**, **Edit** (including changing a day from ½ to 1 by hand), **View certificate**. Orange **warnings** flag dates outside the work period, overlapping times, and missing Faculty Advisor / HOD names. Admins also get **Approve** / *Approve selected* (final approval). |
| **Events** | admin | Create / edit events: dates, **volunteer work period**, submission window, poster, **teams** (with the coordinator name + title printed as "FROM" on team letters), **sessions**, and which **coordinators** look after it. |
| **Branches & advisors** | admin | Branch codes + HOD names, and Year + Section → Faculty Advisor. The volunteer form only offers sections listed here. |
| **Staff** | admin | Add admins / coordinators / faculty with a temporary password, change roles, reset passwords, remove people. |
| **Letter templates** | admin | Wording of personal / team / section letters, default or per event, with live preview. |
| **Activity log** | admin | Who verified / rejected / approved / edited / issued / emailed what, and when. Filter by area, search by name or words. |
| **Settings** | admin | Chapter Faculty Advisor (team letters go TO them), which HOD is CC'd on team letters, the President (signs section letters), signature images, and the roll-number rule (with a live tester). |
| **My account** | everyone | Change your own password. |

**Handing over to next year's team:** add the new office bearers as admins on the Staff page, then they can remove the old accounts. You can't remove your own admin access, so the site always has at least one admin.

### Who can see what (security)
The rules live inside the database (Row Level Security in `0001_init.sql`), so they apply even if someone finds the public key:

- **Public visitors:** events, teams, sessions, branches, volunteer *counts*. Never roll numbers, phones or emails.
- **Coordinators:** submissions of the events they are assigned to. They can verify, reject and edit — but
  **only admins can give final approval**, and once approved only admins can change an entry
  (`0003_review_rules.sql`). "Verified by" / "Approved by" are recorded automatically and can't be faked.
- **Faculty:** can read everything, change nothing.
- **Admins:** everything.

## 7. Where things are (project map)

```
supabase/
  migrations/         Database tables + security rules (run in order)
  seed.sql            Sample data for testing
public/
  gvp-logo.png        College logo (header, browser tab icon)
  gvp-banner.png      College letterhead banner (Home page, and later the letters)
src/
  app/                One folder = one web page
    page.tsx            Home page            →  /
    events/page.tsx     Events list (tabs)   →  /events
    events/[slug]/      One event's page     →  /events/iot-in-modern-ac-2026
    verify/             Letter QR check      (Phase 5)
    login/              Staff login
    admin/              Staff area: dashboard, events, branches, staff, settings, account
    admin/review/       Coordinator review screen + edit a submission
    check-status/       Volunteer status page + "edit my submission"
    admin/letters/      Letter templates editor + each event's Letters page
    letters/[ref]/[format]/  Download a letter as PDF or Word
    admin/letters/[eventId]/zip/  ZIP of all an event's letters
    admin/export/[eventId]/       Excel / CSV export
    admin/activity/      Activity log
    verify/             Public letter check (QR code target)
    layout.tsx          Header + footer around every page
    globals.css         THEME COLOURS live here
  components/         Re-usable pieces (header, footer, event card, buttons, badges, form fields)
  proxy.ts            Runs before staff pages: refreshes the login, sends visitors to /login
  lib/
    site.ts             Chapter name, tagline, "About" text  ← edit text here
    types.ts            The shape of our data (event, team, session)
    defaults.ts         Default teams and sessions for new events
    events.ts           Functions that fetch events (database, or sample data in demo mode)
    sample-data.ts      Made-up events used in demo mode
    attendance.ts       Day counting (½ / 1), overlaps, date formats for letters
    submission.ts       All volunteer form checks (used by phone AND server)
    submissions.ts      Submission shape + coordinator warnings
    submissions-db.ts   Loading submissions (staff, and volunteer lookup by roll + ref)
    volunteer-save.ts   Shared bits of "submit" and "edit": certificate, email
    letters/            Letters: types, templates + placeholders, builders, PDF, Word, QR, issuing
    letters/personal.ts Wording of the personal On-Duty letter
    email.ts            Sends email through Gmail
    reference-no.ts     Makes reference numbers like ISH26-7KQ3PX
    auth.ts             "Who is logged in?" + requireStaff() / requireAdmin()
    activity.ts         Writes to the activity log
    db-mappers.ts       Converts database rows into the types above
    supabase/           Connections to Supabase (normal, and secret-key "admin" one)
    format.ts           Date and time formatting (Indian format, IST)
```

### Common small changes

- **Change the chapter name or About text** → `src/lib/site.ts`
- **Change a theme colour** → `src/app/globals.css` (the `@theme` block). `navy` = dark blue, `ice` = sky blue, `flame` = light orange.
- **Replace the logo or banner** → put your new file at `public/gvp-logo.png` or `public/gvp-banner.png` (same name).
- **Change default teams or session timings** → `src/lib/defaults.ts`

## 8. How the event logic works

- **Status** (Upcoming / Ongoing / Completed / Closed) is chosen by an admin. "Closed" events appear under the *Completed* tab and accept no more submissions.
- **Submission window**: the "Submit volunteer attendance" button only appears between the event's *opens at* and *closes at* times (India time).
- **Volunteer work period**: volunteers also work on preparation days, so the dates they enter are checked against this period, not the event dates.
- **Day counting** (used on letters): Morning = 0.5, Afternoon = 0.5, Full Day = 1. Custom times: under 4 hours = 0.5, 4 hours or more = 1. A coordinator can change it by hand.
- **Privacy**: public pages only show *counts* of volunteers (and, later, names + teams on the optional Volunteer Wall). Roll numbers, phone numbers and emails are never shown publicly.

## 9. Saving your work and merging into `main`

Work happens on a separate **branch** so that `main` always stays working. After a phase is checked and you're happy with it, merge it into `main`:

**Option A — on the GitHub website (easiest):**
1. Open https://github.com/saineelam132-art/sp-attendance
2. GitHub shows a yellow bar *"claude/… had recent pushes"* → click **Compare & pull request**. (Or go to **Pull requests → New pull request**, set *base* = `main`, *compare* = the phase branch.)
3. Check the changes, click **Create pull request**, then **Merge pull request** → **Confirm merge**.

**Option B — from a terminal:**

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

## 10. Coming next

| Phase | What |
|---|---|
| 5 | Letter templates, PDF/Word, QR verification |
| 7 | Polish, activity log, full deployment guide (Vercel) |
