# KESI Portal

A real, working build of the paperwork-reduction portal for Katutubo Excel Schools, Inc. —
authentication gated to an approved email list, a real database with row-level security, a
cross-school analytics dashboard, and a WhatsApp-based way to text in scores.

## Setup (about 15 minutes, no credit card needed)

### 1. Create a Supabase project

[supabase.com](https://supabase.com) → sign up → **New project**. Takes a minute or two to
provision.

### 2. Run the database scripts, in order

In **SQL Editor** (left sidebar) → **New query**, run these two files from this repo, one at a
time, pasting the whole file and clicking **Run** each time:

1. [`supabase/schema.sql`](supabase/schema.sql) — every table, security rule, and the six
   campuses' starter data.
2. [`supabase/migration_002_analytics_whatsapp_whitelist.sql`](supabase/migration_002_analytics_whatsapp_whitelist.sql)
   — the analytics dashboard, the email whitelist, and WhatsApp support.

### 3. Whitelist your own email — before you sign up

As of migration 002, **nobody can create an account unless their email is on the allow-list
first** — including you. In the SQL Editor, run (with your own email):

```sql
insert into teacher_whitelist (email, note) values ('you@example.com', 'org admin');
```

If you skip this, your first signup attempt will fail with "This email is not authorized."

### 4. Connect the app to your project

1. Supabase: **Project Settings → API** → copy the **Project URL** and **anon public** key.
2. In this project folder:
   ```bash
   cp .env.example .env
   ```
   Paste those two values into `.env`.

### 5. Run it locally, sign up, and make yourself an admin

```bash
npm install
npm run dev
```

Open the URL it prints → **Sign in → Create account** → use the email you just whitelisted.
Then back in the SQL Editor:

```sql
update profiles set role = 'org_admin'
where id = (select id from auth.users where email = 'you@example.com');
```

Sign out and back in. You're now on the admin dashboard. From here on, everything else —
whitelisting more teachers, adding sections, assigning staff, adding learners — is point-and-click.

## Deploying so others can test it

### Netlify + GitHub (recommended)

1. Push this folder to a new GitHub repo:
   ```bash
   git init && git add -A && git commit -m "KESI Portal"
   git branch -M main
   git remote add origin https://github.com/<you>/kesi-portal.git
   git push -u origin main
   ```
2. [app.netlify.com](https://app.netlify.com): **Add new site → Import an existing project →**
   pick the repo. Build settings come from `netlify.toml` automatically.
3. **Site configuration → Environment variables** → add `VITE_SUPABASE_URL` and
   `VITE_SUPABASE_ANON_KEY` (same values as your `.env`). If you're setting up the WhatsApp bot,
   add its variables too (see below) before deploying.
4. Deploy. Every push to `main` redeploys automatically.

## Who can do what

| Role | Can see | Can do |
|---|---|---|
| **Teacher** | Their own sections; org-wide **aggregate** analytics only | Mark attendance, enter scores, view report cards |
| **School Admin** | Everything at their one campus; org-wide aggregate analytics | All of the above, plus create sections, add learners, assign teachers within their school |
| **Org Admin** | All six campuses | Everything, everywhere, plus manage the email whitelist and promote people to admin |

Enforced by the database itself (row-level security), not just the UI.

---

## New: Analytics tab

Visible to every signed-in teacher and admin, at `/analytics`. Shows, per campus and combined
across all six:

- Active learner count and gender distribution
- Attrition rate (dropped/transferred ÷ ever-enrolled this year)
- Passing rate (learners averaging ≥75% across numerically-graded subjects)
- Attendance rate (present + late ÷ all marks taken)
- Learners currently below 75% average, flagged for attention
- Section and teacher counts

**Why teachers can see other schools' numbers without seeing other schools' students:** this runs
through two Postgres *views* (`analytics_school_summary`, `analytics_org_summary`) that
pre-aggregate everything into counts and percentages. Views can be granted read access
independently of the tables underneath them, so every signed-in person gets the aggregate
picture while the row-level security on the underlying `students`, `scores`, and `attendance`
tables — which is what actually protects an individual learner's record — is completely
untouched. No name, grade, or record ever crosses a school boundary; only rollup numbers do.

A learner's gender and enrollment status (active/dropped/transferred) feed this dashboard — set
them from the School screen when adding or editing a learner.

## New: text scores in over WhatsApp

For staff who'd rather text than use a web form. A teacher messages a WhatsApp number, and the
bot asks her — one short question at a time — which section, which subject, then Written Work /
Performance Task / Exam total for each learner in order. She replies with just a number, or SKIP.

**This needs your own WhatsApp Business sender**, which only you can set up (it's tied to a phone
number and, eventually, your organization's own Meta Business verification). To get testing
immediately, use Twilio's free WhatsApp Sandbox:

1. Sign up at [twilio.com](https://twilio.com) → **Messaging → Try it out → Send a WhatsApp
   message** to find your Sandbox number and join code.
2. Under the Sandbox settings, set **"When a message comes in"** to:
   ```
   https://<your-site>.netlify.app/.netlify/functions/whatsapp?token=<a-random-string-you-make-up>
   ```
3. In Netlify (**Site configuration → Environment variables**), add:
   | Variable | Value |
   |---|---|
   | `SUPABASE_URL` | same as `VITE_SUPABASE_URL` |
   | `SUPABASE_SERVICE_ROLE_KEY` | Supabase → Project Settings → API → `service_role` key |
   | `WHATSAPP_WEBHOOK_TOKEN` | the same random string you used in the webhook URL above |

   These three are deliberately **not** prefixed with `VITE_` — that prefix is what makes a
   variable ship to the browser, and the service role key must never do that. It only exists
   inside the serverless function, which runs on Netlify's servers, not in anyone's browser.
4. Redeploy. In **Manage Staff**, add each teacher's WhatsApp number (with country code, e.g.
   `+639171234567`) to their profile.
5. Have that teacher send **"join &lt;your-sandbox-code&gt;"** to the Twilio Sandbox number once
   (a one-time Twilio Sandbox requirement), then text **"HI"** to start.

Sandbox numbers work immediately but expire after a few days of inactivity and only reach numbers
that have joined the sandbox — fine for testing with your pilot teachers. Moving to a real,
always-on WhatsApp Business number later means completing Meta's business verification through
Twilio (or Meta directly) — a one-time setup only your organization can do, since it's tied to
your business identity. The webhook code itself doesn't change either way.

*A conversation only ever touches the specific learner scores it's told to — it never overwrites
Summative Test scores already entered on the web unless it's specifically asked for them.*

## New: email whitelist (shared password model)

Nobody can create an account unless their email is on **Allowed Emails** (admin-only screen)
first — enforced by a database trigger, so it can't be bypassed by hitting the API directly, not
just hidden in the UI. Add every teacher's email there, then tell them the shared password
out-of-band (a text, a printed sheet at a staff meeting, whatever's easiest) and have them sign up
with their whitelisted email + that password.

One honest tradeoff worth knowing: everyone sharing a password means anyone who has it could, in
principle, sign in as anyone else if they also knew that person's email. What it doesn't affect is
accountability *within* the app — every attendance mark and score is still stamped with whichever
account actually made the edit, because that's tied to the session, not the password. If that
tradeoff stops feeling worth the simplicity later, moving each teacher to her own password is a
five-minute change per person (Supabase → Authentication → Users → reset), no schema changes
needed.

## New: easier to use, day to day

A few changes aimed specifically at reducing how much a teacher has to think about the *tool*
instead of her students — informed by looking at how Google Sheets, gradebook apps, and
attendance-app UX case studies handle the same problems:

- **Autosave, everywhere.** Attendance and Grades no longer have a "Save" button to remember to
  tap. Every change saves itself about a second after you stop typing, with a small status pill
  ("Unsaved changes" → "Saving…" → "All changes saved") in the same spot Google Docs and Sheets
  use for the same signal. If a save fails (e.g. the connection drops), it keeps retrying and the
  pill turns amber rather than silently losing the edit. Closing the tab with something still
  unsaved shows the browser's native "leave site?" warning as a last-resort safety net.
- **Quarters actually work now.** Grades previously only ever wrote to Q1 — there was no way to
  record Q2–Q4. Fixed; there's now a quarter picker, and the report card shows all four quarters
  side by side with a computed Final Grade per subject, closer to how a real report card reads.
- **Mark all present**, then just tap the few exceptions — matches how teachers already do
  attendance on paper, rather than requiring a tap per learner every day.
- **Search box** appears once a section has more than a handful of learners, on both Attendance
  and Grades.
- **A date picker on Attendance** — no longer locked to "today," so a teacher can catch up on a
  day she missed or double check last Tuesday.
- **Friendlier error messages.** A duplicate LRN now says exactly that instead of a raw database
  error; a few other common mistakes are translated similarly (`src/lib/api.js`, `friendlyMessage`).
- **LRNs are now enforced unique** at the database level — DepEd's LRN is a national identifier,
  so two learners silently sharing one was a real data-integrity gap, not just a nice-to-have.
- **Installable as an app.** "Add to Home Screen" now works properly on both Android and iOS
  (`public/manifest.webmanifest`), so it can sit on a teacher's phone like a normal app icon
  instead of living inside a browser tab — a small thing that matters a lot for comfort with less
  tech-savvy staff.
- **Faster loading.** Each screen now loads only its own code instead of one big bundle for the
  whole app (route-level code splitting) — meaningfully faster on the kind of patchy connections
  some campuses have. The spreadsheet-export library in particular is large and now only loads
  for someone who actually clicks Export.

## New: export to Excel (backup)

Both the admin Overview and the teacher Dashboard have an **Export to Excel** button. It builds
a real `.xlsx` workbook, right in the browser, with one sheet each for Schools, Sections,
Students, Enrollments, Attendance, Scores (raw components *and* the computed grade, side by
side), and Descriptive Ratings — then downloads it immediately, no server round trip involved
beyond fetching the data.

It's scoped by the same row-level security as everything else: an org admin exports everything
across all six schools, a school admin gets their campus, and a teacher gets her own section(s) —
same query, different results, automatically. Run it periodically and keep the file somewhere
safe (a shared drive, email it to yourself) as a real off-platform backup — if Supabase were ever
unreachable, this file has everything needed to reconstruct records by hand.



## Project structure

```
src/
  pages/            one file per screen (Analytics.jsx, AdminWhitelist.jsx are new)
  components/       shared UI + AppShell (nav) + ProtectedRoute (auth guard)
                     + AutosaveStatus.jsx, ExportDataButton.jsx
  context/          AuthContext — session, profile, sign in/up/out
  lib/
    supabaseClient.js  the Supabase connection
    api.js             every database query the app makes, in one place
    grading.js         DepEd Order 015 s.2026 grade computation — pure functions, no I/O
    nav.js             shared sidebar/tab-bar config for teacher + admin shells
    useAutosave.js      debounced autosave hook used by Attendance and Grades
    exportExcel.js      builds the .xlsx backup workbook (lazy-loaded, see below)
netlify/functions/
  whatsapp.js       the WhatsApp bot webhook (server-side only, uses the service role key)
supabase/
  schema.sql                                     run once, first
  migration_002_analytics_whatsapp_whitelist.sql  run once, second
public/
  manifest.webmanifest   enables "Add to Home Screen" on phones
```

## Known limitations (good next steps, not bugs)

- **Elementary-style advising only.** A section has one adviser teaching every subject to that
  class — not yet built for the high school's departmentalized, per-subject teachers.
- **No CSV roster import yet.** Learners are added one at a time from the School screen.
- **SF1, SF4, SF5, and SF6 are intentionally not generated here** — only official when produced
  by DepEd's LIS directly.
- **WhatsApp flow assumes the standard 50/30/100 point scale.** If a teacher's actual assessment
  used different totals, she (or an admin) can correct the exact points on the web app afterward.
- **Single school year**, though the schema already tracks `school_year` throughout for when a
  rollover screen gets built.
- **The Excel export is one-directional.** It's a real backup of everything, but there's no
  "import this workbook back in" screen yet — restoring from it today means re-entering data by
  hand, or someone comfortable with SQL loading it back into Supabase directly. Worth building if
  the export ever needs to double as a disaster-recovery path rather than just a periodic backup.
