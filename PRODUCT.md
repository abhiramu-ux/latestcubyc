# PRODUCT.md — CUBYC Sponsorship Desk

## What it is
The shared working tool for the CUBYC Fest 2027 sponsorship team at CHRIST (Deemed to be University), Bangalore Yeshwanthpur Campus. Fest: 4–5 February 2027. It replaces three Excel workbooks.

## Who uses it, and where
- **Sponsorship team (~10 students, Gen Z):** log calls on their phones between calls, in corridors, hostels and classrooms, often at night. Claim contacts, follow up, see what teammates did. Daily, many short sessions.
- **Faculty coordinators:** open the dashboard on a laptop to see progress without asking. Read-only, plus comments and lead suggestions.
- **Admins (team lead):** manage team logins, targets, lists and templates.

## Unique mechanism
Per-person claims on sponsor contacts with a live shared timeline, so nobody calls a person a teammate already has, and every call moves the deal and sets the next follow-up automatically.

## Goals
Logging a call is faster than the spreadsheet. No collisions. Follow-ups never slip. Faculty always see the true number against the ₹1 crore goal.

## Brand commitments (from the user)
- "Gen Z vibe while maintaining professionalism." The team is Gen Z; faculty must still take it seriously.
- Not plain: the user rejected a flat black dark mode with "no background, nothing".
- Reference for craft and energy: 21st.dev (modern component-library aesthetic).
- No "AI slop": nothing generic or templated.

## Constraints
Next.js 16 + Tailwind v4 + Supabase, hosted on Vercel. Mobile-first for logging, desktop for dashboard. Indian number formatting (₹12,00,000, lakh/crore). Real data only; no invented claims.

## Surfaces and modes
All app surfaces are **Operate** (team home, log a call, companies, admin) except the faculty **dashboard**, which is Operate leaning Read.
