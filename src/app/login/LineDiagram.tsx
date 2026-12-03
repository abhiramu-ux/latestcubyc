import type { CSSProperties } from "react";

/*
  The sign-in network: four lines (calls, replies, proposals, the closing line) at 45° and 90°,
  meeting at the "Signed" interchange and running on to the fest terminus.
  Lines draw themselves once on load and stations light in order; at rest under reduced motion.
*/
type Stop = { x: number; y: number; label: string; anchor?: "start" | "end" | "middle"; dx?: number; dy?: number; i: number };

const LINES: { id: string; d: string; ink: string; i: number; stops: Stop[] }[] = [
  {
    id: "calls",
    d: "M 30 140 H 210 L 370 300 H 470",
    ink: "var(--signal)",
    i: 0,
    stops: [
      { x: 30, y: 140, label: "First call", dy: -18, anchor: "start", i: 1 },
      { x: 130, y: 140, label: "Email sent", dy: -18, i: 2 },
      { x: 290, y: 220, label: "Follow-up", dx: 14, dy: -6, anchor: "start", i: 3 },
    ],
  },
  {
    id: "replies",
    d: "M 600 40 V 110 L 470 240 V 300",
    ink: "var(--amber)",
    i: 1,
    stops: [
      { x: 600, y: 40, label: "Replied", dx: 16, dy: 5, anchor: "start", i: 2 },
      { x: 535, y: 175, label: "Meeting", dx: 16, dy: 5, anchor: "start", i: 3 },
    ],
  },
  {
    id: "proposals",
    d: "M 30 520 H 250 L 470 300",
    ink: "var(--cobalt)",
    i: 2,
    stops: [
      { x: 30, y: 520, label: "Proposal", dy: 30, anchor: "start", i: 3 },
      { x: 150, y: 520, label: "Tier sheet", dy: 30, i: 4 },
      { x: 360, y: 410, label: "Negotiation", dx: 16, dy: 18, anchor: "start", i: 5 },
    ],
  },
  {
    id: "closing",
    d: "M 470 300 H 590 L 680 390 V 520",
    ink: "var(--good)",
    i: 3,
    stops: [{ x: 600, y: 300, label: "Paid", dx: 0, dy: -20, i: 6 }],
  },
];

export function LineDiagram() {
  return (
    <svg viewBox="-10 0 760 580" preserveAspectRatio="xMidYMid meet" className="absolute inset-0 size-full px-6" aria-hidden>
      <style>{`
        .ld-path { stroke-dasharray: 1; stroke-dashoffset: 0; animation: ld-draw 1100ms cubic-bezier(.23,1,.32,1) both; animation-delay: calc(var(--i) * 160ms + 120ms); }
        .ld-stop { transform-box: fill-box; transform-origin: center; animation: station-pop 420ms cubic-bezier(.23,1,.32,1) both; animation-delay: calc(var(--i) * 140ms + 300ms); }
        .ld-label { animation: rise 500ms cubic-bezier(.23,1,.32,1) both; animation-delay: calc(var(--i) * 140ms + 380ms); }
        @keyframes ld-draw { from { stroke-dashoffset: 1; } to { stroke-dashoffset: 0; } }
      `}</style>
      {LINES.map((l) => (
        <path key={l.id} className="ld-path" d={l.d} pathLength={1} fill="none" stroke={l.ink} strokeWidth="14" strokeLinecap="round" strokeLinejoin="round" style={{ "--i": l.i } as CSSProperties} />
      ))}
      {LINES.flatMap((l) =>
        l.stops.map((s) => (
          <g key={l.id + s.label}>
            <circle className="ld-stop" cx={s.x} cy={s.y} r="11" fill="var(--rail)" stroke="var(--rail-ink)" strokeWidth="5" style={{ "--i": s.i } as CSSProperties} />
            <text
              className="ld-label"
              x={s.x + (s.dx ?? 0)}
              y={s.y + (s.dy ?? 0)}
              textAnchor={s.anchor ?? "middle"}
              fill="var(--rail-ink-2)"
              style={{ "--i": s.i, font: "700 15px var(--font-display)", letterSpacing: "0.1em", textTransform: "uppercase" } as CSSProperties}
            >
              {s.label}
            </text>
          </g>
        )),
      )}
      {/* the interchange: signed */}
      <g className="ld-stop" style={{ "--i": 5 } as CSSProperties}>
        <circle cx="470" cy="300" r="26" fill="var(--rail)" stroke="var(--rail-ink)" strokeWidth="8" />
      </g>
      <text className="ld-label" x="430" y="296" textAnchor="end" fill="var(--rail-ink)" style={{ "--i": 5, font: "800 22px var(--font-display)", letterSpacing: "0.08em", textTransform: "uppercase" } as CSSProperties}>
        Signed
      </text>
      {/* terminus */}
      <g className="ld-stop" style={{ "--i": 7 } as CSSProperties}>
        <rect x="652" y="508" width="56" height="28" rx="14" fill="var(--good)" />
        <circle cx="680" cy="522" r="7" fill="var(--rail)" />
      </g>
      <text className="ld-label" x="640" y="527" textAnchor="end" fill="var(--rail-ink)" style={{ "--i": 7, font: "800 18px var(--font-display)", letterSpacing: "0.08em", textTransform: "uppercase" } as CSSProperties}>
        ₹1 crore
      </text>
    </svg>
  );
}
