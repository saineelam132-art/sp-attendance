# ISHRAE GVPCE — Volunteer Attendance & Letter Portal

A website for the **ISHRAE Student Chapter, Gayatri Vidya Parishad College of Engineering (Autonomous), Visakhapatnam**.

Volunteers submit their event attendance once → a coordinator verifies it → the club issues correctly formatted, QR-verified On-Duty letters (personal, team-wise and section-wise). No more hand-written letters.

> **Status: Phase 1 of 7 done** — public website (Home, Events, Event details) using sample data.
> Database, login, the volunteer form and letters come in the next phases.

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

### Test on your phone
Make sure your phone and computer are on the same Wi-Fi. `npm run dev` prints a "Network" address such as `http://192.168.1.5:3000` — open that on your phone.

### Other useful commands

| Command | What it does |
|---|---|
| `npm run build` | Builds the production version. Run this before pushing — if it fails, something is broken. |
| `npm start` | Runs the production build (after `npm run build`). |
| `npm run lint` | Checks the code for common mistakes. |

## 3. Where things are (project map)

```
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
    login/              Staff login          (Phase 2)
    layout.tsx          Header + footer around every page
    globals.css         THEME COLOURS live here
  components/         Re-usable pieces (header, footer, event card, buttons, badges)
  lib/
    site.ts             Chapter name, tagline, "About" text  ← edit text here
    types.ts            The shape of our data (event, team, session)
    defaults.ts         Default teams and sessions for new events
    events.ts           Functions that fetch events (sample data now, database from Phase 2)
    sample-data.ts      Made-up events used in Phase 1
    format.ts           Date and time formatting (Indian format, IST)
```

### Common small changes

- **Change the chapter name or About text** → `src/lib/site.ts`
- **Change a theme colour** → `src/app/globals.css` (the `@theme` block). `navy` = dark blue, `ice` = sky blue, `flame` = light orange.
- **Replace the logo or banner** → put your new file at `public/gvp-logo.png` or `public/gvp-banner.png` (same name).
- **Change default teams or session timings** → `src/lib/defaults.ts`

## 4. How the event logic works

- **Status** (Upcoming / Ongoing / Completed / Closed) is chosen by an admin. "Closed" events appear under the *Completed* tab and accept no more submissions.
- **Submission window**: the "Submit volunteer attendance" button only appears between the event's *opens at* and *closes at* times (India time).
- **Volunteer work period**: volunteers also work on preparation days, so the dates they enter are checked against this period, not the event dates.
- **Day counting** (used on letters): Morning = 0.5, Afternoon = 0.5, Full Day = 1. Custom times: under 4 hours = 0.5, 4 hours or more = 1. A coordinator can change it by hand.
- **Privacy**: public pages only show *counts* of volunteers (and, later, names + teams on the optional Volunteer Wall). Roll numbers, phone numbers and emails are never shown publicly.

## 5. Saving your work and merging into `main`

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

## 6. Coming next

| Phase | What |
|---|---|
| 2 | Supabase database, staff login, create/edit events, teams, sessions, Faculty Advisor & HOD lists |
| 3 | Volunteer form, validation, duplicate check, live letter preview |
| 4 | Coordinator dashboard, status tracking |
| 5 | Letter templates, PDF/Word, QR verification |
| 6 | Final approval, ZIP download, email, Excel export |
| 7 | Polish, activity log, full deployment guide (Vercel) |
