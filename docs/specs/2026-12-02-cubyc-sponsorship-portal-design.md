# CUBYC Fest 2027 — Sponsorship Portal: Design

*Written 2 Dec 2026. Status: draft for approval.*

## 1. Why this exists

The CUBYC Fest 2027 sponsorship team (CHRIST (Deemed to be University), Bangalore Yeshwanthpur Campus; fest on 4–5 Feb 2027) runs its outreach on three Excel workbooks:

- **`CUBYC FEST.xlsx`** — one tab per member (ABHIRAM U, SHASHWAT, RAJANISH, KESHAV, YASASHWI, SAMARTH). ~450 contacts (company, person, LinkedIn, title, email, phone) plus one column per day for short free-text notes ("call in evening", "will see the brochure", "mailed"). Also `Target Domains` (38 industries) and `Companies to target`.
- **`CUBYC_Fest_2027_Sponsorship_Tracker .xlsx`** — the official record. `Company Tracker` (one row per company, 14 stages, cash and in-kind kept separately, 70% cash rule, payment and TDS), `Company Updates` (dated log), `Daily Activity` (each member's end-of-day counts), `Daily Summary`, a `Dashboard` for faculty/leadership, `Setup` (targets, team list, dropdown lists) and `How to Use` (definitions).
- **`CUBYC Fest 2027 – Sponsor Prospects (…).xlsx`** — 50 researched prospects with quote to ask, category, recent raise, partnership type, pitch angle, watch-outs; ~100 contacts with verified LinkedIn.

What goes wrong: the same work is typed two or three times; daily notes in personal tabs rarely reach the tracker (≈450 contacts in personal tabs, 67 companies in the tracker); and people collide without knowing — *Bombay Shaving Company* is in both Abhiram's and Samarth's tabs with different notes.

**The portal replaces all three workbooks with one shared web app.** Members log what they did (they still call from their phones and email from their own mail — the site never calls or emails sponsors). Everyone on the team sees who is talking to whom and what was said. Faculty coordinators log in and see live progress without asking. Admins can change every setting and list without a developer.

**Success looks like:** members log a call faster than they could type it in a sheet; nobody calls a person a teammate already has; follow-ups don't slip; the faculty dashboard is always current and matches the workbook's own definitions; next year's team inherits this year's contacts and outcomes.

## 2. Goals, non-goals, anti-goals

**Goals**
1. One record of companies, contacts and every interaction, shared live across the team.
2. Per-person claims on contacts, with search and duplicate checks so collisions are visible before a call.
3. A 15-second "log a call" flow that also moves the company's stage.
4. Automatic follow-up reminders (in-site list + morning email digest).
5. Attendance marked on first sign-in each day.
6. A live faculty dashboard reproducing the workbook Dashboard and Daily Summary.
7. An admin area where every setting, list, template and team member is editable.
8. Export to Excel/CSV and a live Google Sheets feed.
9. One-time import of the three existing workbooks.

**Non-goals**
- Calling, emailing or WhatsApp-ing sponsors from the site.
- AI features (scoring, drafting, summaries).
- A public website or sponsor-facing pages.
- Collecting payments.

**Anti-goals** (failure even if it technically works)
- Logging takes longer than the spreadsheet did.
- Dashboard numbers that disagree with the definitions in the workbook's `How to Use` sheet.
- Faculty able to change deal data.
- Two members working the same contact without either of them knowing.
- A generic, templated "AI-made" look.

## 3. Constraints

- **Stack (decided by the user):** Supabase (Postgres, Auth, Realtime, Storage) and Vercel hosting.
- **Time:** the campaign is already in week 3 of 10 (started 16 Nov 2026; week 10 ends 24 Jan 2027). The core must be usable within days, not weeks — see the phasing in §7.
- **Cost:** free tiers of Supabase, Vercel and the mail sender.
- **Devices:** members log from their phones right after calls; faculty and admins mostly use laptops. Logging screens are mobile-first.
- **Local machine:** Node.js and Python are not installed on the user's PC; Node.js LTS must be installed to build.
- **Users:** ~10 members, a few faculty coordinators, 1–2 admins.

## 4. Approaches considered

| Approach | Trade-off | Verdict |
|---|---|---|
| **Next.js (App Router) + Supabase on Vercel** | One app for team, faculty and admin; server-side code for creating logins, exports, the Sheets feed and the daily digest; Vercel is built for it. | **Chosen** (the user left the how to us). |
| React-only page (Vite) + Supabase | Slightly less to learn, but creating logins, exports and the feed need separate Supabase Edge Functions, so it's about the same work with weaker structure. | Rejected. |
| Google Sheets as the database with a form on top | Familiar, but no real per-person claims or permissions, slow at 450+ contacts, and discards the chosen Supabase. | Rejected. |

## 5. Who uses it and what they can do

Roles are set by an admin. No public sign-up: admins create accounts (email + password), and users can change their own password.

| Role | Can do |
|---|---|
| **Member** | See everything; add companies and contacts; claim free contacts; log interactions on any contact at a company they work on; update the company's stage and amounts for companies where they hold a contact; submit the daily report; tick deliverables. |
| **Admin** (team lead; the user) | Everything a member can, plus: edit any record, reassign or release any claim, approve flagged deals, all settings and lists, templates, team accounts, imports, export feed tokens. |
| **Faculty** | Read everything (dashboard, companies, contacts, histories, attendance, reports); leave comments on companies; suggest leads. Cannot edit deal data. |

Permissions are enforced in the database (Supabase Row Level Security), not only in the UI.

## 6. What the product does

### 6.1 Sign-in and attendance
- **"Start work" button (decided):** the member home screen shows a "Start work" button until it's tapped once that day (Asia/Kolkata time); tapping records attendance with the time. Logging an interaction before tapping prompts "Start work first?" with one tap. Phones stay signed in, so attendance doesn't depend on typing a password. Recorded for members only, not faculty.
- Faculty and admins see a "Today" strip (who is in, at what time) and a weekly attendance grid per member.

### 6.2 Companies and contacts
- **Company:** name, category, deal type (Sponsorship / General Partner), package/tier, stage, company lead, lead source, quoted cash & in-kind, agreed cash & in-kind, agreement signed on, invoice raised on, cash received, TDS, payment received on, decline reason, "try again next year", research fields from the prospects file (quote to ask, recent raise, pitch angle, watch-outs, founded, HQ), notes.
- **Contact:** belongs to a company; name, title, level (Founder / C-suite / Manager / other), LinkedIn, email, phone, claimed by, claimed on, next follow-up date, last activity.
- **Claims are per contact.** A member claims a free contact; nobody else can claim it. Several members may hold different contacts at the same company; all of them see the company's full timeline live.
- **Who can log on a contact** *(our call)*: only the member holding it, or an admin, can log calls and outcomes on it. Logging on an unclaimed contact claims it automatically. Any member can add a plain *Note* to any contact (e.g. a teammate who sat in on a meeting), and it shows in the timeline marked as theirs.
- **Company lead** = the first member to claim a contact at that company (admin can change it). It's who faculty go to with questions.
- **Search everywhere** by company, person, phone, email or LinkedIn. Each result shows who holds the contact and their last logged interaction ("Abhiram U · 2 Dec · asked for brochure").
- **Duplicate check on add:** a new company or contact that matches an existing one (normalised name; same phone, email or LinkedIn) is blocked with a link to the existing record and its owner.
- **Stale claims:** a claimed contact with no logged activity for *N* days (default 7, admin-set) warns its owner; after a further *M* days (default 3) it is released to the pool and the owner and admins are told.

### 6.3 Logging an interaction (the core flow)
Opened from a contact, or from a "Log" button that starts with a company/person search. Mobile-first, one screen:

- Type: Call (default) / Email / WhatsApp / Meeting / Note.
- Outcome (each with the stage change and reminder it causes; mapping editable by admin):

| Outcome | Company stage | Next reminder |
|---|---|---|
| Not picked up | unchanged | next day |
| Spoke | unchanged unless chosen | optional date |
| Asked to call back on [date] | Call or meeting scheduled | that date |
| Meeting booked on [date] | Call or meeting scheduled | that date |
| Proposal sent (+ amount quoted cash/in-kind, tier) | Proposal sent | after proposal-gap days (default 3), repeating while no reply |
| Got back – interested / negotiating | Replied / Negotiation | optional date |
| Verbally agreed | Verbally agreed | — |
| Declined (+ reason, try-again-next-year) | Declined | — |

- **Stage moves forward only when it changes automatically** *(our call)*: an outcome never pulls a company back to an earlier stage (e.g. "Asked to call back" on a second contact doesn't undo Negotiation). Members who hold a contact at the company can set the stage by hand, including backward; that change goes in the audit log.
- Notes (free text). Save. The entry appears instantly on the company timeline for everyone.
- All interactions with one contact read as one conversation; follow-ups are just later entries.
- A member can edit or delete their own entry for 24 hours; admins any time. Edits are kept in the audit log.

### 6.4 Follow-ups and reminders
- Home screen for members opens on **Follow-ups due today**, then **Overdue** (red, at top until logged), then **Upcoming**.
- Reminder dates come from the table above and can be overridden on any contact.
- **Morning digest email** at 8:00 IST to each member: today's follow-ups and overdue items, with links. Admins get a team summary. Can be turned off per user and globally.
- Faculty see overdue counts per member.

### 6.5 Daily report
- One per member per day, matching the `Daily Activity` sheet: emails sent, follow-ups sent, replies received, meetings booked, amount in discussion (cash and in-kind), highlights.
- **Calls made is computed** from logged calls and shown, not typed. Bulk emails are entered as a count here rather than logged one by one.

### 6.6 Faculty dashboard
Reproduces the workbook `Dashboard` and `Daily Summary`, using the definitions in its `How to Use` sheet exactly:
- Tiles: overall goal, total quoted, closed (signed deals), pending (open pipeline), money raised (cash received), payment pending, cash closed, in-kind closed, cash share of closed, general partners closed, progress to goal, days to fest; plus latest update time.
- Pipeline by stage (companies and value quoted).
- Weekly closing — target vs actual per campaign week, cash target vs cash closed, status (Missed / In progress / Upcoming), cumulative.
- Daily summary table (date-wise emails, follow-ups, replies, calls, meetings, updates logged, deals signed, closed, cumulative vs target).
- Per member: contacts held, calls this week, proposals out, closed, overdue follow-ups, attendance.
- A live feed of the latest logged interactions.

Definitions (from the workbook): *Closed* = stage is Agreement signed or Payment received, at agreed amounts. *Pending* = quoted value of companies in any stage except Agreement signed, Payment received, Declined, Cold. *Money raised* = cash received. *Payment pending* = closed cash − cash received − TDS. *General partners* are tracked separately and excluded from weekly targets and progress to goal. *Cash rule*: a deal with cash share below the minimum (70%) needs lead approval.

### 6.7 Sponsorship safeguards
- **Slot and category clash.** Each package/tier has a slot count (e.g. one Title sponsor). Proposing or agreeing a tier that is already full, or signing a company whose category already has a signed sponsor (where that category is marked exclusive), shows a warning naming the existing deal. The proposer can still save with a reason; admins see it.
- **Do-not-pitch.** Categories/keywords flagged in the admin list (from Plan pt 12: alcohol, tobacco, aerated and caffeinated drinks, tin cans, hair colour/skincare/cosmetics, hostels, coaching centres and educational institutions, printed or round-neck T-shirts, anything hurting a community's religious identity) trigger a warning when a company is added or categorised.
- **Approval flag.** A deal agreed below the tier's brochure price, or below the minimum cash share, is marked "Needs lead approval" until an admin approves it.
- **Audit log.** Every change to stage, amounts, dates, claims and approvals records who, when, old and new value. Visible to admins and faculty on each company.

### 6.8 After signing
- **Deliverables checklist** per sponsor (logo on banners, stall, social posts, stage mentions, etc.; admin-editable default list per tier). Each item: due date, done, done by, photo proof (Supabase Storage).
- **Paperwork trail**: agreement signed on, invoice raised on, cash received, TDS, payment received on. Payments go only to the university account (shown as a reminder on the form).
- A per-sponsor **fulfilment report** (deliverables with photos) that can be downloaded after the fest.

### 6.9 Faculty input
- Comments on any company (visible to team and faculty).
- **Suggest a lead**: company, person, contact details, note. Lands in an admin queue to accept (creates company/contact, source = Faculty referral) or dismiss.

### 6.10 Templates
- Library of email templates and call scripts with placeholders (`{contact_first_name}`, `{company}`, `{member_name}`, `{tier}`, `{brochure_link}`…). Members open one from a contact, it fills in, and they copy it to their own mail. Admin creates and edits them; changes apply to everyone.
- The digest email's wording is a template too.

### 6.11 Admin area
Everything in the workbook `Setup` sheet and every dropdown is editable here, applied live for everyone:
- Targets & dates: overall goal, weekly target, weekly minimum cash, minimum cash share, campaign start, number of weeks, fest start/end.
- Reminder rules: proposal follow-up gap, not-picked-up retry, stale-claim warning and release days, digest time and on/off.
- Lists: stages (order, and whether each counts as closed / open / dead), deal types, categories (+ exclusive flag, do-not-pitch flag), packages/tiers (brochure price, slot count, deal type, default deliverables), decline reasons, lead sources, outcome → stage/reminder mapping.
- **Team management (Phase 1):** add a person (name, email, phone, role: member / admin / faculty, role group: List builder, Outreach, Caller, Closer, Team lead) and **create their login** by setting a starting password the admin hands over (the person can change it after signing in); edit any of those details; **reset a password**; **remove** a person, which blocks their sign-in immediately but keeps everything they logged, attributed to them, and asks the admin to reassign their contacts to someone else or release them to the pool. A removed person can be restored. Applies to faculty accounts too.
- Templates (6.10), approvals queue, lead suggestions queue, import, export feed tokens.

### 6.12 Export
- Every list view (companies, contacts, interactions, daily reports, attendance, dashboard tables) downloads as **Excel (.xlsx) or CSV**, respecting current filters.
- **Live Google Sheets feed:** admin generates a secret link per dataset; in Google Sheets, `=IMPORTDATA("<link>")` pulls it and refreshes automatically (Google refreshes roughly hourly). Links can be revoked.

### 6.13 Switch-over and spreadsheet upload
**Switch-over (decided):** the team moves to the site in one go. On a set day the three workbooks are imported once, the sheets are frozen as an archive, and all work happens in the site from then on. There is no ongoing two-way sync.

**Spreadsheet upload (decided, admin, Phase 1, ongoing):** an admin can upload an .xlsx or .csv at any time, e.g. a new prospect list from a teammate or a researched list like the prospects file. Steps: pick the sheet → match its columns to site fields (the site guesses from headers like "Company", "Name", "LinkedIn", "Email ID", "Phone Number"; the admin corrects) → choose whether rows become unclaimed or are claimed by a chosen member → preview showing **new**, **duplicate** (already in the site, with who holds it) and **conflict** rows → confirm. Uploads only add new companies/contacts and fill empty fields on existing ones; they **never overwrite** data already in the site. Each upload is recorded (who, when, file, counts) and can be undone as a batch within 24 hours.

**Initial import (one-time, at switch-over)** uses the same upload engine with saved mappings for the three workbooks:
- From the Tracker: `Company Tracker` → companies (stage, member, amounts, dates); `Company Updates` → interactions; `Daily Activity` → daily reports; `Setup` → settings, team list and all dropdown lists.
- From `CUBYC FEST.xlsx`: each member tab → contacts claimed by that member; non-empty date-column notes → interactions dated that day; `Target Domains` → categories reference.
- From the prospects file: the 50 companies with research fields and ~100 contacts, unclaimed.
- Companies are merged by normalised name; contacts by phone/email/LinkedIn. **Conflicts** (same contact claimed in two tabs, e.g. Bombay Shaving Company) go to an admin review list instead of being guessed.

### 6.14 Seasons *(our call)*
Every stage, claim, amount, target, report and attendance record belongs to a **season** (CUBYC 2027 now). Built in from day one because adding it later means migrating every table. After the fest, an admin starts a new season: companies, contacts and all history are kept; claims are released, stages reset to *Not contacted*, targets re-entered. Companies marked "try again next year" are listed first for the new team.

## 7. Phasing (builder's call, proposed)

Because the campaign is live, ship in two drops. No hard date was given, so Phase 1 is built in this order, each usable as it lands: (a) logins, team management and attendance; (b) companies, contacts, claims, search and call logging with in-site reminders, the thing members use every day; (c) spreadsheet upload and the switch-over import; (d) faculty dashboard and daily report; (e) admin settings and lists, export, audit log. Target: Phase 1 in about two weeks.

- **Phase 1 — replace the sheets:** accounts and team management (create logins, edit, reset password, remove/restore), attendance, companies/contacts/claims/search/duplicate check, log-an-interaction with stage changes and reminders (in-site), daily report, faculty dashboard, admin settings/lists/team, import, Excel/CSV export, audit log.
- **Phase 2 — the rest:** morning digest email, stale-claim release, slot/category clash and do-not-pitch warnings, approval queue, deliverables and fulfilment report, templates library, faculty comments and lead suggestions, Google Sheets feed.

## 8. Look and feel

A focused working tool, not a marketing site: dense, readable tables on desktop; large tap targets and one-hand logging on phones; Indian number formatting (₹12,00,000 and "12.0 L"); clear status colours used consistently for stages; light and dark modes. No stock illustrations, gradients or decorative filler. CUBYC/CHRIST branding (name and colours) in the header only; brand colours to be taken from the fest brochure or website once available.

## 9. Left to the builder

- Data model details, file layout, UI component library, and charting library.
- Mail sender for the digest. Note: services like Resend need a verified domain to mail other people; without a domain, a dedicated team Gmail account over SMTP with an app password works within free limits.
- Exact matching rules for duplicate detection (beyond phone/email/LinkedIn exact match and normalised company name).
- How realtime updates are delivered (Supabase Realtime subscriptions vs refetch).
- Test strategy.
