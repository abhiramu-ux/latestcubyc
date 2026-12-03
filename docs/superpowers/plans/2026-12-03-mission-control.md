# Mission Control Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the metro-line look with the Mission Control brand world (cube mark, gold on void, chamfered console geometry, minimal WebGL galaxy, CSS 3D cube preloader) across every screen, with no change to features or copy.

**Architecture:** Retheme through the existing token layer (`src/app/globals.css`) and shared primitives (`src/components/ui/index.tsx`), keeping token *names* (`signal`, `amber`, `cobalt`, `good`, `rail` …) so the ~40 page files need few edits; values and meanings change (signal = gold). New brand pieces live in `src/components/brand/` (mark, cube, preloader) and `src/components/space/` (WebGL galaxy, starfield). Pure, testable logic (orbit layout, quality tier, preloader decision, galaxy seeding) lives in `src/lib/space/`.

**Tech Stack:** Next.js 16 (App Router), React 19, Tailwind v4, raw WebGL2/WebGL1, CSS 3D transforms, Vitest, lucide-react.

**Spec:** `docs/superpowers/specs/2026-12-03-mission-control-design.md`

## Global Constraints

- Before editing layout, fonts, `next/dynamic` or metadata icons, read the matching guide in `node_modules/next/dist/docs/` (e.g. `app/api-reference/components/font.md`, `app/api-reference/file-conventions/metadata/app-icons.md`).
- No new npm dependencies. No three.js / R3F / OGL. Fonts via `next/font/google`: Barlow (400, 500, 600, 700) and Barlow Semi Condensed (500, 600, 700).
- No change to features, routes, server actions, data or copy, except brand strings in nav/login.
- Dark palette: void `#070914`, hull `#0C1020`, deck `#090C18`, raised `#141A30`, line `rgba(233,194,122,0.14)`, line-strong `rgba(233,194,122,0.28)`, ink `#F4F1EA`, ink-2 `#BDB7A8`, ink-3 `#8C8778`, gold `#E9C27A`, champagne `#F3D9A4`.
- Light palette: ground `#F4F1EA`, surface `#FFFDF8`, ink `#17130B`, gold fill `#D7A850`, gold-text `#8A5E10`.
- Stage hues: outreach `#9AA3B8`, replied/meeting `#7FA8FF`, proposal/negotiation `#B48CFF`, agreed/signed/paid `#5FD3A3`, declined `#FF6B4A`, cold = dim silver dashed. good/warn/bad = aurora/gold/flare. Light theme uses darker text variants that pass AA on `#FFFDF8`.
- Gold is never decoration; one gold action per view. No surface gradients. Glow only in the preloader and the dashboard core.
- WebGL only on preloader, login, dashboard hero; lazy via `next/dynamic` with `ssr: false`. ≤ 6,000 particles desktop, ≤ 2,500 phone; DPR cap 1.5; pause on hidden/off-screen; static fallback when no WebGL / reduced motion / saveData. WebGL chunk ≤ 12 KB gzipped.
- Work screens: 120–180 ms colour/press feedback only. `prefers-reduced-motion` → everything at rest.
- Inputs stay 16px on touch; WCAG AA contrast in both themes.

## Review Focus

- Preloader on a slow phone: the page underneath must already be interactive; tap/any key skips instantly; it never appears on in-app navigation or twice in a session. (Task 2 test `shouldBoot`, Task 7 manual check.)
- WebGL context unavailable or lost (old Android, GPU blocklist, `webglcontextlost`): page shows the static starfield, no console error loop. (Task 2 test `pickTier` → `"static"`; Task 6 handles `webglcontextlost`.)
- Company with an unknown/renamed stage name: trajectory, badge and orbit fall back to outreach styling instead of crashing. (Task 2 test `orbitFor("Something new")`; Task 4 uses the same lookup.)
- Dashboard with 0 companies and with 1,500 companies: orbit renders an empty core / stays under 1,500 DOM nodes by drawing dots in one SVG path per ring. (Task 2 test `layoutOrbit` sizes; Task 9.)
- Light theme: gold text on chart paper must use gold-text `#8A5E10`, never `#E9C27A`. (Task 1 contrast check script.)

---

### Task 1: Brand tokens, fonts and ground

**Files:**
- Modify: `src/app/globals.css` (all token blocks, `.panel`, `.station`, route/reveal keyframes kept)
- Modify: `src/app/layout.tsx` (fonts, `themeColor`)
- Create: `scripts/contrast.test.ts`

**Interfaces:**
- Produces CSS utilities used by later tasks: `.chamfer` (10px cut top-left + bottom-right via `clip-path`, hairline via `::before` inset with same clip), `.chamfer-sm` (6px), `.ticks` (gold L corner ticks via background gradients on `::after`), `.ground` (body background: dark = static starfield as two layered `radial-gradient` dot patterns at 2 sizes, light = dotted chart grid), `.hud` (alias of `.sign`: 11–12px uppercase, 0.18em tracking), `.hex` (`clip-path: polygon(25% 3%,75% 3%,100% 50%,75% 97%,25% 97%,0 50%)`, the cube silhouette rotated flat-side up for buttons/markers).
- Keeps every existing Tailwind colour name (`signal`, `amber`, `cobalt`, `good`, `warn`, `bad`, `rail*`, `paper`, `surface`, `sunken`, `raised`, `line*`, `ink*`). Adds `--champagne`, `--stage-out`, `--stage-reply`, `--stage-deal`, `--stage-won`, `--stage-lost` with `--color-*` mappings. `rail*` tokens now equal hull/ink values in each theme (rail is no longer a separate navy).
- `--font-display` = Barlow Semi Condensed, `--font-body` = Barlow.

- [ ] **Step 1: Write `scripts/contrast.test.ts`** — parse `src/app/globals.css`, extract the dark and light values for `--ink-3`, `--signal-text`, `--good-text`, `--warn-text`, `--bad-text`, `--cobalt-text`, `--amber-text`, and assert WCAG contrast ≥ 4.5 against that theme's `--surface`; assert light `--signal-text` is `#8a5e10` (case-insensitive).
- [ ] **Step 2: Run `npx vitest run scripts/contrast.test.ts`** — Expected: FAIL (old values / missing light gold-text).
- [ ] **Step 3: Rewrite token blocks in `globals.css`** with the Global Constraints palettes; map amber→stage-reply blue? No: keep names but set `--amber` = `#7FA8FF` (reply/meeting line), `--cobalt` = `#B48CFF` (proposal/negotiation), `--good` = `#5FD3A3`, `--bad` = `#FF6B4A`, `--grey-line` = `#9AA3B8`, `--signal` = gold, `--warn` = gold; pick `*-text` light variants that pass the test. Add the utilities listed in Interfaces; `body` gets `.ground` styling; `::selection` gold on void; focus ring champagne (dark) / gold-text (light).
- [ ] **Step 4: Switch fonts in `layout.tsx`** to `Barlow` / `Barlow_Semi_Condensed` with the same CSS variable names; `themeColor` light `#F4F1EA`, dark `#070914`.
- [ ] **Step 5: Run `npx vitest run` and `npx next build`** — Expected: all tests PASS, build succeeds.
- [ ] **Step 6: Commit** `feat(brand): mission control tokens, Barlow, starfield ground`

### Task 2: Space logic (pure, tested)

**Files:**
- Create: `src/lib/space/orbit.ts`, `src/lib/space/tier.ts`, `src/lib/space/boot.ts`, `src/lib/space/galaxy.ts`
- Test: `src/lib/space/__tests__/space.test.ts`

**Interfaces:**
- `type StageGroup = "out" | "reply" | "deal" | "won" | "lost" | "cold"`
- `orbitFor(stage: string): StageGroup` — "Not contacted", "Email sent", "Follow-up 1/2/3" → out; "Replied", "Call or meeting scheduled" → reply; "Proposal sent", "Negotiation" → deal; "Verbally agreed", "Agreement signed", "Payment received" → won; "Declined" → lost; "Cold" → cold; anything else → out.
- `STAGE_HUE: Record<StageGroup, string>` — CSS var refs `var(--stage-out)` etc.
- `angleFor(id: string): number` — deterministic radians in [0, 2π) from an FNV-1a hash of the id.
- `layoutOrbit(companies: { id: string; stage: string; amount: number }[], size: number): { rings: { group: StageGroup; r: number }[]; dots: { id: string; x: number; y: number; r: number; group: StageGroup }[] }` — rings outermost→innermost: out, reply, deal, won (lost/cold excluded from rings and dots); radii evenly spaced from `0.46*size` to `0.16*size`; dot radius 2.5 + min(4, amount / 5_00_000) ; centre at size/2.
- `type Tier = "high" | "low" | "static"`; `pickTier(env: { webgl: boolean; reducedMotion: boolean; saveData: boolean; width: number; cores?: number }): Tier` — static if !webgl || reducedMotion || saveData; low if width < 768 || (cores ?? 8) <= 4; else high. `PARTICLES: Record<Tier, number>` = { high: 6000, low: 2500, static: 0 }.
- `BOOT_KEY = "cubyc-boot"`; `shouldBoot(storage: Pick<Storage, "getItem"> | null): boolean` — true when storage is null-safe readable and key absent; false when key present; false when `getItem` throws.
- `makeGalaxy(n: number, seed: number): Float32Array` — 4 floats per particle: radius (0–1, biased toward centre), base angle (2 arms + spread), height jitter, colour mix (0 = gold core … 1 = ion blue); deterministic mulberry32 PRNG.

- [ ] **Step 1: Write tests** in `space.test.ts`:
  - `orbitFor("Negotiation") === "deal"`, `orbitFor("Payment received") === "won"`, `orbitFor("Cold") === "cold"`, `orbitFor("Something new") === "out"`.
  - `angleFor("abc") === angleFor("abc")`, `angleFor("abc") !== angleFor("abd")`, value in `[0, 2π)`.
  - `layoutOrbit([], 400).dots.length === 0` and `.rings.length === 4`; for 1,500 generated companies, `dots.length` equals the count of non-lost/non-cold; every dot within `size/2` of centre; a "won" dot is closer to centre than an "out" dot.
  - `pickTier({webgl:false,...}) === "static"`, reducedMotion → static, saveData → static, width 390 → "low", width 1440 cores 8 → "high".
  - `shouldBoot({getItem:()=>null}) === true`, `shouldBoot({getItem:()=>"1"}) === false`, throwing getItem → false, `shouldBoot(null) === false`.
  - `makeGalaxy(100, 7)` has length 400, equals a second call with the same seed, every radius in [0,1], every colour mix in [0,1].
- [ ] **Step 2: Run `npx vitest run src/lib/space`** — Expected: FAIL (modules missing).
- [ ] **Step 3: Implement the four modules** with the signatures above.
- [ ] **Step 4: Run `npx vitest run src/lib/space`** — Expected: PASS.
- [ ] **Step 5: Commit** `feat(space): orbit layout, quality tier, boot flag, galaxy seeding`

### Task 3: Cube mark, CSS 3D cube, icons

**Files:**
- Create: `src/components/brand/CubeMark.tsx`, `src/components/brand/Cube3D.tsx`, `src/components/brand/RingText.tsx`, `src/app/icon.svg`
- Create: `public/brand/cubyc-logo.png` (copy of `D:\Download\CUBYC_LOGO.png`)
- Modify: `src/app/(app)/Nav.tsx`, `src/app/login/page.tsx` (replace `Roundel` imports; delete `Roundel`)

**Interfaces:**
- `CubeMark({ size?: number; detail?: "full" | "small"; className?: string })` — inline SVG, `currentColor` faces, cut-outs in the ground colour via mask (not fill) so it works on any background. "full": isometric cube, left face with C, right face with U, top split into tiles B · Y and a raised C tile above, as in the logo. "small": hexagon + three faces + single C on the left face. Default detail: `size >= 48 ? "full" : "small"`. `aria-hidden`.
- `RingText({ size: number; spin?: boolean; className?: string })` — SVG circle `textPath` with the exact string `CREATE, CELEBRATE AND CATALYSE | CHRIST UNIVERSITY YESHWANTHPUR CAMPUS |`, letter-spacing 0.22em, Barlow Semi Condensed 600; `spin` adds class `ring-spin` (90s/turn, paused under reduced motion).
- `Cube3D({ size: number; assemble?: boolean; tilt?: boolean; className?: string })` — three DOM faces (`top`, `left`, `right`) in a `preserve-3d` container rotated `rotateX(-35.264deg) rotateY(45deg)`; each face holds its letter tiles as children with `data-tile="C1|U|B|Y|C2"`. `assemble` → tiles start `translateZ(240px)` + offset + opacity 0 and animate to rest with CSS keyframes staggered 0/120/220/320/420 ms, 520 ms each, `cubic-bezier(0.34,1.56,0.64,1)`, then a 140 ms gold flash on each tile. `tilt` → pointer-follow ±8° on fine pointers only (rAF-throttled). Exposes `onAssembled?: () => void` fired on the last tile's `animationend`.
- `src/app/icon.svg`: small CubeMark in `#E9C27A` on transparent.

- [ ] **Step 1: Copy the logo**: `cp "/d/Download/CUBYC_LOGO.png" public/brand/cubyc-logo.png`.
- [ ] **Step 2: Build the three components and the icon.**
- [ ] **Step 3: Replace `Roundel` usages** with `<CubeMark size={28} />` and remove `Roundel`.
- [ ] **Step 4: Verify** — `npx next build` succeeds; `npm run dev`, screenshot `/login` at 1440×900 and 390×844: mark is crisp and recognisably the logo at 28px and 160px; favicon shows the cube.
- [ ] **Step 5: Commit** `feat(brand): cube mark, CSS 3D cube, ring text, icon`

### Task 4: Shared primitives

**Files:**
- Modify: `src/components/ui/index.tsx`
- Modify: `src/app/globals.css` (route/trajectory keyframes)

**Interfaces:**
- Consumes `orbitFor`, `STAGE_HUE` from Task 2; `.chamfer`, `.chamfer-sm`, `.hex`, `.hud` from Task 1.
- Keeps every export name and prop signature (`Button`, `ButtonLink`, `Field`, `inputCls`, `textareaCls`, `Input`, `Textarea`, `Select`, `Badge`, `stageInk`, `Station`, `StageBadge`, `RouteStrip`, `LineMap`, `Money`, `Card`, `SectionHead`, `PageHead`, `Empty`, `Notice`, `cx`). `STAGE_STOP` is replaced by `orbitFor`.
- Visual contract:
  - `Button` primary: gold fill, void text, `.chamfer-sm`, Semi Condensed 600 uppercase 0.08em; secondary: hull with line-strong hairline, 4px radius; ghost/danger keep roles.
  - Inputs: deck background, 4px radius, line-strong border, focus border gold + 3px `--signal-soft` ring.
  - `Station`: 9px hexagon pip (`.hex`) in the stage hue; branched (lost/cold) as outline only.
  - `StageBadge`: pip + `.hud` label.
  - `RouteStrip` (trajectory): 2px track; passed segments solid in hue, remaining dashed `line-strong`; waypoint ticks; current stage marked with a gold chevron (lucide `Navigation2` rotated 90°) and its label; branch shows "Off the line · {stage}" in flare (copy unchanged). Draw-in animation kept (900 ms) on first view.
  - `LineMap` (telemetry): desktop columns with hue pip, Semi Condensed 700 tabular count, `.hud` label, dashed track; phone keeps vertical list.
  - `Card`: `.panel.chamfer`; `SectionHead`: `.hud` title in ink-2, hairline bottom; `PageHead`: Semi Condensed 700, 0.02em tracking; `Empty`: small outlined hexagon above the text.

- [ ] **Step 1: Restyle each primitive** to the contract.
- [ ] **Step 2: Verify** — `npx vitest run` PASS, `npx next build` succeeds; screenshots of `/`, `/companies`, one company page, `/log` in dark and light at 1440 and 390: no leftover navy rail colours, no clipped text in chamfered panels, focus rings visible.
- [ ] **Step 3: Commit** `feat(ui): mission control primitives, trajectory and telemetry`

### Task 5: Console nav

**Files:**
- Modify: `src/app/(app)/Nav.tsx`, `src/app/(app)/SearchBox.tsx`, `src/components/ThemeToggle.tsx`, `src/app/(app)/layout.tsx`

**Interfaces:**
- Consumes `CubeMark` (Task 3), utilities (Task 1). `Nav` props unchanged.
- Desktop rail (244px): hull background, gold hairline right edge, `CubeMark size={30}` + "CUBYC" (Semi Condensed 700, 0.16em) + "Sponsorship desk"; HUD search; gold chamfered "Log a call"; items with a 7px gold `.hex` marker + raised background when active; footer countdown readout: `.hud` "T−{days} DAYS" over "FEST 04–05 FEB" with a moon-phase glyph (SVG circle with an offset shadow circle; phase = days mod 30 / 30); theme switch; user + sign out.
- Phone top bar: `CubeMark size={26}`, search, `T−{days}` chip in `.hud`.
- Phone tab bar: centre Log button is a 56px gold `.hex` lifted 14px above the bar with the phone icon; active tab marker is a 3px gold bar.
- `ThemeToggle` and `SearchBox` `tone="rail"` styles become hull/line tokens.

- [ ] **Step 1: Implement** as above.
- [ ] **Step 2: Verify** — screenshots desktop 1440 (dark, light) and phone 390 (dark, light) of `/`; the hex Log button is ≥ 44px tappable and does not cover tab labels; `pb-20` bottom padding still clears it.
- [ ] **Step 3: Commit** `feat(nav): console rail, hex log button, T-minus readout`

### Task 6: WebGL galaxy

**Files:**
- Create: `src/components/space/galaxy-gl.ts`, `src/components/space/Galaxy.tsx`, `src/components/space/Starfield.tsx`

**Interfaces:**
- Consumes `pickTier`, `PARTICLES`, `makeGalaxy` (Task 2).
- `startGalaxy(canvas: HTMLCanvasElement, opts: { count: number; seed?: number; speed: number; dim?: number; collapse?: () => number }): { stop(): void; resize(): void }` in `galaxy-gl.ts` — raw WebGL2 (fallback WebGL1), one static vertex buffer from `makeGalaxy`, point sprites with soft round falloff in the fragment shader, additive blending; per frame only `uTime`, `uCollapse` (0→1 pulls particles to centre), `uDim` uniforms. Colours: core `#F3D9A4`/`#E9C27A`, arms `#7FA8FF`. DPR `min(devicePixelRatio, 1.5)`. Listens to `webglcontextlost` (stop, call `onFail`) .
- `Galaxy({ speed?: number; dim?: number; collapseRef?: React.RefObject<number>; className?: string })` client component: computes tier on mount (`pickTier` with `!!canvas.getContext("webgl2") || !!getContext("webgl")`, `matchMedia("(prefers-reduced-motion: reduce)")`, `navigator.connection?.saveData`, `innerWidth`, `navigator.hardwareConcurrency`); `static` → renders `<Starfield />`; otherwise canvas + `startGalaxy`; pauses on `visibilitychange` and `IntersectionObserver` < 0.01.
- `Starfield({ className?: string })`: deterministic SVG of ~180 stars (mulberry32 seed 2027) with a dim gold core blur, no animation.
- Every consumer imports Galaxy via `next/dynamic(() => import("@/components/space/Galaxy").then(m => m.Galaxy), { ssr: false, loading: () => <Starfield /> })`.

- [ ] **Step 1: Implement `galaxy-gl.ts`, `Galaxy.tsx`, `Starfield.tsx`.**
- [ ] **Step 2: Verify** on a scratch route-free check: mount on `/login` (Task 8 consumes it; temporarily render it there), Chrome DevTools Performance 5 s: no long tasks > 50 ms after first frame, main-thread scripting per frame < 1 ms; emulate reduced motion → static starfield; `npx next build` output shows the galaxy chunk ≤ 12 KB gzipped (check `.next/static/chunks` with `gzip -c | wc -c`).
- [ ] **Step 3: Commit** `feat(space): minimal WebGL galaxy with static fallback`

### Task 7: Preloader

**Files:**
- Create: `src/components/brand/Preloader.tsx`
- Modify: `src/app/layout.tsx` (inline boot script + `<Preloader />`), `src/app/login/LoginForm.tsx` (clear boot flag on submit), `src/app/globals.css` (preloader keyframes)

**Interfaces:**
- Consumes `BOOT_KEY`, `shouldBoot` (Task 2), `Cube3D`, `RingText`, `CubeMark` (Task 3), dynamic `Galaxy` (Task 6).
- Inline head script (before paint): if `sessionStorage.getItem("cubyc-boot")` is null → `document.documentElement.setAttribute("data-boot","")`. CSS: `.preloader` is `display:none` unless `html[data-boot]`.
- `Preloader()` client component, fixed full-screen void overlay, `z-[100]`, `aria-hidden` with a visually hidden "Loading CUBYC" status. Timeline (total ≈ 2.0 s): 0–300 ms galaxy + gold reticle draw; 300–1100 ms `collapseRef` 0→1 and `<Cube3D assemble />`; 900–1500 ms `<RingText spin />` writes on (stroke-dash on a duplicate text layer); bottom-left HUD readout panel `.chamfer.ticks`: "MISSION · CUBYC FEST 2027", "T−{days} DAYS" (days from `daysBetween(todayIST(), "2027-02-04")`), journey bar 0→100 %; 1700–2000 ms desktop: cube scales/translates to the nav mark's `getBoundingClientRect()` (`[data-nav-mark]` attribute added in Nav); phone: fade; overlay clip-path iris opens. Then `sessionStorage.setItem("cubyc-boot","1")`, remove `data-boot`, unmount.
- "SKIP" button bottom-right (chamfered outline) and any `pointerdown`/`keydown` → finish immediately (200 ms fade).
- Reduced motion: static cube + ring for 400 ms, then fade.
- `LoginForm`: `onSubmit={() => { try { sessionStorage.removeItem("cubyc-boot") } catch {} }}` so the preloader plays after sign-in.

- [ ] **Step 1: Implement.**
- [ ] **Step 2: Verify** — fresh tab on `/login`: plays once; reload in same tab: does not play; navigate `/` → `/companies`: does not play; sign in: plays on `/`; press Space mid-play: closes within 200 ms; reduced-motion emulation: static version; capture 4 frames (0.3 s, 0.9 s, 1.4 s, 1.9 s) at 1440 and 390 and inspect.
- [ ] **Step 3: Commit** `feat(brand): cube-assembly preloader`

### Task 8: Login

**Files:**
- Modify: `src/app/login/page.tsx`; Delete: `src/app/login/LineDiagram.tsx`

**Interfaces:**
- Consumes `Galaxy` (dynamic, `speed` = 1 turn / 240 s), `Cube3D tilt`, `RingText spin`, `CubeMark`.
- Desktop left (1.15fr): void, galaxy behind, centred `Cube3D size={200} tilt` inside `RingText size={420} spin`; bottom readout panel `.chamfer.ticks`: `.hud` "T−{days} DAYS" large Semi Condensed figure + "04–05 FEBRUARY 2027"; footer line unchanged copy. Right: title "Sponsorship desk" in Semi Condensed 700 uppercase 0.04em, existing copy, form, help line. Phone: `CubeMark size={56}` + title, form, T−days readout below. Remove metro grid and station decorations.

- [ ] **Step 1: Implement.**
- [ ] **Step 2: Verify** — screenshots 1440 and 390, dark and light; Lighthouse (mobile) on `/login` performance ≥ 85 (`npx lighthouse http://localhost:3000/login --preset=perf --form-factor=mobile --quiet --chrome-flags="--headless" --only-categories=performance` against `npm run build && npm start`).
- [ ] **Step 3: Commit** `feat(login): galaxy, 3D cube and ring`

### Task 9: Mission dashboard and orbit

**Files:**
- Rename: `src/components/ui/glassy-dashboard.tsx` → `src/components/dashboard/MissionDashboard.tsx` (export `MissionDashboard`, `type MissionDashboardProps` = old props, `type DealCard` unchanged)
- Create: `src/components/dashboard/Orbit.tsx`
- Modify: `src/app/(app)/dashboard/page.tsx` (import rename; pass `orbit` companies: `rows.map(c => ({ id, name, stage, amount: agreed || quoted }))`)

**Interfaces:**
- Consumes `layoutOrbit`, `STAGE_HUE`, `orbitFor` (Task 2), dynamic `Galaxy` with `dim={0.35}`.
- `Orbit({ companies: { id: string; name: string; stage: string; amount: number }[]; closed: number; goal: number })`: square SVG (size 520 desktop, full width phone); rings from `layoutOrbit` as thin dashed circles in their hue; dots drawn as one `<path>` per ring (arc-circle subpaths) for performance plus an invisible hit layer of `<circle>`s only when `companies.length <= 400` (above that, hover disabled and a note "Hover off above 400 companies" is not shown — just no tooltip); hover tooltip shows name + `formatLakh(amount)`; core: gold radial glow, centre text "₹1 Cr" target with `formatLakh(closed)` and % of goal as a gold arc around the core; ring labels in `.hud`. Draw-in: rings scale from 0.85 and dots fade in over 900 ms on first view; reduced motion → static.
- `MissionDashboard` hero: Orbit left, closed amount + figures right (existing `Figure` data), galaxy behind at low dim. Remove the glass treatment (no `backdrop-blur`, no translucent white); panels use `Card`/`.chamfer`; chart series colours: `SERIES` → gold, ion blue, aurora; `LANES` colours from `STAGE_HUE`; Dock tabs as `.hud` segmented control with gold underline.

- [ ] **Step 1: Write a test** `src/components/dashboard/__tests__/orbit-data.test.ts` — not needed beyond Task 2's `layoutOrbit` tests; skip new tests, rely on Task 2.
- [ ] **Step 2: Implement Orbit and restyle MissionDashboard.**
- [ ] **Step 3: Verify** — seed-free check with real data (0 companies currently: empty core renders, no NaN); temporarily pass 1,500 fake companies in dev only (do not commit) and confirm < 50 ms render, smooth hover off; screenshots 1440/390 dark/light; Lighthouse mobile on `/dashboard` ≥ 85.
- [ ] **Step 4: Commit** `feat(dashboard): mission dashboard with orbit pipeline`

### Task 10: Page sweep

**Files:**
- Modify: `src/app/(app)/page.tsx` (stat tiles → one HUD strip), `src/app/(app)/log/QuickLog.tsx`, `src/app/(app)/admin/page.tsx`, `src/components/MemberBand.tsx`, plus any file `grep -rn "bg-rail\|text-rail\|border-rail\|#[0-9a-fA-F]\{6\}\|rgba(\|rounded-xl\|backdrop-blur" src --include=*.tsx` lists.

**Interfaces:**
- Consumes everything above. No logic or copy changes.
- Today stat row: one `.panel.chamfer` with 4 cells divided by hairlines; `.hud` label above a 28px Semi Condensed tabular value and the existing sub-text.
- Hard-coded colours replaced by tokens; `rounded-xl` panels → `.chamfer`; chips (`What happened`, `How`) → 4px radius, selected = gold outline + `--signal-soft` fill (not solid gold, keeping one gold action per view: the Save button).

- [ ] **Step 1: Run the grep, fix each hit.**
- [ ] **Step 2: Verify** — every route in the nav at 1440 and 390, dark and light (Today, Log, Companies, a Company, Report, Templates, Dashboard, Attendance, Admin + each admin subpage, Me, Suggest); `npx vitest run` PASS; `npm run lint` clean; `npx next build` succeeds.
- [ ] **Step 3: Commit** `feat(ui): mission control sweep across all screens`

### Task 11: Design record

**Files:**
- Modify: `DESIGN.md`, `.impeccable/design.json` (regenerate via `impeccable document` if available), `.impeccable/surfaces/src-app-app-page-tsx.md`, `PRODUCT.md` (Brand commitments: add the fest site, logo, and "3D/WebGL minimal, fast")

- [ ] **Step 1: Rewrite DESIGN.md** to the Mission Control world: tokens (both themes), type, chamfer/hex/ticks geometry, stage hues and their single jobs, the gold rule, glow rule, WebGL budget, motion rules, do/don't (retire all metro rules).
- [ ] **Step 2: Update the surface brief and PRODUCT.md.**
- [ ] **Step 3: Commit** `docs: Mission Control design record`
