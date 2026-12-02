# CUBYC Sponsorship Portal Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** One shared web app that replaces the three CUBYC Fest 2027 sponsorship workbooks: members log calls and claim contacts, faculty watch a live dashboard, admins change every setting.

**Architecture:** Next.js App Router app on Vercel. Supabase Postgres holds all data with Row Level Security enforcing roles, and Supabase Auth handles logins. Business rules (stage moves, reminder dates, dashboard maths, duplicate matching, import planning) live in pure TypeScript modules under `src/lib/domain/`, which are unit-tested and called from server actions. Two Vercel cron routes send the morning digest and release stale claims.

**Tech Stack:** Next.js 15 (App Router, Server Actions, TypeScript strict), Tailwind CSS v4, `@supabase/ssr` + `@supabase/supabase-js`, `zod`, `exceljs` (read and write .xlsx), `papaparse` (CSV), `nodemailer` (Gmail SMTP), `vitest`. No chart library: tiles, tables and CSS bars.

**Spec:** `docs/specs/2026-12-02-cubyc-sponsorship-portal-design.md`

## Global Constraints

- Time zone for every "today", attendance day, report day, reminder and cron: **Asia/Kolkata**. The server runs in UTC, so never use `new Date().toDateString()`.
- Money is stored as whole rupees (`bigint`). Display uses Indian grouping (`₹12,00,000`) and lakh short form (`12.0 L`).
- Roles: `admin`, `member`, `faculty`. No public sign-up. Faculty cannot write deal data (enforced by RLS).
- Every season-scoped row carries `season_id`. Current season = `settings.current_season_id`.
- Dashboard definitions are copied exactly from the workbook's `How to Use` sheet (spec §6.6).
- Defaults from the workbook `Setup`: goal 1,00,00,000; weekly target 10,00,000; weekly min cash 7,00,000; min cash share 0.70; campaign start 2026-11-16; 10 weeks; fest 2027-02-04 to 2027-02-05; pipeline 3–4× weekly target. Reminder defaults: proposal gap 3 days, not-picked-up retry 1 day, stale warn 7 days, stale release +3 days, digest 08:00.
- Stage list, in order: Not contacted, Email sent, Follow-up 1, Follow-up 2, Follow-up 3, Replied, Call or meeting scheduled, Proposal sent, Negotiation, Verbally agreed, Agreement signed, Payment received, Declined, Cold. Closed = {Agreement signed, Payment received}. Dead = {Declined, Cold}.
- Uploads never overwrite existing values; they only add rows or fill empty fields.
- No generic "AI" look: no gradients, no stock illustrations, no emoji icons. Mobile-first logging screens.
- Secrets only in env vars: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `CRON_SECRET`, `GMAIL_USER`, `GMAIL_APP_PASSWORD`, `APP_URL`.

## Review Focus

1. **Two members claim the same free contact at the same moment.** One wins; the other sees "Taken by <name>" and nothing is overwritten. Test: Task 5, `claimContact` race test.
2. **Indian phone formats and Excel-mangled phones** (`+91 98831 79066`, `9883179066`, `7.042719992E9`, `90096 55118`) must match as the same number. Test: Task 1, `normalizePhone`.
3. **Excel date serials and blank cells** in uploads (`46337` → 2026-11-11; blank in-kind → 0, never NaN). Test: Task 8, `parseCell`.
4. **IST day boundary.** A call logged at 23:50 IST counts for that day, not the next UTC day. A digest at 08:00 IST covers that IST date. Test: Task 1, `todayIST` / `istDateOf`.
5. **Messy company names** (`"OutNorm Capital "`, `"Bombay Shaving Company"` vs `"bombay shaving co."`, `"Axis Bank (IIMB)"`) are flagged as duplicates instead of creating second copies. Test: Task 1, `normalizeCompany`.

---

## File Structure

```
supabase/migrations/0001_schema.sql      tables, enums, indexes
supabase/migrations/0002_rls.sql         helper fns + policies
supabase/migrations/0003_triggers.sql    audit log, updated_at, company lead
supabase/seed.sql                        season 2027, settings, lists from Setup sheet
scripts/verify-rls.mts                    signs in as each role, asserts allowed/denied writes
src/lib/supabase/server.ts | client.ts | admin.ts   clients (admin = service role, server-only)
src/lib/auth.ts                          getSessionProfile(), requireRole()
src/lib/domain/ist.ts                    IST date helpers
src/lib/domain/money.ts                  formatINR, formatLakh
src/lib/domain/dedupe.ts                 normalizers + findDuplicates
src/lib/domain/stages.ts                 stage ordering + applyOutcome
src/lib/domain/reminders.ts              nextFollowUp
src/lib/domain/dashboard.ts              computeDashboard
src/lib/domain/safeguards.ts             checkClash, checkDoNotPitch, needsApproval
src/lib/domain/templates.ts              fillTemplate
src/lib/import/parse.ts | mapping.ts | plan.ts | legacy.ts
src/app/login/page.tsx
src/app/(app)/layout.tsx                 shell + role-aware nav
src/app/(app)/page.tsx                   member home (Start work, follow-ups) / faculty → dashboard
src/app/(app)/companies/…  contacts/…  log/…  report/…  dashboard/…  attendance/…
src/app/(app)/admin/{team,settings,lists,templates,import,approvals,suggestions,feeds,season}/…
src/app/api/export/[dataset]/route.ts    xlsx/csv download
src/app/api/feed/[token]/route.ts        CSV for Google Sheets IMPORTDATA
src/app/api/cron/digest/route.ts | cron/stale/route.ts
src/components/…                         UI primitives (Button, Field, Table, Badge, Sheet, StageBadge, Money)
vercel.json                              crons
```

## Data Model (the interface every task shares)

All tables have `id uuid pk default gen_random_uuid()`, `created_at timestamptz default now()`.

- `seasons(name text unique, starts_on date, is_current bool)`
- `profiles(id uuid pk = auth.users.id, full_name, email, phone, role text check in ('admin','member','faculty'), role_group text, active bool default true, digest_opt_in bool default true)`
- `settings(id int pk = 1, current_season_id, goal, weekly_target, weekly_min_cash, min_cash_share numeric, campaign_start date, campaign_weeks int, fest_start date, fest_end date, pipeline_min numeric, pipeline_max numeric, proposal_gap_days int, retry_days int, stale_warn_days int, stale_release_days int, digest_hour int, digest_enabled bool, brochure_link text)`
- `stages(name text unique, position int, kind text check in ('open','closed','dead'))`
- `deal_types(name)`, `decline_reasons(name)`, `lead_sources(name)` (each: `name text unique, position int, active bool`)
- `categories(name unique, exclusive bool, do_not_pitch bool, position, active)`
- `tiers(name unique, deal_type, brochure_price bigint, slots int null, default_deliverables text[], position, active)`
- `do_not_pitch_keywords(keyword text unique)`
- `outcomes(key text unique, label, target_stage text null, reminder text check in ('none','next_day','proposal_gap','pick_date'), needs_amount bool, needs_reason bool, position)`. Seeded with the 9 outcomes in spec §6.3.
- `companies(season_id, name, name_norm, category, deal_type, tier, stage default 'Not contacted', lead_id → profiles, source, quoted_cash, quoted_inkind, agreed_cash, agreed_inkind, signed_on date, invoice_on date, cash_received, tds, paid_on date, decline_reason, retry_next_year bool, approval text check in ('none','needed','approved') default 'none', research jsonb, notes, updated_at)`; unique `(season_id, name_norm)`.
- `contacts(company_id, name, title, level, linkedin, linkedin_norm, email, email_norm, phone, phone_norm, claimed_by → profiles null, claimed_at, next_follow_up date null, last_activity_at, stale_warned_at)`.
- `interactions(season_id, company_id, contact_id null, member_id, kind text check in ('call','email','whatsapp','meeting','note'), outcome_key null, notes, stage_after, follow_up_on date null, happened_on date, edited_at)`.
- `daily_reports(season_id, member_id, day date, emails_sent, followups_sent, replies, meetings, discuss_cash, discuss_inkind, highlights)`; unique `(member_id, day)`.
- `attendance(season_id, member_id, day date, started_at timestamptz)`; unique `(member_id, day)`.
- `deliverables(company_id, item, due_on, done bool, done_by, done_at, photo_path)`.
- `comments(company_id, author_id, body)`.
- `lead_suggestions(author_id, company_name, person, phone, email, linkedin, note, status text check in ('open','accepted','dismissed'))`.
- `templates(name, kind text check in ('email','script','digest'), subject, body, position)`.
- `audit_log(table_name, row_id, field, old_value, new_value, actor_id, at)`.
- `import_batches(actor_id, file_name, counts jsonb, undone_at)`; `companies` and `contacts` get `import_batch_id null`.
- `feed_tokens(dataset text, token text unique, revoked bool)`.

---

### Task 1: Scaffold + core domain helpers

**Files:**
- Create: the Next.js app at the repo root (`package.json`, `src/app`, Tailwind, `vitest.config.ts`), `src/lib/domain/ist.ts`, `money.ts`, `dedupe.ts`
- Test: `src/lib/domain/__tests__/ist.test.ts`, `money.test.ts`, `dedupe.test.ts`

**Interfaces:**
- Produces: `todayIST(now?: Date): string` (YYYY-MM-DD); `istDateOf(ts: Date|string): string`; `addDays(day: string, n: number): string`; `daysBetween(a: string, b: string): number`; `formatINR(n: number|null): string`; `formatLakh(n: number): string`; `normalizeCompany(s): string`; `normalizePhone(s: string|number|null): string|null` (last 10 digits); `normalizeEmail`; `normalizeLinkedIn` (handle `in/<slug>`, lower-case); `findDuplicates(candidate, existing): {kind:'company'|'contact', id, by:'name'|'phone'|'email'|'linkedin'}[]`.

- [ ] **Step 1:** `git init`, `npx create-next-app@latest . --ts --tailwind --app --src-dir --eslint --use-npm --no-turbopack --import-alias "@/*"` (move the existing `docs/` and the xlsx files under `data/legacy/` first, and add `data/` to `.gitignore` because it holds personal phone numbers). Install `@supabase/ssr @supabase/supabase-js zod exceljs papaparse nodemailer` and dev `vitest @types/papaparse @types/nodemailer tsx`. Add the script `"test": "vitest run"`.
- [ ] **Step 2: Failing tests**
```ts
expect(todayIST(new Date('2026-12-02T18:20:00Z'))).toBe('2026-12-02')   // 23:50 IST
expect(todayIST(new Date('2026-12-02T18:31:00Z'))).toBe('2026-12-03')   // 00:01 IST
expect(addDays('2026-12-30', 3)).toBe('2027-01-02')
expect(formatINR(1200000)).toBe('₹12,00,000'); expect(formatINR(null)).toBe('–')
expect(formatLakh(1000000)).toBe('10.0 L'); expect(formatLakh(10000000)).toBe('1.00 Cr')
for (const p of ['+91 98831 79066','9883179066','098831-79066']) expect(normalizePhone(p)).toBe('9883179066')
expect(normalizePhone(7042719992)).toBe('7042719992'); expect(normalizePhone('7.042719992E9')).toBe('7042719992')
expect(normalizePhone('22')).toBeNull()
expect(normalizeCompany('OutNorm Capital ')).toBe(normalizeCompany('outnorm capital'))
expect(normalizeCompany('Axis Bank (IIMB)')).toBe('axis bank')
expect(normalizeCompany('Bombay Shaving Co.')).toBe(normalizeCompany('Bombay Shaving Company'))
expect(normalizeLinkedIn('linkedin.com/in/jainsukesh')).toBe(normalizeLinkedIn('https://www.linkedin.com/in/JainSukesh/'))
```
plus `findDuplicates` returning `by:'phone'` for a contact whose phone matches an existing one with a different name.
- [ ] **Step 3:** Run `npm test`. Expect FAIL.
- [ ] **Step 4:** Implement. `normalizeCompany`: lower-case, strip a trailing `(...)`, punctuation and the suffixes `pvt ltd|private limited|ltd|limited|inc|co|company|india`, then collapse spaces. IST is computed as UTC + 330 minutes on the timestamp, with no locale dependence.
- [ ] **Step 5:** `npm test` should PASS. Commit `feat: scaffold app and core domain helpers`.

### Task 2: Database schema, RLS, seed

**Files:** `supabase/migrations/0001_schema.sql`, `0002_rls.sql`, `0003_triggers.sql`, `supabase/seed.sql`, `scripts/verify-rls.mts`, `.env.local.example`

**Interfaces:**
- Produces: the Data Model above. SQL helpers `public.my_role() returns text` and `public.is_staff() returns bool` (admin or member), both `security definer stable`. A trigger that writes `audit_log` on UPDATE of `companies` (stage, tier, deal_type, every money and date column, lead_id, approval) and `contacts` (claimed_by), with actor `auth.uid()`. A trigger that sets `companies.lead_id` to the first `claimed_by` when the lead is null.

- [ ] **Step 1:** Write the migrations. RLS:
  - all tables: SELECT for any active profile
  - `settings` and lists, `templates`, `feed_tokens`, `import_batches`: write admin only
  - `companies`, `contacts`: INSERT by staff; UPDATE by admin, or by a member when the row is a contact they hold or a company where they hold a contact; claim/unclaim goes through RPC `claim_contact(p_contact uuid) returns profiles.full_name`, an atomic `update … where claimed_by is null returning`, which returns the holder's name when the contact is already taken
  - `interactions`: INSERT by staff where `member_id = auth.uid()` and (kind = 'note', or the contact is held by the member, or the member is admin); UPDATE/DELETE by the author within 24 h, or by admin
  - `attendance`, `daily_reports`: insert/update own rows
  - `comments`, `lead_suggestions`: insert by any role; edit own
  - `audit_log`: read admin + faculty, never writable by clients
- [ ] **Step 2:** `seed.sql` holds season "CUBYC 2027" (current), settings with the Global Constraints defaults, and every Setup list verbatim: 14 stages, 2 deal types, 23 categories, 18 tiers with brochure prices (Title 40,00,000 → slots 1; Co-title 30,00,000 → 1; Powered by 20,00,000 → 1; Co-powered 15,00,000 → 2; Associate 10,00,000 → null; Event partner 7,00,000 → null; General partner rows have no price), 9 outcomes, decline reasons (Budget used up, Wrong timing, Not our audience, No response, Policy – no fest sponsorships, Other), lead sources (Cold call, LinkedIn, Email, Alumni, Faculty referral, Personal network, Other), and do-not-pitch keywords from Plan pt 12.
- [ ] **Step 3 (needs user):** Create the Supabase project. Apply migrations and seed via the Supabase SQL editor, or `npx supabase db push` with the access token. Fill `.env.local`.
- [ ] **Step 4:** `scripts/verify-rls.mts` uses the service role to create three test users (admin, member A, member B, faculty), then signs in as each and checks:
  - faculty update on a company is denied
  - member B logging a call on A's contact is denied, but B adding a note is allowed
  - two parallel `claim_contact` calls give exactly one winner
  - a member can't edit settings

  It deletes the users afterwards. Run `npx tsx scripts/verify-rls.mts`; expect all checks to pass.
- [ ] **Step 5:** Commit `feat: database schema, RLS and seed`.

### Task 3: Auth, app shell, Start work

**Files:** `src/lib/supabase/{server,client,admin}.ts`, `src/middleware.ts`, `src/lib/auth.ts`, `src/app/login/page.tsx`, `src/app/(app)/layout.tsx`, `src/app/(app)/page.tsx`, `src/app/(app)/attendance/actions.ts`, `src/components/ui/*`

**Interfaces:**
- Produces: `getSessionProfile(): Promise<Profile|null>`, `requireRole(...roles: Role[]): Promise<Profile>` (redirects to `/login` or `/`), server action `startWork(): Promise<{startedAt: string}>` (idempotent per IST day), `getTodayAttendance(memberId)`. UI primitives: `Button, Field, Select, Table, Badge, StageBadge, Money, Sheet (bottom sheet on mobile), EmptyState, Toast`.

- [ ] **Step 1:** Middleware refreshes the session and sends signed-out users to `/login`. Inactive profiles are signed out with the message "Your access has been removed. Contact the team lead."
- [ ] **Step 2:** Login page: email + password, with a "Forgot? Ask your team lead to reset it." note. The shell has a header with the CUBYC wordmark and role-aware nav (Member: Home, Companies, Log, Report. Faculty: Dashboard, Companies, Attendance. Admin: all + Admin), a bottom tab bar on mobile, and a "Log" button that's always visible for staff.
- [ ] **Step 3:** Member home: a large "Start work" button until tapped, then "Started 9:42 am". Faculty land on `/dashboard`.
- [ ] **Step 4:** Test (vitest, mocked Supabase client): calling `startWork` twice on the same IST day inserts once and returns the first `startedAt`.
- [ ] **Step 5:** Manually: sign in as a member, tap Start work, reload, and the time is still shown. Commit.

### Task 4: Admin — team management

**Files:** `src/app/(app)/admin/team/page.tsx`, `actions.ts`

**Interfaces:**
- Consumes: `admin.ts` (service role), `requireRole('admin')`
- Produces: `createMember({fullName,email,phone,role,roleGroup,password})`, `updateMember(id, patch)`, `resetPassword(id, newPassword)`, `removeMember(id, {reassignTo: string|null})` (sets `active=false`, bans the auth user via `auth.admin.updateUserById(id,{ban_duration:'876000h'})`, then moves or releases their claims), `restoreMember(id)`.

- [ ] **Step 1:** Write the actions. Validate with zod: password min 8, email unique, role in enum. Removing the last active admin is refused.
- [ ] **Step 2:** UI: a table of people (name, role, group, phone, active, contacts held, last Start work) with an Add person sheet, plus Edit, Reset password (shows the new password once with a copy button), and Remove (dialog: "Give their N contacts to [member ▼] / Release to pool").
- [ ] **Step 3:** Test: `removeMember` with `reassignTo` moves every claim, and with `null` it clears `claimed_by`. Last-admin removal throws `"At least one admin must remain"`.
- [ ] **Step 4:** Manually create a member, sign in as them, remove them, and confirm they're signed out. Commit.

### Task 5: Companies, contacts, search, claims, duplicate check

**Files:** `src/app/(app)/companies/page.tsx`, `companies/[id]/page.tsx`, `companies/actions.ts`, `src/app/(app)/search/route.ts` (or a server action), `src/components/CompanyTimeline.tsx`, `ContactCard.tsx`

**Interfaces:**
- Consumes: `findDuplicates`, `normalize*`
- Produces: `addCompany(input) → {id}|{duplicate: Duplicate[]}`, `addContact(companyId, input) → {id}|{duplicate}`, `claimContact(id) → {ok:true}|{ok:false, holder:string}`, `releaseContact(id)`, `updateCompany(id, patch)`, `search(q): Promise<SearchHit[]>` where `SearchHit = {companyId, companyName, contactId?, contactName?, holderName?, lastNote?, lastAt?, stage}`.

- [ ] **Step 1:** Tests:
  - `addCompany('bombay shaving co')` when "Bombay Shaving Company" exists returns `duplicate[0].by === 'name'`
  - `addContact` with an existing phone returns `by:'phone'`
  - `claimContact` race: two concurrent calls give one `{ok:true}` and one `{ok:false, holder:'<A name>'}`
- [ ] **Step 2:** Implement. Search runs `ilike` over company name, contact name, email, phone_norm and linkedin_norm (it normalises the query first), limited to 20 results, each with holder and last interaction.
- [ ] **Step 3:** Companies list: a filterable table (stage, category, member, tier, "mine") on desktop and cards on mobile. Columns: company, stage, lead, quoted, last activity, next follow-up.
- [ ] **Step 4:** Company page:
  - header with stage, tier, lead, amounts, and approval and clash badges
  - contacts, each with a holder chip and a Claim / Release / Log button
  - a live timeline (Supabase Realtime on `interactions` filtered by `company_id`)
  - research panel, comments, deliverables (Task 14)
- [ ] **Step 5:** Manually: as member A claim a contact, then as B (second browser) see "Abhiram U is in touch" and get "Taken by…" on Claim. Commit.

### Task 6: Log an interaction (stage + reminder rules)

**Files:** `src/lib/domain/stages.ts`, `reminders.ts`, `src/app/(app)/log/LogSheet.tsx`, `log/actions.ts`; tests in `src/lib/domain/__tests__/`

**Interfaces:**
- Produces:
  - `stageIndex(name, stages): number`
  - `applyOutcome(current: string, outcome: Outcome, stages: Stage[]): string`, forward-only: returns `outcome.target_stage` only if its position is higher than `current`. A dead target (Declined) always applies. From a dead stage, any open target applies.
  - `nextFollowUp(outcome: Outcome, day: string, settings, pickedDate?: string): string|null`
  - server action `logInteraction({contactId?, companyId, kind, outcomeKey?, notes, pickedDate?, quotedCash?, quotedInkind?, tier?, declineReason?, retryNextYear?}) → {id}`, which auto-claims an unclaimed contact, inserts the interaction, updates `companies.stage` and amounts, sets `contacts.next_follow_up` and `last_activity_at`, and clears `stale_warned_at`.
- [ ] **Step 1:** Tests:
```ts
applyOutcome('Negotiation', callBack, S) === 'Negotiation'          // never backward
applyOutcome('Email sent', proposalSent, S) === 'Proposal sent'
applyOutcome('Negotiation', declined, S) === 'Declined'
applyOutcome('Cold', spokeInterested, S) === 'Replied'
nextFollowUp(notPicked, '2026-12-02', s) === '2026-12-03'
nextFollowUp(proposalSent, '2026-12-02', s) === '2026-12-05'          // gap 3
nextFollowUp(callBack, '2026-12-02', s, '2026-12-09') === '2026-12-09'
nextFollowUp(verballyAgreed, '2026-12-02', s) === null
```
Proposal repeat: in Task 7, a contact whose latest outcome is `proposal_sent` with no later reply and `next_follow_up` passed is re-dated `+gap` when a follow-up "no reply" is logged.
- [ ] **Step 2:** Implement and pass the tests.
- [ ] **Step 3:** LogSheet UI, one screen as in spec §6.3:
  - company/person search at the top, pre-filled when opened from a contact
  - type chips, outcome radio list (from the `outcomes` table)
  - conditional fields: date, quoted cash/in-kind + tier, decline reason + try-again checkbox
  - notes, Save
  - After saving, it shows a toast "Logged · Rapido moved to Proposal sent · follow up 5 Dec".

  The member's own entries get Edit/Delete for 24 h.
- [ ] **Step 4:** Manually: log "Proposal sent" and check the company stage, quoted amount and next follow-up date. Commit.

### Task 7: Member home follow-ups + daily report

**Files:** `src/app/(app)/page.tsx` (extend), `src/lib/domain/followups.ts`, `src/app/(app)/report/page.tsx`, `report/actions.ts`

**Interfaces:**
- Produces: `bucketFollowUps(contacts, today): {overdue, today, upcoming}` (upcoming = next 7 days), `saveDailyReport(input)` (upsert on member+day), `callsLoggedOn(memberId, day): number`.
- [ ] **Step 1:** Tests: bucketing around `today`, and that a null `next_follow_up` is excluded.
- [ ] **Step 2:** Home: Overdue (red, oldest first), Today, Upcoming. Each row shows the contact, company, last note, how many days since the proposal, and Log / Call (`tel:`) / Copy email buttons.
- [ ] **Step 3:** Daily report form, fields as in spec §6.5, with "Calls made today: N (from your logs)" read-only. Past days are editable for 2 days.
- [ ] **Step 4:** Commit.

### Task 8: Spreadsheet upload engine

**Files:** `src/lib/import/parse.ts`, `mapping.ts`, `plan.ts`, `src/app/(app)/admin/import/page.tsx`, `actions.ts`; tests in `src/lib/import/__tests__/`

**Interfaces:**
- Produces:
  - `parseWorkbook(buf: ArrayBuffer, fileName): Promise<{sheet: string, headerRow: number, headers: string[], rows: Record<string, unknown>[]}[]>`. The header row is the first row with ≥3 text cells containing a known header word, because the legacy sheets have titles in rows 1–3.
  - `parseCell(v, as:'text'|'money'|'date'|'phone')`
  - `guessMapping(headers): Record<string, FieldKey|null>`
  - `planImport(rows, mapping, existing, opts:{claimTo: string|null}) → {new: Row[], duplicate: (Row & {match})[], conflict: (Row & {reason})[]}`
  - `commitImport(plan, fileName) → batchId`
  - `undoImport(batchId)` (only within 24 h, and only rows still untouched by interactions)
- [ ] **Step 1:** Tests:
  - `parseCell(46337,'date') === '2026-11-11'`, `parseCell('', 'money') === 0`, `parseCell('7.042719992E9','phone') === '7042719992'`
  - `guessMapping(['COMPANY NAME','Name','LinkedIn URL','Job Title','Email ID','Phone Number'])` maps all six
  - `planImport` with an existing contact claimed by someone else and `claimTo` = a different member gives `conflict` with reason "claimed by <name>"
  - an existing company row with empty category gets filled while a non-empty one is untouched
- [ ] **Step 2:** Implement.
- [ ] **Step 3:** UI, in four steps: choose file → choose sheet → mapping table (dropdown per column, preview of 5 rows) → claim option → preview with three tabs (New / Already in site / Conflicts) → Import. It also lists past batches with Undo.
- [ ] **Step 4:** Commit.

### Task 9: Switch-over import of the three workbooks

**Files:** `src/lib/import/legacy.ts`, `scripts/import-legacy.ts`, `src/app/(app)/admin/import/legacy/page.tsx`

**Interfaces:**
- Consumes: Task 8 engine
- Produces: `legacyPlans(files): {tracker, memberTabs, prospects}` with saved mappings:
  - Tracker: `Company Tracker` header row 4 → companies (B name, C category, D deal type, E tier, F stage, G member → lead + their claim, I–L contact, M–O dates, P–Q quoted, S–T agreed, U signed, AA–AC payment, AF notes). `Company Updates` → interactions (kind 'note', outcome null). `Daily Activity` → daily_reports (calls typed there go into `highlights` as "Calls (sheet): N", because calls are computed from logs going forward). `Setup` team → profile stubs list for the admin to create accounts for.
  - `CUBYC FEST.xlsx`: each member tab (ABHIRAM U, SHASHWAT, RAJANISH, KESHAV, YASASHWI, SAMARTH) header row 4 → contacts claimed by that member. Each non-empty cell in the date columns (row 4 holds Excel serial dates) becomes a note interaction on that date. `Companies to target` → unclaimed companies. Skip `Target Domains` and the empty `Sponsor Tracker`.
  - Prospects file: `All 50 prospects` → companies with `research` jsonb (quote to ask, category, why, activation, raise, raise date, lead investor, team size, partnership type, watch-outs) merged with `Verification` (founded, HQ, source). `All contacts` → unclaimed contacts with level + LinkedIn.
- [ ] **Step 1:** Test against the real files (copied to `data/legacy/`, which is git-ignored): the tracker yields 67 companies, member tabs yield ~450 contacts, and "Bombay Shaving Company" shows up as a conflict (claimed in both ABHIRAM U and SAMARTH tabs).
- [ ] **Step 2:** The admin page runs all three plans, shows the combined preview and conflict list (resolve each: pick holder A, B, or unclaimed), then imports.
- [ ] **Step 3:** Commit.

### Task 10: Faculty dashboard + attendance view

**Files:** `src/lib/domain/dashboard.ts`, `src/app/(app)/dashboard/page.tsx`, `src/app/(app)/attendance/page.tsx`; tests

**Interfaces:**
- Produces: `computeDashboard({companies, settings, stages, reports, interactions, attendance, today}): Dashboard` with fields `goal, totalQuoted, proposalsCount, closed, dealsSigned, pending, inPlayCount, moneyRaised, tdsTotal, paymentPending, cashClosed, inkindClosed, cashShare|null, generalPartnersClosed, progressToGoal, daysToFest, latestUpdateAt, byStage[{stage,count,quoted}], weeks[{n,starts,ends,target,closed,cashTarget,cashClosed,shortfall,cashShortfall,status:'Missed'|'In progress'|'Upcoming'|'Met',cumClosed,cumTarget}], daily[…Daily Summary columns], members[{id,name,held,callsWeek,proposals,closed,overdue,daysPresentWeek}]`.
- [ ] **Step 1:** Tests mirroring the workbook's own numbers on a fixture of the current tracker rows:
  - total quoted 26,00,000; pending 19,00,000; in play 2; byStage Proposal sent = 7 / 19,00,000; Declined = 6 / 7,00,000
  - week 1 (16–22 Nov) target 10,00,000, status Missed when today = 2026-12-02; week 3 In progress
  - days to fest on 2026-12-02 = 64
  - general partner closed amounts are excluded from `progressToGoal` and from weekly closed
  - closed is dated by `signed_on`
- [ ] **Step 2:** Implement and pass.
- [ ] **Step 3:** Page:
  - 12 tiles in 2 rows
  - pipeline-by-stage table with inline bars
  - weekly table (current week highlighted)
  - daily summary (collapsible)
  - members table
  - live activity feed (Realtime)

  "Latest update logged on" sits in the header. Attendance page: today's strip plus a 7-day grid per member.
- [ ] **Step 4:** Commit.

### Task 11: Admin settings and lists

**Files:** `src/app/(app)/admin/settings/page.tsx`, `admin/lists/page.tsx`, `admin/lists/actions.ts`

**Interfaces:**
- Produces: `updateSettings(patch)`, plus generic `upsertListItem(table, item)`, `reorderList(table, ids)` and `deactivateListItem(table, id)` for stages, deal_types, categories, tiers, decline_reasons, lead_sources, outcomes, do_not_pitch_keywords.
- [ ] **Step 1:** Settings form grouped as Targets & dates / Reminders / Digest / Brochure link. Lists get one tab each with inline edit, drag or up/down reorder, and deactivate (never hard-delete a value used by rows). The outcomes editor sets target stage, reminder rule and required fields.
- [ ] **Step 2:** Test: renaming a stage updates the companies that use it in the same transaction (RPC `rename_stage(old,new)`).
- [ ] **Step 3:** Commit.

### Task 12: Export and Google Sheets feed

**Files:** `src/lib/export.ts`, `src/app/api/export/[dataset]/route.ts`, `src/app/api/feed/[token]/route.ts`, `src/app/(app)/admin/feeds/page.tsx`

**Interfaces:**
- Produces: `datasetRows(dataset: 'companies'|'contacts'|'interactions'|'daily_reports'|'attendance'|'weekly'|'by_stage', filters): {columns: string[], rows: unknown[][]}`. Columns use the workbook's own header names (e.g. "Total Quoted (₹)"). `toXlsx`, `toCsv`.
- [ ] **Step 1:** Test: companies CSV has the header row in workbook order, and money is plain numbers (no ₹ or commas) so Sheets can sum it.
- [ ] **Step 2:** Every list page gets a "Download ▾ Excel / CSV" button that keeps the current filters. Feed route: a valid, unrevoked token returns `text/csv` with `Cache-Control: max-age=300`, otherwise 404. The feeds admin page generates and revokes tokens and shows a copyable `=IMPORTDATA("…")`.
- [ ] **Step 3:** Commit.

### Task 13: Safeguards, approvals, audit view

**Files:** `src/lib/domain/safeguards.ts`, `src/app/(app)/admin/approvals/page.tsx`, `src/components/AuditTrail.tsx`; tests

**Interfaces:**
- Produces: `checkClash(company, allCompanies, tiers, categories): {kind:'slot_full'|'category_taken', other: string}[]` (slot_full: count of companies at the same tier in stages ≥ Proposal sent and not dead ≥ slots; category_taken: category exclusive and another company in it is closed); `checkDoNotPitch(name, category, keywords, categories): string|null`; `needsApproval(company, tier, settings): boolean` (agreed total < brochure price, or cash share < min_cash_share, excluding General Partner).
- [ ] **Step 1:** Tests: a second Title proposal gives `slot_full`; a Mobile brand category marked exclusive with Samsung signed gives `category_taken` for Vivo; "Red Bull" in a caffeinated drinks category trips do-not-pitch; agreed 14L cash + 6L in-kind = 70% gives false; 13L + 7L gives true.
- [ ] **Step 2:** Warnings show inline in add-company, LogSheet (proposal/agreed) and the company header. Saving despite a clash asks for a reason, which is stored as a note interaction. When `needsApproval` is true, `approval` is set to 'needed'. The approvals page has Approve / Send back with a comment. The audit trail shows on the company page for admin and faculty.
- [ ] **Step 3:** Commit.

### Task 14: Deliverables, paperwork, fulfilment report

**Files:** `src/app/(app)/companies/[id]/Deliverables.tsx`, `Paperwork.tsx`, `src/app/(app)/companies/[id]/report/page.tsx`, Storage bucket `proof` (private; read by any active profile)

**Interfaces:**
- Produces: `seedDeliverables(companyId)` (from tier defaults, when the stage first becomes Agreement signed), `toggleDeliverable(id, done, photo?)`, `updatePaperwork(companyId, patch)`.
- [ ] **Step 1:** Paperwork panel with fields signed on, invoice on, cash received, TDS, paid on, and auto-computed "Payment pending". The note "Payments only by cheque or transfer to the university account. Never cash." is always visible.
- [ ] **Step 2:** Deliverables checklist with photo upload from the phone camera (`accept="image/*" capture`). The fulfilment report is a print-friendly page listing items with photos and dates (browser Print → PDF).
- [ ] **Step 3:** Test: moving a company to Agreement signed twice seeds deliverables only once. Commit.

### Task 15: Templates, faculty comments, lead suggestions

**Files:** `src/lib/domain/templates.ts`, `src/app/(app)/admin/templates/page.tsx`, `src/components/TemplatePicker.tsx`, `src/components/Comments.tsx`, `src/app/(app)/suggest/page.tsx`, `src/app/(app)/admin/suggestions/page.tsx`

**Interfaces:**
- Produces: `fillTemplate(body, vars: {contact_first_name, company, member_name, member_phone, tier, quote, brochure_link}): string` (unknown placeholders are left visible as `{x}`); `acceptSuggestion(id)`, which creates the company/contact with source "Faculty referral" via the duplicate check.
- [ ] **Step 1:** Test `fillTemplate('Hi {contact_first_name}, from {member_name}', …)` and leftover `{unknown}`.
- [ ] **Step 2:** TemplatePicker on the contact card gives Copy subject / Copy body. Admin template editor has a live preview with sample values. Seed two email templates (first pitch, proposal follow-up) and one call script. Comments go on the company page for all roles. The Suggest-a-lead form is visible to faculty and members, with an admin queue to Accept/Dismiss.
- [ ] **Step 3:** Commit.

### Task 16: Morning digest + stale claims (crons)

**Files:** `src/lib/mail.ts`, `src/app/api/cron/digest/route.ts`, `src/app/api/cron/stale/route.ts`, `src/lib/domain/stale.ts`, `vercel.json`

**Interfaces:**
- Produces: `staleActions(contacts, today, settings): {warn: id[], release: id[]}`; `sendMail(to, subject, html)`; both routes require the header `Authorization: Bearer ${CRON_SECRET}`.
- [ ] **Step 1:** Tests: last activity 7 days ago and not warned gives warn; warned 3+ days ago with no activity since gives release; activity after the warning gives neither.
- [ ] **Step 2:** `vercel.json` crons: digest `30 2 * * *` (08:00 IST), stale `0 3 * * *`. Vercel Hobby allows daily crons; the hour comes from `settings.digest_hour` only if it's changed via the schedule, so document that 08:00 is fixed on Hobby. The digest uses the `digest` template, with overdue + today per member and a team summary to admins. It is skipped when `digest_enabled` is false or the user has opted out. Release clears `claimed_by`, logs a note "Released after N days without activity", and emails the former holder.
- [ ] **Step 3 (needs user):** Team Gmail + app password in env. Trigger once with curl and confirm receipt. Commit.

### Task 17: Seasons rollover

**Files:** `src/app/(app)/admin/season/page.tsx`, `actions.ts`

**Interfaces:**
- Produces: `startNewSeason({name, settings})`. Creates the season, copies each company into the new season with stage 'Not contacted', empty amounts and lead, and `research` + notes kept. Moves contacts to the new company rows with `claimed_by` cleared. Old interactions stay readable under the old season. Sets `current_season_id`.
- [ ] **Step 1:** Guarded by typing the season name to confirm. The season switcher in the header (admin + faculty) shows past seasons read-only. The "Try again next year" list is pinned on the new season's companies page.
- [ ] **Step 2:** Test on a seeded DB copy: counts are preserved and claims are cleared. Commit.

### Task 18: Design polish, checks, deploy

- [ ] **Step 1:** Run the `impeccable` / `design-taste-frontend` review on the member home, LogSheet, companies, company page and dashboard at 375 px and 1440 px. Fix what it flags: type scale, spacing, focus states, stage colour system, empty states, and loading skeletons without layout shift.
- [ ] **Step 2:** `npm run build` with zero type errors, `npm test` all green, then `npx tsx scripts/verify-rls.mts` should pass.
- [ ] **Step 3 (needs user):** Push to GitHub (private repo), import into Vercel, set env vars, deploy. In Supabase Auth set Site URL = the Vercel URL.
- [ ] **Step 4:** Smoke test on the live URL:
  - admin creates a member and a faculty account
  - the member taps Start work, claims, logs a proposal, and sees the follow-up
  - faculty see it on the dashboard within seconds
  - export works
- [ ] **Step 5:** Run the switch-over import (Task 9) on the live DB and hand the logins to the team.
