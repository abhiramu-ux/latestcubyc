"use client";
import { useMemo, useRef, useState, type CSSProperties } from "react";
import { formatLakh } from "@/lib/domain/money";
import { layoutOrbit, STAGE_HUE, type StageGroup } from "@/lib/space/orbit";

const SIZE = 520;
const HOVER_LIMIT = 400;

export const RING_LABEL: Record<StageGroup, string> = {
  out: "Outreach",
  reply: "Replied · meeting",
  deal: "Proposal · negotiation",
  won: "Agreed · signed · paid",
  lost: "Declined",
  cold: "Cold",
};

/** One path per ring: every company on it as a small disc, so 1,500 companies stay four DOM nodes. */
function dotsPath(dots: { x: number; y: number; r: number }[]) {
  return dots.map((d) => `M${(d.x - d.r).toFixed(1)} ${d.y.toFixed(1)}a${d.r} ${d.r} 0 1 0 ${(d.r * 2).toFixed(1)} 0a${d.r} ${d.r} 0 1 0 ${(-d.r * 2).toFixed(1)} 0`).join("");
}

/**
 * The orbit: the ₹1 crore target as the core, stage groups as rings around it. Each company is a dot on
 * its ring (its place fixed by its id); the closer the ring, the closer the deal is to paid. The gold arc
 * around the core is the share of the goal closed.
 */
export function Orbit({
  companies,
  closed,
  goal,
}: {
  companies: { id: string; name: string; stage: string; amount: number }[];
  closed: number;
  goal: number;
}) {
  const { rings, dots } = useMemo(() => layoutOrbit(companies, SIZE), [companies]);
  const byId = useMemo(() => new Map(companies.map((c) => [c.id, c])), [companies]);
  const box = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<{ id: string; x: number; y: number } | null>(null);
  const pct = Math.min(100, Math.max(0, goal ? (closed / goal) * 100 : 0));
  const core = SIZE * 0.1;
  const hoverable = companies.length <= HOVER_LIMIT;
  const c = SIZE / 2;

  const enter = (id: string, el: Element) => {
    const b = box.current?.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    if (b) setHover({ id, x: r.left + r.width / 2 - b.left, y: r.top - b.top });
  };
  const h = hover ? byId.get(hover.id) : null;

  return (
    <div ref={box} className="relative mx-auto aspect-square w-full max-w-[480px]" onMouseLeave={() => setHover(null)}>
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="orbit block size-full overflow-visible" role="img" aria-label={`${companies.length} companies around the goal; ${pct.toFixed(1)}% of the goal closed`}>
        <defs>
          <radialGradient id="orbit-core">
            <stop offset="0" stopColor="#f3d9a4" stopOpacity="0.5" />
            <stop offset="0.45" stopColor="#e9c27a" stopOpacity="0.16" />
            <stop offset="1" stopColor="#e9c27a" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx={c} cy={c} r={core * 2.6} fill="url(#orbit-core)" />

        {rings.map((ring, i) => {
          const mine = dots.filter((d) => d.group === ring.group);
          return (
            <g
              key={ring.group}
              className="orbit-ring"
              style={{ "--i": i, "--turn": `${600 - i * 110}s`, transformOrigin: `${c}px ${c}px` } as CSSProperties}
            >
              <circle cx={c} cy={c} r={ring.r} fill="none" stroke={STAGE_HUE[ring.group]} strokeOpacity="0.38" strokeWidth="1" strokeDasharray="2 5" />
              <path d={dotsPath(mine)} fill={STAGE_HUE[ring.group]} className="orbit-dots" />
              {hoverable
                ? mine.map((d) => (
                    <circle
                      key={d.id}
                      cx={Math.round(d.x * 10) / 10}
                      cy={Math.round(d.y * 10) / 10}
                      r={Math.round(Math.max(9, d.r + 4) * 10) / 10}
                      fill="transparent"
                      onMouseEnter={(e) => enter(d.id, e.currentTarget)}
                    >
                      <title>{byId.get(d.id)?.name}</title>
                    </circle>
                  ))
                : null}
            </g>
          );
        })}

        {/* ring names along the top of each ring */}
        {rings.map((ring) => (
          <text key={ring.group} x={c} y={c - ring.r - 6} textAnchor="middle" className="hud" fill="var(--rail-ink-2)" style={{ fontSize: 9.5 }}>
            {RING_LABEL[ring.group]} · {dots.filter((d) => d.group === ring.group).length}
          </text>
        ))}

        {/* the core: share of the goal as a gold arc */}
        <circle cx={c} cy={c} r={core} fill="#070914" stroke="rgba(233,194,122,0.22)" strokeWidth="1" />
        <circle
          cx={c}
          cy={c}
          r={core + 7}
          fill="none"
          stroke="#e9c27a"
          strokeWidth="3"
          strokeLinecap="round"
          pathLength={100}
          strokeDasharray={`${Math.max(0.0001, pct)} 100`}
          transform={`rotate(-90 ${c} ${c})`}
          className="orbit-arc"
        />
        <text x={c} y={c - 2} textAnchor="middle" className="display num" fill="#f4f1ea" style={{ fontSize: 20, fontWeight: 700 }}>
          {formatLakh(closed)}
        </text>
        <text x={c} y={c + 15} textAnchor="middle" className="hud" fill="#e9c27a" style={{ fontSize: 8.5 }}>
          of {formatLakh(goal)}
        </text>
      </svg>

      {h && hover ? (
        <div
          className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-[calc(100%+8px)] rounded-[4px] border border-rail-line bg-rail-2 px-2.5 py-1.5 text-[12px] whitespace-nowrap text-rail-ink shadow-2"
          style={{ left: hover.x, top: hover.y }}
        >
          <strong className="font-semibold">{h.name}</strong>
          <span className="num ml-2 text-rail-ink-2">{h.amount ? formatLakh(h.amount) : "–"}</span>
          <span className="hud ml-2 text-[9px] text-champagne">{h.stage}</span>
        </div>
      ) : null}
    </div>
  );
}
