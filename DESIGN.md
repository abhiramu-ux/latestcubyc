---
name: CUBYC Sponsorship Desk
description: The sponsorship team's shared tracker for CUBYC Fest 2027, drawn as a metro line diagram where every deal rides one line.
colors:
  paper: "#f3f4f7"
  surface: "#ffffff"
  sunken: "#eceef3"
  raised: "#e4e7ee"
  line: "#e0e3ea"
  line-strong: "#c7ccd8"
  ink: "#0b1430"
  ink-2: "#39435e"
  ink-3: "#5f6983"
  rail: "#0b1430"
  rail-2: "#16224a"
  rail-ink: "#eef1f8"
  rail-ink-2: "#a9b3cc"
  rail-line: "#24315a"
  signal: "#d42a21"
  signal-ink: "#ffffff"
  signal-text: "#c2241c"
  signal-soft: "rgba(212, 42, 33, 0.08)"
  amber: "#f2a900"
  amber-text: "#855700"
  amber-soft: "rgba(242, 169, 0, 0.14)"
  cobalt: "#1f4fd8"
  cobalt-text: "#1c46c2"
  cobalt-soft: "rgba(31, 79, 216, 0.09)"
  grey-line: "#9aa2b6"
  good: "#18924a"
  good-text: "#12773b"
  good-soft: "rgba(24, 146, 74, 0.1)"
  warn: "#f2a900"
  warn-text: "#855700"
  warn-soft: "rgba(242, 169, 0, 0.14)"
  bad: "#c2241c"
  bad-text: "#b3211a"
  bad-soft: "rgba(194, 36, 28, 0.08)"
  focus: "#1f4fd8"
typography:
  display:
    fontFamily: "Sofia Sans Condensed, Sofia Sans, sans-serif"
    fontSize: "34px"
    fontWeight: 800
    lineHeight: 1.05
    letterSpacing: "0.005em"
  figure:
    fontFamily: "Sofia Sans Condensed, Sofia Sans, sans-serif"
    fontSize: "52px"
    fontWeight: 800
    lineHeight: 1
    fontFeature: "\"tnum\" 1"
  title:
    fontFamily: "Sofia Sans Condensed, Sofia Sans, sans-serif"
    fontSize: "15px"
    fontWeight: 700
    letterSpacing: "0.06em"
  body:
    fontFamily: "Sofia Sans, system-ui, sans-serif"
    fontSize: "14.5px"
    fontWeight: 400
    lineHeight: 1.45
  label:
    fontFamily: "Sofia Sans Condensed, Sofia Sans, sans-serif"
    fontSize: "11.5px"
    fontWeight: 700
    letterSpacing: "0.08em"
  field-label:
    fontFamily: "Sofia Sans, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 600
rounded:
  md: "6px"
  lg: "8px"
  xl: "12px"
  full: "999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "20px"
  gutter-desktop: "40px"
components:
  button-primary:
    backgroundColor: "{colors.signal}"
    textColor: "{colors.signal-ink}"
    rounded: "{rounded.lg}"
    padding: "0 14px"
    height: "36px"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: "0 14px"
    height: "36px"
  button-secondary-hover:
    backgroundColor: "{colors.sunken}"
  button-ghost:
    textColor: "{colors.ink-2}"
    rounded: "{rounded.lg}"
    padding: "0 14px"
    height: "36px"
  button-ghost-hover:
    backgroundColor: "{colors.sunken}"
    textColor: "{colors.ink}"
  button-danger:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.bad-text}"
    rounded: "{rounded.lg}"
    padding: "0 14px"
    height: "36px"
  button-danger-hover:
    backgroundColor: "{colors.bad-soft}"
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: "0 12px"
    height: "36px"
  badge-neutral:
    backgroundColor: "{colors.sunken}"
    textColor: "{colors.ink-2}"
    rounded: "{rounded.md}"
    padding: "1px 6px"
  badge-signal:
    backgroundColor: "{colors.signal-soft}"
    textColor: "{colors.signal-text}"
    rounded: "{rounded.md}"
    padding: "1px 6px"
  badge-amber:
    backgroundColor: "{colors.amber-soft}"
    textColor: "{colors.amber-text}"
    rounded: "{rounded.md}"
    padding: "1px 6px"
  badge-cobalt:
    backgroundColor: "{colors.cobalt-soft}"
    textColor: "{colors.cobalt-text}"
    rounded: "{rounded.md}"
    padding: "1px 6px"
  badge-good:
    backgroundColor: "{colors.good-soft}"
    textColor: "{colors.good-text}"
    rounded: "{rounded.md}"
    padding: "1px 6px"
  badge-bad:
    backgroundColor: "{colors.bad-soft}"
    textColor: "{colors.bad-text}"
    rounded: "{rounded.md}"
    padding: "1px 6px"
  panel:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.xl}"
  rail:
    backgroundColor: "{colors.rail}"
    textColor: "{colors.rail-ink}"
    width: "244px"
  rail-item-active:
    backgroundColor: "{colors.rail-2}"
    textColor: "{colors.rail-ink}"
    rounded: "{rounded.lg}"
    height: "40px"
  tab-bar:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink-3}"
    height: "64px"
---

# Design System: CUBYC Sponsorship Desk

## Overview

**Creative North Star: "The Metro Line Diagram"**

Every deal rides one line. The fourteen stages are stations in order; Declined and Cold branch off the line. The team reads its progress the way Bangalore reads a metro map: a midnight enamel rail on the left, porcelain ground under the work, condensed uppercase signage for names and labels, and four line inks that each carry exactly one meaning. The interface is a working tool first. Screens are dense, figures sit in tabular columns, and the one bright scarlet is reserved for the main action and for what belongs to you.

The world holds in both light and dark. Light mode is porcelain (#f3f4f7) with white enamel panels; dark mode is deep midnight with the same four inks lit brighter. The rail stays midnight in both. Theme follows the device, and a remembered choice (match device, light, dark) is applied before first paint.

Depth comes from flat enamel panels with a hairline edge and a very small lift, never from glass, glow or decorative gradients. Motion is short and physical on work screens (press scale, 150 to 220ms colour changes) and saves its one authored gesture for the line itself: the route draws, the stations pop in order.

**Key Characteristics:**
- Midnight enamel rail (#0b1430) in both themes; porcelain ground in light, midnight ground in dark.
- Four line inks with fixed jobs: scarlet (action, yours), amber (replies, meetings), cobalt (proposals, negotiation), green (agreed, signed, paid). Grey line for outreach.
- Station dots everywhere a stage appears: ring by default, filled at a terminus, dashed when off the line.
- Sofia Sans Condensed signage (uppercase, tracked) over Sofia Sans text; tabular figures in every column.
- Enamel-sign corners (6px, 8px, 12px), hairline rules, flat surfaces.

## Colors

A cool porcelain-and-midnight neutral field carrying four saturated transit inks, each with one job. Dark-mode values for every token live in `.impeccable/design.json`.

### Primary
- **Signal Scarlet** (`signal`): the one main action on any screen (Log a call, primary buttons), the active tab mark, the current position marker on the goal line, the caret, and anything that is "yours". `signal-text` is the legible text shade; `signal-soft` tints the current week or today's row.

### Secondary
- **Cobalt Line** (`cobalt`): proposals and negotiation stations, the main data series in charts, input focus border and focus ring, text selection. `cobalt-text` and `cobalt-soft` for badges.
- **Amber Line** (`amber`): replied and meeting stations, the secondary chart series, the "Next stop" fest sign border. Shares its value with `warn`; `amber-text` (#855700) is the only amber that may carry text on porcelain.

### Tertiary
- **Closing Green** (`good`): verbally agreed, signed and paid stations; the closed portion of the goal line; "met" and "in today" states.

### Neutral
- **Porcelain** (`paper`): the page ground and the phone top bar.
- **Enamel White** (`surface`): panels, inputs, the tab bar, the inside of ring stations.
- **Sunken** (`sunken`) and **Raised** (`raised`): hover wash, segmented-control troughs, table header bands, lane backgrounds.
- **Hairline** (`line`) and **Strong Hairline** (`line-strong`): panel edges, row rules, input and secondary-button borders.
- **Midnight Ink** (`ink`), **Ink 2** (`ink-2`), **Ink 3** (`ink-3`): text in three steps; ink-3 is the floor for meta text and empty counts.
- **Midnight Rail** (`rail`, `rail-2`, `rail-line`, `rail-ink`, `rail-ink-2`): the desktop rail, its active row, its drawn nav line and its two text steps. Identical across themes except `rail-ink-2`.
- **Grey Line** (`grey-line`): the outreach stations (not contacted, email sent, follow-ups) and Cold.
- **Bad** (`bad`, `bad-text`, `bad-soft`): Declined, overdue, behind target, destructive buttons.

### Named Rules
**The One Ink, One Job Rule.** A line ink means its stage group everywhere: in station dots, route segments, chart series, badges. Never use cobalt for a decorative highlight or green for a non-closing success.

**The Scarlet Is Yours Rule.** Signal scarlet marks the single main action and what belongs to the viewer. One scarlet action per view; everything else is secondary or ghost.

**The Same Rail Rule.** The rail is midnight in light and in dark. It is the fixed sign the whole system hangs from.

## Typography

**Display Font:** Sofia Sans Condensed (weights 600, 700, 800), falling back to Sofia Sans, sans-serif
**Body Font:** Sofia Sans (weights 400, 500, 600, 700), falling back to system-ui, sans-serif

**Character:** Condensed, upright station signage over a clear humanist sans. The condensed face names things (pages, sections, stages, figures); the body face does the reading.

### Hierarchy
- **Display** (800, 30px phone / 34px desktop, 1.05): page titles in the page head and dashboard view titles. Balanced wrapping.
- **Figure** (800, 40px phone / 52px desktop, 1, tabular): the headline money figure against the goal; smaller figure steps at 24 to 26px for row figures, line-map counts and team stats.
- **Title** (700, 14 to 15px, 0.06em, uppercase): panel and section heads.
- **Body** (400, 14.5px, 1.45): all running text. Inputs use 16px on touch screens (no iOS zoom), 14px from 768px up. Meta text sits at 12 to 13.5px in ink-3; long notes cap near 52ch.
- **Label** (700, 11 to 12px, 0.06 to 0.08em, uppercase): stage names beside station dots, route-strip ends, line-map stops, the fest sign.
- **Field Label** (600, 13px, sentence case, ink-2): form field labels; hints and errors at 13px below.

### Named Rules
**The Signage Rule.** Uppercase tracked condensed type is for naming a thing: a stage, a section, a stop, a sign. It labels content it sits beside; it never stacks above a page title as a decorative kicker.

**The Tabular Rule.** Every number that can sit in a column or count up uses tabular figures. Money follows Indian grouping (₹12,00,000, lakh, crore).

## Layout

App shell: a fixed 244px midnight rail on the left from 1024px up; below that, a 56px sticky top bar (roundel, search, fest countdown, theme button) and a 64px bottom tab bar with the scarlet Log button centred. Content sits in a main column up to 1480px wide with 16px gutters on phone, 24px from 768px, 40px from 1024px, and top padding of 20px (32px on desktop).

Spacing rhythm is a 4px base used in a few steps: 4, 6, 8, 12, 16, 20px. Panel interiors are 16px (20px on desktop for dashboard panels); section heads use 16px sides with 14px top and 12px bottom over a hairline; grids between panels use 12px gaps (16px from 768px). Page heads sit 20px above content.

Density is high and deliberate: hairline-ruled figure rows instead of KPI tiles, tables with 10px row padding, sticky header bands in sunken. Touch targets are 44px tall on phone and drop to 36px from 768px.

The line map turns vertical on phones (the line runs down the screen) and horizontal from 640px.

## Elevation & Depth

Flat enamel with a hairline edge and a very small lift. Panels carry a 1px `line` border plus the first shadow step; the second step appears only on things that float or respond (tooltips, a hovered deal card). Tonal layering (paper, surface, sunken) does most of the depth work.

### Shadow Vocabulary
- **Enamel lift** (`shadow-1`): panels, primary and secondary buttons, the selected segment in a switch.
- **Float** (`shadow-2`): chart readout tooltips and hovered deal cards (which also rise 2px).

### Named Rules
**The Flat Enamel Rule.** No glass, no glow, no backdrop blur on surfaces, no decorative gradients. If a surface needs to separate, use a tonal step or a hairline before a shadow.

## Shapes

Enamel-sign corners in three steps: 6px for badges, nameplates and small chips; 8px for buttons, inputs, rail rows and notices; 12px for panels, segmented-control troughs, lanes and team stats. Pills (fully round) are reserved for line geometry: station dots, route tracks, meters, the phone Log button and the tab-mark.

The recurring silhouette is the station: an 11px ring with a 3px border in the line's ink, filled at a terminus, dashed (2px) when off the line, enlarged to an 18px interchange ring with a surface halo for the current stage. Route tracks are 6px pill bars made of per-segment ink.

## Components

### Buttons
Tactile and plain: a press scale on everything pressable.
- **Shape:** gently squared (8px), 44px tall on phone, 36px from 768px, 14px sides, 13.5px medium label.
- **Primary:** signal scarlet with white text, semibold, enamel lift. Hover brightens slightly (brightness 1.06); active dims (0.95).
- **Secondary (default):** enamel white, strong hairline border, ink text. Hover darkens the border to ink-3 and washes to sunken.
- **Ghost:** no fill, ink-2 text; hover washes sunken and darkens text to ink.
- **Danger:** enamel white with bad-text; hover borders in bad and tints bad-soft.
- **Press:** scale 0.97 over 140ms ease-out. Disabled at 50% opacity.

### Badges
- **Style:** 6px corners, 12px semibold, 1px by 6px padding. Tone pairs a soft tint with its text shade (signal, amber, cobalt, good, warn, bad); neutral is sunken with a hairline border.
- **Stage badge:** a stage never uses a pill badge. It is a station dot plus uppercase label, ink-3 for grey-line stages and ink for the rest.

### Cards / Containers
- **Corner Style:** 12px.
- **Background:** enamel white on porcelain.
- **Shadow Strategy:** enamel lift (see Elevation).
- **Border:** 1px hairline.
- **Internal Padding:** 16px; 20px for dashboard panels from 768px. Section heads end in a hairline rule.

### Inputs / Fields
- **Style:** enamel white, strong hairline border, 8px corners, 12px sides, a faint inset top shadow, ink-3 placeholder, scarlet caret.
- **Hover / Focus:** border to ink-3 on hover; focus turns the border cobalt with a 3px cobalt-soft ring, no outline.
- **Error:** 13px bad-text message replaces the hint under the field.
- **Keyboard focus elsewhere:** a 2px solid focus outline (cobalt, lighter cobalt in dark) at 2px offset.

### Navigation
- **Desktop rail:** midnight, 244px. Roundel mark and "CUBYC" in 20px condensed 800, search, the scarlet "Log a call" signage button, then the menu drawn as a single 3px rail-line with a station ring per item. The current item gets a rail-2 row and a larger 15px ring in rail-ink. The foot holds the "Next stop" fest sign (2px amber border, amber signage, 26px figure), the theme switch and the account row.
- **Phone:** porcelain top bar with hairline bottom; white tab bar with hairline top. Tabs are 11.5px medium labels under 20px icons, ink-3 at rest, ink when current with a 3px scarlet tab-mark at the top edge. The centred Log button is a scarlet pill.
- **Segmented controls (dashboard views, period, theme):** sunken trough with hairline border and 12px corners; the selected segment is enamel white with enamel lift. The dashboard dock's marker slides between tabs (220ms ease-out).

### Route Strip (signature)
The deal's main line from first contact to payment. Segments take the ink of the station they lead to; passed segments are full strength, the rest at 28%. Passed stations are filled, the current one is the interchange ring, unreached ones sit at 55%. Branched deals show "Off the line" in bad-text with a dashed station. On first view the track draws left to right (900ms) and stations pop in order (420ms, 70ms apart).

### Line Map
Stations in order with a count at each, used for "your contacts on the line" and the season pipeline. 32px stations with 5px ink borders, 26px condensed counts, uppercase stop labels. Vertical on phone, horizontal from 640px; on the dashboard it draws as it scrolls into view.

### Goal Line
Progress to the ₹1 crore goal as a 6px track with milestone stations at 0, 25, 50, 75 and 100%. The closed part is drawn in green; passed milestones fill green; the terminus is a 22px ring in ink; the current position is an 18px scarlet ring with a surface halo.

### Member Nameplate
Each teammate keeps one line colour for the season: a 22px, 6px-cornered plate in their colour with white initials (midnight on the yellow), then their first name or "You".

### Empty State
Two grey station rings joined by a short strong-hairline track above a 14px semibold title and 13px ink-3 guidance.

## Do's and Don'ts

### Do:
- **Do** show stage as a station dot in its line ink plus uppercase signage, everywhere a stage appears.
- **Do** keep one scarlet action per view; make every other button secondary or ghost.
- **Do** set every column number and counter in tabular figures with Indian grouping.
- **Do** keep the rail midnight (#0b1430) in both themes and test every screen in light and dark.
- **Do** keep work screens instant: 140ms press scale and 150 to 220ms colour transitions with the `--ease-out` curve; reserve the line-draw and station-pop for the route strip, line map, goal line and login diagram.
- **Do** limit scroll reveals to the dashboard, login and report, with content visible by default and everything at rest under reduced motion.
- **Do** keep touch targets 44px tall on phone and inputs at 16px on touch screens.

### Don't:
- **Don't** use a line ink for decoration or outside its stage meaning.
- **Don't** add glass, glow, backdrop blur on surfaces, or decorative gradients; separate with tonal steps and hairlines.
- **Don't** render a stage as a coloured pill badge; it is a station.
- **Don't** put uppercase tracked signage above a page title as a kicker; signage names the thing beside it.
- **Don't** set amber text on porcelain in the base `amber`; use `amber-text`.
- **Don't** return to the near-black-with-neon look or a grey SaaS shell with KPI tiles.
