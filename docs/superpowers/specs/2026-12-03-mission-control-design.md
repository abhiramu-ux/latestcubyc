# Mission Control — CUBYC Sponsorship Desk redesign

Date: 2026-12-03 · Status: draft for approval

## Intent

The team lead is not satisfied with the current "metro line" look. Under the metro idea it is still a
generic dashboard (sidebar, KPI tiles, small-heading cards) with nothing that says CUBYC. They want a
brand identity people can't spot as AI-made, built from the fest's own world, plus a striking preloader.

The fest already has a world: cubycfest.christuniversity.in opens on a galaxy intro with a mission
readout ("Locating the Milky Way", journey %), then a solar-system hero, champagne gold on deep black,
D-DIN type, chamfered spacecraft-console panels and a moon-phase countdown. The logo is a stark white
isometric cube carrying the letters C·U·B·Y·C on its faces, ringed by "CREATE, CELEBRATE AND CATALYSE ·
CHRIST UNIVERSITY YESHWANTHPUR CAMPUS".

**Thesis: the app is the fest's ground control, and the sponsorship drive is the mission.** The ₹1 crore
goal is the mission target; each company is a craft on a trajectory toward signed-and-paid.

## Goals

- Anyone who has seen the fest site recognises the app as CUBYC within a second.
- One brand system: the cube mark, gold-on-void palette, DIN-style type, chamfered console geometry,
  HUD signage. Used with discipline so it reads designed, not themed.
- A preloader worth showing off: the cube assembles itself.
- Work screens (Today, Log a call, Companies, Company page, Admin) stay instant and readable on a phone
  at night. Brand shows through geometry, type and colour there, not motion.
- Light and dark both first-class.

## Non-goals

- No change to features, data, routes, server actions or copy (except brand name strings in the
  nav/login, below).
- No 3D library (three.js, R3F, OGL). The team lead asked for 3D and WebGL "but minimal, it should be
  fast": WebGL is hand-written (one small module, raw WebGL, no dependency) and the 3D cube uses CSS 3D
  transforms. See "3D and WebGL budget".
- No new dependencies beyond fonts.

## Anti-goals (failure even if it "works")

- A generic dark SaaS with a gold accent. The geometry and signage must carry the identity.
- Glow, glass, blur and gradients sprayed everywhere ("AI space theme").
- The preloader on every navigation or blocking someone who is mid-call.
- Logging a call gets slower or harder to read.

## Approaches considered

- **A. Mission Control** (chosen by the team lead): ground-control world from the fest site, gold on
  void, cube mark, orbit pipeline, cube-assembly preloader.
- B. Cube system: monochrome isometric geometry only. Distinctive, but drifts from the fest site.
- C. Split: Mission Control on showcase screens, Cube system on work screens. Two looks to maintain.

## The system

### Mark
- `CubeMark` SVG component, redrawn from the logo: isometric hexagon, three faces, letter tiles
  C (top), U (right face), B, Y, C (left/top tiles as in the logo). Two sizes:
  - full (≥ 48px): letters visible;
  - small (< 48px, nav/tab bar/favicon): the hexagon with faces and a single C.
- The ring text "CREATE, CELEBRATE AND CATALYSE · CHRIST UNIVERSITY YESHWANTHPUR CAMPUS" as SVG
  textPath, used on preloader and login only.
- The original PNG is copied to `public/brand/cubyc-logo.png` for reference; the UI uses the SVG.
- The hexagon silhouette is the app's one recurring shape motif: the mobile Log button, the active nav
  marker, empty states, the favicon.

### Colour
Dark ("Void", default when the system is dark):
| token | value | job |
|---|---|---|
| void (paper) | #070914 | ground |
| hull (surface) | #0C1020 | panels |
| deck (sunken) | #090C18 | wells, inputs |
| raised | #141A30 | hover, selected |
| hairline (line) | rgba(233,194,122,0.14) | panel edges, rules |
| line-strong | rgba(233,194,122,0.28) | inputs, dividers that matter |
| ink | #F4F1EA | text |
| ink-2 | #BDB7A8 | secondary |
| ink-3 | #8C8778 | tertiary (≥ 4.5:1 on hull) |
| gold (signal) | #E9C27A | the one main action, what is yours, money |
| champagne | #F3D9A4 | gold hover / highlight text |

Light ("Chart paper"): ground #F4F1EA, surface #FFFDF8, ink #17130B, gold fill #D7A850 with
gold-text #8A5E10 for text; hairlines in warm brown at low alpha. Same rules.

Stage hues (one job each, tuned to the space palette, both themes):
- outreach — moon silver #9AA3B8
- replied / meeting — ion blue #7FA8FF
- proposal / negotiation — nebula violet #B48CFF
- agreed / signed / paid — aurora #5FD3A3
- declined — flare #FF6B4A; cold — dim silver, dashed
Status good/warn/bad map onto aurora / gold / flare.

Rules: gold is never decoration; one gold action per view. No gradients on surfaces. Glow is allowed
in exactly two places: the preloader and the dashboard "core" (₹1 Cr target).

### Type
- Fest site uses D-DIN. App uses **Barlow** (DIN-lineage, Google Fonts via `next/font`) — Barlow for
  body, Barlow Semi Condensed for headings and HUD signage. (Builder's call: self-hosting D-DIN needs a
  font file download; Barlow avoids that and reads the same at UI sizes.)
- Page titles: Barlow Semi Condensed 700, wide tracking (0.04em), uppercase only for short titles.
- HUD signage (`.sign`): 11–12px, uppercase, 0.18em tracking, ink-2 — e.g. `T−62 DAYS`, `MISSION`,
  `TRAJECTORY`. Names a thing; never a kicker above a title.
- Tabular figures for every number; Indian grouping unchanged.

### Geometry
- **Chamfer**: panels, primary buttons, the countdown and HUD readouts get cut corners (top-left and
  bottom-right, 10px on panels, 6px on buttons) via `clip-path`, matching the fest site's console
  panels. Border drawn with an inner pseudo-element so the hairline follows the cut.
- **Corner ticks**: showcase panels (dashboard hero, login readout) get small gold L-ticks at corners.
- Inputs and chips stay squarer (4px radius) for scanability; no chamfer on small controls.
- Hairlines over shadows. One soft shadow in light mode only.

### Ground
- Dark: a static starfield (deterministic SVG pattern, tiny dots at 2–3 opacities, no animation) on the
  void ground behind panels. Faint orbit arcs behind login and the dashboard hero only.
- Light: a faint dotted chart grid instead of stars.

## Screens

### Preloader (new)
- Shown once per browser session on the first app/login load, and after a successful sign-in.
  Never on in-app navigation. Decided before first paint by an inline script (sessionStorage flag), so
  there is no flash.
- Sequence (~2.0s, skippable by tap/click/any key, "SKIP" button bottom-right like the fest site):
  1. 0–300ms: void fades in; the WebGL galaxy is spinning; a gold reticle draws.
  2. 300–1100ms: the galaxy collapses toward the centre as the CSS 3D cube appears; the five letter
     tiles fly in along Z and lock onto its faces with a small overshoot (C top, U right, B·Y·C left),
     each with a short gold "lock" flash.
  3. 900–1500ms: the ring text writes on around the cube (textPath dash reveal) and starts a slow spin.
  4. Bottom-left HUD readout counts: `MISSION · CUBYC FEST 2027`, `T−62 DAYS`, a journey bar 0→100%.
  5. 1700–2000ms: cube scales down and flies to the nav mark position (desktop) / fades (phone), the
     overlay irises open.
- Reduced motion: static cube + ring for 400ms, then fade.
- Holds no longer than the app needs: the overlay is purely visual; the page renders underneath.

### Nav (desktop console rail, phone bars)
- Rail on void/hull with gold hairline right edge; CubeMark + "CUBYC" in wide-tracked Semi Condensed,
  "Sponsorship desk" under it.
- Search as a HUD input. "Log a call" as the gold chamfered primary.
- Items: icon + label; active item gets a small gold hexagon marker and raised background.
- Foot: the countdown as a moon-phase readout (`T−62 DAYS · FEST 4–5 FEB`), theme switch, user.
- Phone: top bar with small CubeMark, search, T−days chip; bottom tab bar with the **Log button as a
  gold hexagon** raised above the bar centre.

### Login
- Left (desktop): void with orbit arcs, large CubeMark with ring text slowly rotating, HUD readout
  (`T−62 DAYS`, `04–05 FEBRUARY 2027`) in a chamfered corner-ticked panel.
- Right: "SPONSORSHIP DESK" title, form, unchanged copy. Phone: mark on top, form below.

### Today, Log a call, Companies, Company page, Report, Templates, Attendance, Admin, Me
- Pick up the system via tokens and shared components (`Card`, `SectionHead`, `PageHead`, `Button`,
  `Badge`, `Field`, inputs, `Empty`, `Notice`).
- `StageBadge`: small hexagon pip in the stage hue + signage.
- `RouteStrip` → **Trajectory**: a thin track with waypoint ticks; passed segments solid in their hue,
  remaining dashed; the current stage marked by a small gold craft chevron. Declined/Cold branch off.
- `LineMap` → **Telemetry row**: each stage a column with hue pip, big tabular count, signage; a
  dashed track ties them. Phone keeps the vertical version.
- Stat tiles on Today become a single HUD strip (label over value, hairline dividers), not cards.

### Dashboard (faculty, the showcase)
- Hero: **the orbit**. ₹1 Cr target as the glowing core; concentric orbits for stage groups (outreach
  outermost → aurora innermost); each company a dot on its orbit (deterministic angle from id), hover
  shows name + amount. Beside it, closed amount in large figures and the % of goal as an arc.
- Rest of the existing GlassyDashboard content (weeks, team, deals lanes, feed) re-skinned to the
  system; the "glass" treatment removed. Component renamed to `MissionDashboard`.
- Scroll reveals stay on the dashboard only.

## 3D and WebGL budget

Requested by the team lead: "use 3D and webgl, but minimal, it should be fast".

- **One WebGL module** (`src/components/space/Galaxy.tsx` + a ~150-line raw WebGL2 renderer, WebGL1
  fallback): a spiral galaxy of point sprites (gold core, ion-blue arms, like the fest site's intro).
  - ≤ 6,000 particles on desktop, ≤ 2,500 on phones; positions computed once on the GPU from a seed
    (vertex shader animates rotation by `uTime`), so the CPU does nothing per frame but one uniform.
  - Device pixel ratio capped at 1.5; canvas pauses when hidden (`visibilitychange`) or off-screen
    (`IntersectionObserver`); lazy-loaded with `next/dynamic` so no work screen ships it.
  - No WebGL, low-power hint, `prefers-reduced-motion`, or `navigator.connection.saveData` → static
    SVG starfield instead. Never blocks rendering.
  - Used in three places only: preloader (galaxy swirls, then collapses into the cube), login left
    panel (slow drift, 1 turn / 4 min), dashboard hero behind the orbit (dimmed, slow).
- **3D cube** in CSS 3D (`transform-style: preserve-3d`): three real faces of the isometric cube with
  the letter tiles, so letters stay crisp and it costs nothing on the GPU. In the preloader the tiles
  fly in along Z and lock on; on login the cube idles with a slight tilt that follows the pointer
  (desktop only, ±8°).
- Work screens (Today, Log, Companies, Company, Admin, Report, Templates, Attendance, Me) get no WebGL
  and no 3D: static starfield only.
- Budget check: Lighthouse performance on /login and /dashboard on a mid phone profile stays ≥ 85;
  the WebGL chunk ≤ 12 KB gzipped.

## Motion
- Work screens: 120–180ms colour/press feedback only.
- Signature motion: preloader, login ring spin (very slow, 90s/turn), dashboard orbit draw-in and
  trajectory draw on company page.
- `prefers-reduced-motion`: everything at rest.

## Constraints

Next.js 16 (read `node_modules/next/dist/docs/` before touching layout/fonts), Tailwind v4 tokens in
`globals.css`, Supabase, Vercel. Mobile-first. 16px inputs on touch. WCAG AA contrast in both themes.

## Delivery

- Update `DESIGN.md` and `.impeccable` surface brief to the Mission Control world; retire the metro
  rules.
- Verify with screenshots of Today, Log, Company page, Dashboard, Login, preloader frames — desktop and
  phone, light and dark.

## Left to the builder

Exact chamfer implementation, starfield generation, orbit layout maths, preloader timing curves within
the stated budget, icon choices (lucide stays).
