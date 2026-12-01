# ISHRAE GVPCE — Volunteer Attendance & Letter Portal

A website for the **ISHRAE Student Chapter, Gayatri Vidya Parishad College of Engineering (Autonomous), Visakhapatnam**.

Volunteers submit their event attendance once → a coordinator verifies it → the club issues correctly formatted, QR-verified On-Duty letters (personal, team-wise and section-wise). No more hand-written letters.

> **Status: Phase 2 of 7 done** — public website, Supabase database, staff login, and admin pages for
> events, teams, sessions, branches, Faculty Advisors, staff and settings.
> The volunteer form and letters come in the next phases.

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
3. `supabase/seed.sql` — sample events, branches, sections and made-up volunteers (optional, but useful for testing)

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

## 4. Using the staff area (`/admin`)

| Page | Who | What it does |
|---|---|---|
| **Dashboard** | everyone | Each event with Pending / Verified / Approved / Rejected counts. Coordinators only see events they're assigned to. |
| **Events** | admin | Create / edit events: dates, **volunteer work period**, submission window, poster, **teams** (with the coordinator name + title printed as "FROM" on team letters), **sessions**, and which **coordinators** look after it. |
| **Branches & advisors** | admin | Branch codes + HOD names, and Year + Section → Faculty Advisor. The volunteer form only offers sections listed here. |
| **Staff** | admin | Add admins / coordinators / faculty with a temporary password, change roles, reset passwords, remove people. |
| **Settings** | admin | Chapter Faculty Advisor (team letters go TO them), which HOD is CC'd on team letters, and the roll-number rule (with a live tester). |
| **My account** | everyone | Change your own password. |

**Handing over to next year's team:** add the new office bearers as admins on the Staff page, then they can remove the old accounts. You can't remove your own admin access, so the site always has at least one admin.

### Who can see what (security)
The rules live inside the database (Row Level Security in `0001_init.sql`), so they apply even if someone finds the public key:

- **Public visitors:** events, teams, sessions, branches, volunteer *counts*. Never roll numbers, phones or emails.
- **Coordinators:** submissions of the events they are assigned to.
- **Faculty:** can read everything, change nothing.
- **Admins:** everything.

## 5. Where things are (project map)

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
    check-status/       Status tracker       (Phase 4)
    verify/             Letter QR check      (Phase 5)
    login/              Staff login
    admin/              Staff area: dashboard, events, branches, staff, settings, account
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

## 6. How the event logic works

- **Status** (Upcoming / Ongoing / Completed / Closed) is chosen by an admin. "Closed" events appear under the *Completed* tab and accept no more submissions.
- **Submission window**: the "Submit volunteer attendance" button only appears between the event's *opens at* and *closes at* times (India time).
- **Volunteer work period**: volunteers also work on preparation days, so the dates they enter are checked against this period, not the event dates.
- **Day counting** (used on letters): Morning = 0.5, Afternoon = 0.5, Full Day = 1. Custom times: under 4 hours = 0.5, 4 hours or more = 1. A coordinator can change it by hand.
- **Privacy**: public pages only show *counts* of volunteers (and, later, names + teams on the optional Volunteer Wall). Roll numbers, phone numbers and emails are never shown publicly.

## 7. Saving your work and merging into `main`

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

## 8. Coming next

| Phase | What |
|---|---|
| 3 | Volunteer form, validation, duplicate check, live letter preview |
| 4 | Coordinator dashboard, status tracking |
| 5 | Letter templates, PDF/Word, QR verification |
| 6 | Final approval, ZIP download, email, Excel export |
| 7 | Polish, activity log, full deployment guide (Vercel) |
