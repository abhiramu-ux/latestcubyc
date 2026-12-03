"use client";

/*
  The season dashboard for faculty and the team, drawn as a line diagram:
  the route to the goal as a line with milestone stations, the pipeline as stations with counts,
  a view switch with a sliding marker, counters that run up once, and charts with hover/focus readouts.
  Panels below the fold reveal as they scroll in. Everything here is real season data.
*/

import Link from "next/link";
import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { useGSAP } from "@gsap/react";
import { gsap } from "gsap";
import {
  ArrowDownToLine, CalendarRange, CircleCheck, CircleDot, CircleX, Columns3, LayoutDashboard,
  TrendingUp, TriangleAlert, Users,
} from "lucide-react";
import type { Dashboard } from "@/lib/domain/dashboard";
import { formatINR, formatLakh } from "@/lib/domain/money";
import { shortDay } from "@/lib/domain/ist";
import { LineMap, cx } from "@/components/ui";

gsap.registerPlugin(useGSAP);

/* data series take the line inks, so they hold in light and dark */
const SERIES = { lime: "var(--cobalt)", violet: "var(--amber)", pink: "var(--good)" } as const;

export type DealCard = { id: string; name: string; stage: string; amount: number; lead: string | null; updated_at: string };

export type GlassyDashboardProps = {
  data: Dashboard;
  deals: DealCard[];
  stageCounts: Record<string, number>;
  today: string;
  latestText: string;
  weeklyTarget: number;
  weeklyMinCash: number;
  pipelineTarget: number;
  minCashShare: number;
  feed: ReactNode;
};

type View = "overview" | "trend" | "team" | "deals";
const VIEWS: { id: View; label: string; icon: typeof LayoutDashboard; title: string; sub: string }[] = [
  { id: "overview", label: "Overview", icon: LayoutDashboard, title: "Sponsorship progress", sub: "Where the money stands against the goal." },
  { id: "trend", label: "Weeks", icon: TrendingUp, title: "Closing, week by week", sub: "Signed deals against the cumulative target." },
  { id: "team", label: "Team", icon: Users, title: "Team this week", sub: "Contacts held, calls, proposals and attendance." },
  { id: "deals", label: "Deals", icon: Columns3, title: "Deals in play", sub: "Every company from proposal to signature." },
];
const PERIODS = [
  { id: 7, label: "7 days" },
  { id: 30, label: "30 days" },
  { id: 0, label: "Season" },
] as const;

/* ---------- small pieces ---------- */

function Counter({ value, money }: { value: number; money?: boolean }) {
  const text = money ? formatINR(value) : value.toLocaleString("en-IN");
  return (
    <>
      <span data-count={value} data-money={money ? "1" : ""} aria-hidden>{text}</span>
      <span className="sr-only">{text}</span>
    </>
  );
}

function Panel({ title, sub, action, className, children }: { title: string; sub?: string; action?: ReactNode; className?: string; children: ReactNode }) {
  return (
    <section className={cx("panel reveal min-w-0 p-4 md:p-5", className)}>
      <header className={cx("mb-3 flex flex-wrap items-start justify-between gap-x-3 gap-y-2", className?.includes("!p-0") && "px-4 pt-4 md:px-5 md:pt-5")}>
        <div className="min-w-0">
          <h2 className="sign text-[14px] tracking-[0.06em]">{title}</h2>
          {sub ? <p className="mt-0.5 text-[12px] text-ink-3">{sub}</p> : null}
        </div>
        {action}
      </header>
      {children}
    </section>
  );
}

/** One figure in a hairline-ruled row: label, value, and a quiet line under it (amber when it needs attention). */
function Figure({ label, value, sub, warn }: { label: string; value: number; sub: string; warn?: boolean }) {
  return (
    <div className="min-w-0 border-line px-4 py-3 not-first:border-l max-md:[&:nth-child(3)]:border-l-0 max-md:[&:nth-child(n+3)]:border-t md:px-5">
      <dt className="text-[12.5px] font-medium text-ink-3">{label}</dt>
      <dd className="display num mt-1 text-[24px] leading-none font-extrabold"><Counter value={value} money /></dd>
      <dd className={cx("mt-1.5 flex items-center gap-1 text-[12px]", warn ? "text-warn-text" : "text-ink-3")}>
        {warn ? <TriangleAlert className="size-3.5 shrink-0" aria-hidden /> : null}
        {sub}
      </dd>
    </div>
  );
}

function Legend({ items }: { items: { label: string; color: string; dashed?: boolean }[] }) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-ink-2">
      {items.map((i) => (
        <span key={i.label} className="inline-flex items-center gap-1.5">
          {i.dashed ? (
            <svg width="14" height="2" aria-hidden><line x1="0" y1="1" x2="14" y2="1" stroke={i.color} strokeWidth="2" strokeDasharray="3 2" /></svg>
          ) : (
            <i className="size-2 rounded-full" style={{ background: i.color }} aria-hidden />
          )}
          {i.label}
        </span>
      ))}
    </div>
  );
}

function downloadCsv(filename: string, rows: (string | number)[][]) {
  const csv = rows.map((r) => r.map((c) => `"${String(c).replaceAll('"', '""')}"`).join(",")).join("\r\n");
  const url = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

function ExportButton({ onClick, label = "Export CSV" }: { onClick: () => void; label?: string }) {
  return (
    <button type="button" onClick={onClick} className="press inline-flex h-9 items-center gap-1.5 rounded-lg border border-line-strong bg-surface px-3 text-[13px] font-medium text-ink shadow-1 hover:border-ink-3 hover:bg-sunken">
      <ArrowDownToLine className="size-4" aria-hidden />
      {label}
    </button>
  );
}

/* ---------- charts ---------- */

function ActivityChart({ rows, today }: { rows: Dashboard["daily"]; today: string }) {
  const [active, setActive] = useState<number | null>(null);
  if (!rows.length || rows.every((r) => r.updates === 0)) {
    return <p className="border-y border-dashed border-line py-4 text-[13px] text-ink-3">No calls or updates logged in this period yet.</p>;
  }
  const max = Math.max(1, ...rows.map((r) => r.updates)) * 1.12;
  const sel = active === null ? null : rows[active];
  const showEvery = rows.length > 14 ? Math.ceil(rows.length / 7) : 1;
  return (
    <figure aria-label="Calls and other updates logged per day">
      <div className="mb-2 flex h-5 items-center justify-between gap-2">
        <Legend items={[{ label: "Calls", color: SERIES.lime }, { label: "Other updates", color: SERIES.violet }]} />
        {sel ? (
          <span className="num text-[11.5px] font-semibold whitespace-nowrap">
            {shortDay(sel.day, today)} · {sel.calls} calls · {sel.updates - sel.calls} other
          </span>
        ) : null}
      </div>
      <div className="grid h-[180px] items-end gap-[3px]" style={{ gridTemplateColumns: `repeat(${rows.length}, minmax(0,1fr))` }} onMouseLeave={() => setActive(null)}>
        {rows.map((r, i) => {
          const other = r.updates - r.calls;
          return (
            <button
              type="button"
              key={r.day}
              aria-label={`${shortDay(r.day, today)}: ${r.calls} calls, ${other} other updates`}
              aria-pressed={active === i}
              onFocus={() => setActive(i)}
              onBlur={() => setActive(null)}
              onMouseEnter={() => setActive(i)}
              onClick={() => setActive(i)}
              className={cx("flex h-full min-w-0 flex-col items-center justify-end rounded-md pt-1", active === i && "bg-sunken")}
            >
              <span className="flex w-[min(70%,26px)] flex-col gap-[2px]" style={{ height: `${(r.updates / max) * 100}%` }} data-bar>
                {other > 0 ? <i className="block rounded-t-[4px]" style={{ flexGrow: other, background: SERIES.violet, minHeight: 2 }} /> : null}
                {r.calls > 0 ? <i className={cx("block", other > 0 ? "" : "rounded-t-[4px]")} style={{ flexGrow: r.calls, background: SERIES.lime, minHeight: 2 }} /> : null}
              </span>
            </button>
          );
        })}
      </div>
      <div className="mt-1.5 grid gap-[3px] border-t border-line pt-1.5 text-[10.5px] text-ink-3" style={{ gridTemplateColumns: `repeat(${rows.length}, minmax(0,1fr))` }} aria-hidden>
        {rows.map((r, i) => (
          <span key={r.day} className="text-center whitespace-nowrap">{i % showEvery === 0 ? shortDay(r.day, today) : ""}</span>
        ))}
      </div>
    </figure>
  );
}

function curve(pts: [number, number][]) {
  return pts.reduce((p, [x, y], i) => {
    if (i === 0) return `M ${x} ${y}`;
    const [px, py] = pts[i - 1];
    const mx = (x + px) / 2;
    return `${p} C ${mx} ${py}, ${mx} ${y}, ${x} ${y}`;
  }, "");
}

function CumulativeChart({ rows, today }: { rows: Dashboard["daily"]; today: string }) {
  const [active, setActive] = useState<number | null>(null);
  if (rows.length < 2) {
    return <p className="border-y border-dashed border-line py-4 text-[13px] text-ink-3">The trend appears after two days of data.</p>;
  }
  const W = 600, H = 210;
  const top = Math.max(1, ...rows.map((r) => Math.max(r.cumClosed, r.cumTarget)));
  const step = top > 50_00_000 ? 25_00_000 : top > 10_00_000 ? 5_00_000 : 1_00_000;
  const max = Math.ceil((top * 1.1) / step) * step;
  const pt = (v: number, i: number): [number, number] => [(i * W) / (rows.length - 1), H - (v / max) * H];
  const closed = rows.map((r, i) => pt(r.cumClosed, i));
  const target = rows.map((r, i) => pt(r.cumTarget, i));
  const line = curve(closed);
  const ticks = [1, 0.75, 0.5, 0.25, 0].map((f) => max * f);
  const a = active === null ? null : rows[active];
  const axisIdx = [0, Math.floor((rows.length - 1) / 3), Math.floor(((rows.length - 1) * 2) / 3), rows.length - 1];
  return (
    <figure aria-label={`Cumulative closed ${formatLakh(rows.at(-1)!.cumClosed)} against target ${formatLakh(rows.at(-1)!.cumTarget)}`}>
      <div className="grid grid-cols-[44px_minmax(0,1fr)]">
        <div className="num flex flex-col justify-between text-[10.5px] text-ink-3" aria-hidden>
          {ticks.map((t) => <span key={t}>{t ? formatLakh(t) : "0"}</span>)}
        </div>
        <div className="relative h-[210px] min-w-0" onMouseLeave={() => setActive(null)}>
          <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="block size-full overflow-visible" aria-hidden>
            {ticks.map((t, i) => <line key={t} x1="0" x2={W} y1={(H * i) / 4} y2={(H * i) / 4} stroke="var(--line)" strokeDasharray="3 4" vectorEffect="non-scaling-stroke" />)}
            <g data-line>
              <path d={`${line} L ${W} ${H} L 0 ${H} Z`} fill={SERIES.lime} fillOpacity={0.1} />
              <path d={curve(target)} fill="none" stroke="var(--ink-3)" strokeWidth="1.5" strokeDasharray="5 4" vectorEffect="non-scaling-stroke" />
              <path d={line} fill="none" stroke={SERIES.lime} strokeWidth="2.5" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
            </g>
            {active !== null ? (
              <g>
                <line x1={closed[active][0]} x2={closed[active][0]} y1="0" y2={H} stroke="var(--line-strong)" strokeDasharray="2 4" vectorEffect="non-scaling-stroke" />
              </g>
            ) : null}
          </svg>
          {active !== null ? (
            <>
              <span className="pointer-events-none absolute size-2.5 -translate-1/2 rounded-full ring-2 ring-surface" style={{ left: `${(active / (rows.length - 1)) * 100}%`, top: `${(closed[active][1] / H) * 100}%`, background: SERIES.lime }} />
              <span className="pointer-events-none absolute size-2.5 -translate-1/2 rounded-full ring-2 ring-surface" style={{ left: `${(active / (rows.length - 1)) * 100}%`, top: `${(target[active][1] / H) * 100}%`, background: "var(--ink-3)" }} />
            </>
          ) : null}
          <div className="absolute inset-0 flex">
            {rows.map((r, i) => (
              <button
                type="button"
                key={r.day}
                className="h-full min-w-0 flex-1"
                aria-label={`${shortDay(r.day, today)}: closed ${formatINR(r.cumClosed)}, target ${formatINR(r.cumTarget)}`}
                onFocus={() => setActive(i)}
                onBlur={() => setActive(null)}
                onMouseEnter={() => setActive(i)}
                onClick={() => setActive(i)}
              />
            ))}
          </div>
          {a ? (
            <div
              className="pointer-events-none absolute top-1 grid min-w-[150px] -translate-x-1/2 gap-0.5 rounded-[10px] border border-line bg-surface px-2.5 py-2 text-[11.5px] shadow-2"
              style={{ left: `clamp(78px, ${(active! / (rows.length - 1)) * 100}%, calc(100% - 78px))` }}
            >
              <strong>{shortDay(a.day, today)}</strong>
              <span className="flex justify-between gap-3">Closed <b className="num">{formatLakh(a.cumClosed)}</b></span>
              <span className="flex justify-between gap-3 text-ink-2">Target <b className="num">{formatLakh(a.cumTarget)}</b></span>
              {a.behind ? <span className="flex justify-between gap-3 text-bad-text">Behind <b className="num">{formatLakh(a.behind)}</b></span> : null}
            </div>
          ) : null}
        </div>
      </div>
      <div className="mt-2 ml-[44px] flex justify-between text-[10.5px] text-ink-3" aria-hidden>
        {axisIdx.map((i, k) => <span key={k}>{shortDay(rows[i].day)}</span>)}
      </div>
    </figure>
  );
}

function MixDonut({ cash, inkind, gp }: { cash: number; inkind: number; gp: number }) {
  const maskId = `mix-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const [active, setActive] = useState<number | null>(null);
  const parts = [
    { label: "Cash", value: cash, color: SERIES.lime },
    { label: "In-kind", value: inkind, color: SERIES.violet },
    { label: "General partners", value: gp, color: SERIES.pink },
  ];
  const total = parts.reduce((s, p) => s + p.value, 0);
  if (!total) {
    return <p className="border-y border-dashed border-line py-4 text-[13px] text-ink-3">The mix appears once the first deal is signed.</p>;
  }
  const pct = parts.map((p) => (p.value / total) * 100);
  return (
    <div className="grid gap-3">
      <div className="relative mx-auto aspect-square w-[min(100%,160px)]">
        <svg viewBox="0 0 124 124" className="block size-full" aria-hidden>
          <defs>
            <mask id={maskId}>
              <circle data-ring cx="62" cy="62" r="47" fill="none" stroke="white" strokeWidth="16" pathLength="100" strokeDasharray="100 0" transform="rotate(-90 62 62)" />
            </mask>
          </defs>
          <circle cx="62" cy="62" r="47" fill="none" stroke="var(--line)" strokeWidth="14" />
          <g mask={`url(#${maskId})`} transform="rotate(-90 62 62)">
            {parts.map((p, i) =>
              pct[i] > 0 ? (
                <circle
                  key={p.label}
                  cx="62" cy="62" r="47" fill="none" strokeWidth="14" pathLength="100"
                  stroke={p.color}
                  opacity={active !== null && active !== i ? 0.3 : 1}
                  style={{ transition: "opacity .2s" }}
                  strokeDasharray={`${Math.max(0, pct[i] - (pct.filter((x) => x > 0).length > 1 ? 1.2 : 0))} 100`}
                  strokeDashoffset={-pct.slice(0, i).reduce((s, v) => s + v, 0)}
                />
              ) : null,
            )}
          </g>
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <strong className="display num text-[20px] leading-none font-bold">{formatLakh(active === null ? total : parts[active].value)}</strong>
          <span className="mt-1 text-[11px] text-ink-3">{active === null ? "Signed" : parts[active].label}</span>
        </div>
      </div>
      <div className="grid gap-0.5">
        {parts.map((p, i) => (
          <button
            type="button"
            key={p.label}
            aria-pressed={active === i}
            onClick={() => setActive(active === i ? null : i)}
            className={cx("grid min-h-9 grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_42px] items-center gap-2 rounded-lg px-2 text-left text-[12px]", active === i ? "bg-sunken" : "hover:bg-sunken")}
          >
            <span className="flex items-center gap-1.5 truncate"><i className="size-2 shrink-0 rounded-full" style={{ background: p.color }} aria-hidden />{p.label}</span>
            <span className="h-1 overflow-hidden rounded-full bg-line" aria-hidden><i className="block h-full rounded-full" style={{ width: `${pct[i]}%`, background: p.color }} data-meter /></span>
            <strong className="num text-right">{Math.round(pct[i])}%</strong>
          </button>
        ))}
      </div>
    </div>
  );
}

/* ---------- dock ---------- */

function Dock({ view, onSelect }: { view: View; onSelect: (v: View) => void }) {
  const nav = useRef<HTMLDivElement>(null);
  const marker = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const box = nav.current, m = marker.current;
    if (!box || !m) return;
    const place = () => {
      const cur = box.querySelector<HTMLElement>('[aria-current="page"]');
      if (!cur) return;
      m.style.width = `${cur.offsetWidth}px`;
      m.style.transform = `translateX(${cur.offsetLeft}px)`;
      m.dataset.ready = "1";
    };
    const ro = new ResizeObserver(place);
    ro.observe(box);
    place();
    return () => ro.disconnect();
  }, [view]);
  return (
    <div ref={nav} role="tablist" aria-label="Dashboard views" className="relative grid w-full grid-cols-4 gap-0.5 rounded-xl border border-line bg-sunken p-1 sm:flex sm:w-auto">
      <span ref={marker} aria-hidden className="dock-marker pointer-events-none absolute top-0.5 bottom-0.5 left-0 rounded-lg bg-surface shadow-1" />
      {VIEWS.map(({ id, label, icon: Icon }) => (
        <button
          key={id}
          role="tab"
          aria-selected={view === id}
          aria-current={view === id ? "page" : undefined}
          onClick={() => onSelect(id)}
          className={cx(
            "press relative z-[1] inline-flex h-9 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-lg px-2 text-[13.5px] sm:px-3.5 font-medium whitespace-nowrap transition-colors duration-150 sm:flex-none",
            view === id ? "text-ink" : "text-ink-3 hover:text-ink",
          )}
        >
          <Icon className={cx("hidden size-4 sm:block", view === id && "text-signal-text")} aria-hidden />
          {label}
        </button>
      ))}
    </div>
  );
}

function PeriodSwitch({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  return (
    <div role="group" aria-label="Period" className="inline-flex rounded-xl border border-line bg-sunken p-1">
      {PERIODS.map((p) => (
        <button
          key={p.id}
          type="button"
          aria-pressed={value === p.id}
          onClick={() => onChange(p.id)}
          className={cx("press h-8 min-w-[60px] rounded-lg px-3 text-[13px] font-medium whitespace-nowrap", value === p.id ? "bg-surface text-ink shadow-1" : "text-ink-3 hover:text-ink")}
        >
          {p.label}
        </button>
      ))}
    </div>
  );
}

/* ---------- views ---------- */

function WeekStatus({ s }: { s: Dashboard["weeks"][number]["status"] }) {
  const map = {
    Met: { cls: "text-good-text", Icon: CircleCheck },
    Missed: { cls: "text-bad-text", Icon: CircleX },
    "In progress": { cls: "text-ink font-medium", Icon: CircleDot },
    Upcoming: { cls: "text-ink-3", Icon: CalendarRange },
  }[s];
  return <span className={cx("inline-flex items-center gap-1 whitespace-nowrap", map.cls)}><map.Icon className="size-3.5" aria-hidden />{s}</span>;
}

const LANES: { stage: string; color: string }[] = [
  { stage: "Proposal sent", color: "var(--cobalt)" },
  { stage: "Negotiation", color: "var(--cobalt)" },
  { stage: "Verbally agreed", color: "var(--good)" },
  { stage: "Agreement signed", color: "var(--good)" },
];

export function GlassyDashboard(p: GlassyDashboardProps) {
  const { data: d, today } = p;
  const [view, setView] = useState<View>("overview");
  const [period, setPeriod] = useState<number>(7);
  const [reduced, setReduced] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mq = matchMedia("(prefers-reduced-motion: reduce)");
    const upd = () => setReduced(mq.matches);
    // read the URL hash and motion setting after the first paint, so server and client render the same
    const first = requestAnimationFrame(() => {
      const fromHash = location.hash.slice(1) as View;
      if (VIEWS.some((v) => v.id === fromHash)) setView(fromHash);
      upd();
    });
    mq.addEventListener("change", upd);
    const onPop = () => {
      const h = location.hash.slice(1) as View;
      setView(VIEWS.some((v) => v.id === h) ? h : "overview");
    };
    addEventListener("popstate", onPop);
    return () => {
      cancelAnimationFrame(first);
      mq.removeEventListener("change", upd);
      removeEventListener("popstate", onPop);
    };
  }, []);

  const { contextSafe } = useGSAP({ scope: root });
  // contextSafe only wraps the handler; the ref is read when a tab is clicked, not during render
  // eslint-disable-next-line react-hooks/refs
  const select = contextSafe((next: View) => {
    if (next === view) return;
    if (location.hash !== `#${next}`) history.pushState(null, "", `#${next}`);
    if (reduced || !content.current) return setView(next);
    gsap.to(content.current, { opacity: 0, filter: "blur(6px)", duration: 0.12, ease: "power1.in", onComplete: () => setView(next) });
  });

  /* one authored moment: the view resolves out of a blur and its numbers run up once */
  useGSAP(
    () => {
      const layer = content.current;
      if (!layer) return;
      const counts = layer.querySelectorAll<HTMLElement>("[data-count]");
      const fmt = (el: HTMLElement, v: number) => (el.dataset.money ? formatINR(Math.round(v)) : Math.round(v).toLocaleString("en-IN"));
      gsap.set(layer, { clearProps: "opacity,filter" });
      if (reduced) return;
      const tl = gsap.timeline({ defaults: { ease: "expo.out" } });
      tl.fromTo(layer, { opacity: 0.4, filter: "blur(6px)" }, { opacity: 1, filter: "blur(0px)", duration: 0.4, clearProps: "opacity,filter" }, 0);
      const bars = layer.querySelectorAll("[data-bar]");
      if (bars.length) tl.from(bars, { scaleY: 0, transformOrigin: "50% 100%", stagger: 0.015, duration: 0.55, clearProps: "transform" }, 0.12);
      const lineEl = layer.querySelector("[data-line]");
      if (lineEl) tl.fromTo(lineEl, { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: 0.9, clearProps: "clipPath" }, 0.1);
      const ring = layer.querySelector("[data-ring]");
      if (ring) tl.fromTo(ring, { attr: { "stroke-dasharray": "0 100" } }, { attr: { "stroke-dasharray": "100 0" }, duration: 0.9 }, 0.12);
      const meters = layer.querySelectorAll("[data-meter]");
      if (meters.length) tl.from(meters, { scaleX: 0, transformOrigin: "0 50%", duration: 0.6, stagger: 0.05, clearProps: "transform" }, 0.15);
      counts.forEach((el, i) => {
        const target = Number(el.dataset.count);
        const c = { v: 0 };
        tl.to(c, { v: target, duration: 0.9, onUpdate: () => { el.textContent = fmt(el, c.v); } }, 0.08 + i * 0.02);
      });
    },
    { scope: content, dependencies: [view, reduced], revertOnUpdate: true },
  );

  const current = VIEWS.find((v) => v.id === view)!;
  const daily = period ? d.daily.slice(-period) : d.daily;
  const sponsorshipClosed = d.closed - d.generalPartnersClosed;
  const cashLow = d.cashShare !== null && d.cashShare < p.minCashShare;
  const currentWeek = d.weeks.find((w) => today >= w.starts && today <= w.ends);

  return (
    <div ref={root}>
      <header className="mb-4 flex flex-col gap-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <Dock view={view} onSelect={select} />
          <p className="text-[12px] text-ink-3 sm:text-right">{p.latestText}</p>
        </div>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-[30px] leading-[1.05] font-extrabold md:text-[34px]">{current.title}</h1>
            <p className="mt-0.5 text-[13px] text-ink-3">{current.sub}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {view === "overview" || view === "trend" ? <PeriodSwitch value={period} onChange={setPeriod} /> : null}
            {view === "trend" ? (
              <ExportButton
                onClick={() =>
                  downloadCsv("cubyc-weekly-closing.csv", [
                    ["Week", "Starts", "Ends", "Target (₹)", "Closed (₹)", "Cash target (₹)", "Cash closed (₹)", "Cumulative closed (₹)", "Cumulative target (₹)", "Status"],
                    ...d.weeks.map((w) => [w.n, w.starts, w.ends, w.target, w.closed, w.cashTarget, w.cashClosed, w.cumClosed, w.cumTarget, w.status]),
                  ])
                }
              />
            ) : null}
            {view === "team" ? (
              <ExportButton
                onClick={() =>
                  downloadCsv("cubyc-team-week.csv", [
                    ["Member", "Contacts held", "Calls (7 days)", "Proposals", "Closed (₹)", "Overdue follow-ups", "Days in (7)", "Started today"],
                    ...d.members.map((m) => [m.name, m.held, m.callsWeek, m.proposals, m.closed, m.overdue, m.daysPresentWeek, m.presentToday ? "Yes" : "No"]),
                  ])
                }
              />
            ) : null}
            {view === "deals" ? (
              <ExportButton
                onClick={() =>
                  downloadCsv("cubyc-deals-in-play.csv", [["Company", "Stage", "Amount (₹)", "Lead"], ...p.deals.map((x) => [x.name, x.stage, x.amount, x.lead ?? ""])])
                }
              />
            ) : null}
          </div>
        </div>
      </header>

      <div ref={content} key={view} className="min-w-0">
        {view === "overview" ? (
          <div className="grid gap-3 md:gap-4">
            <Panel title={`Closed against the ${formatLakh(d.goal)} goal`} sub="Sponsorship deals only; general partners are counted separately" className="!p-0">
              <div className="px-4 pb-4 md:px-5">
                <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
                  <p className="display num text-[40px] leading-none font-extrabold md:text-[52px]"><Counter value={sponsorshipClosed} money /></p>
                  <p className="flex gap-5 text-[12.5px] text-ink-3">
                    <span><b className="num text-ink">{(d.progressToGoal * 100).toFixed(1)}%</b> of goal</span>
                    <span><b className="num text-ink">{d.daysToFest}</b> days to the fest</span>
                  </p>
                </div>
                <GoalLine progress={d.progressToGoal} goal={d.goal} />
              </div>
              <dl className="grid grid-cols-2 border-t border-line md:grid-cols-4">
                <Figure label="Money raised" value={d.moneyRaised} sub={`TDS so far ${formatINR(d.tdsTotal)}`} />
                <Figure label="Pending pipeline" value={d.pending} warn={d.pending < p.pipelineTarget} sub={d.pending < p.pipelineTarget ? `Below ${formatLakh(p.pipelineTarget)} (3× weekly)` : `${d.inPlayCount} companies in play`} />
                <Figure label="Payment pending" value={d.paymentPending} sub="Agreed cash not yet received" />
                <Figure label="Cash closed" value={d.cashClosed} warn={cashLow} sub={d.cashShare === null ? "Cash share appears after a deal" : `Cash share ${Math.round(d.cashShare * 100)}% (min ${Math.round(p.minCashShare * 100)}%)`} />
              </dl>
              <dl className="grid grid-cols-3 border-t border-line text-[12px]">
                <div className="px-4 py-2.5 md:px-5"><dt className="text-ink-3">Deals signed</dt><dd className="num mt-0.5 text-[15px] font-semibold text-ink">{d.dealsSigned}</dd></div>
                <div className="border-l border-line px-4 py-2.5 md:px-5"><dt className="text-ink-3">In play</dt><dd className="num mt-0.5 text-[15px] font-semibold text-ink">{d.inPlayCount}</dd></div>
                <div className="border-l border-line px-4 py-2.5 md:px-5"><dt className="text-ink-3">Total quoted</dt><dd className="num mt-0.5 text-[15px] font-semibold text-ink">{formatLakh(d.totalQuoted)}</dd></div>
              </dl>
            </Panel>
            <Panel title="Season pipeline" sub="Every company this season, by the station its deal has reached">
              <LineMap reveal stops={pipelineStops(p.stageCounts)} />
            </Panel>
            <div className="grid gap-3 md:gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
              <Panel title="Updates per day" sub="Calls and other updates logged each day">
                <ActivityChart rows={daily} today={today} />
              </Panel>
              <Panel title="Deal mix" sub="Signed value by type">
                <MixDonut cash={d.cashClosed} inkind={d.inkindClosed} gp={d.generalPartnersClosed} />
              </Panel>
            </div>
            <div data-enter>{p.feed}</div>
          </div>
        ) : null}

        {view === "trend" ? (
          <div className="grid gap-3 md:gap-4">
            <Panel
              title="Cumulative closed vs target"
              sub={`${formatLakh(p.weeklyTarget)} a week, of which ${formatLakh(p.weeklyMinCash)} cash · dated by signing`}
              action={<Legend items={[{ label: "Closed", color: SERIES.lime }, { label: "Target", color: "var(--ink-3)", dashed: true }]} />}
            >
              <CumulativeChart rows={daily} today={today} />
            </Panel>
            <Panel title="Weekly closing" sub="A week is met only when both the closing and cash targets are reached">
              <div className="-mx-4 overflow-x-auto md:-mx-5">
                <table className="w-full min-w-[600px] text-[13px]">
                  <thead className="text-left text-[11.5px] text-ink-3">
                    <tr className="border-y border-line bg-sunken">
                      <th className="px-4 py-2 font-medium md:px-5">Week</th>
                      <th className="px-2 py-2 font-medium">Closed vs target</th>
                      <th className="px-2 py-2 text-right font-medium">Cash</th>
                      <th className="px-2 py-2 text-right font-medium">Cumulative</th>
                      <th className="px-4 py-2 font-medium md:px-5">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {d.weeks.map((w) => (
                      <tr key={w.n} className={cx("border-b border-line last:border-0", w === currentWeek && "bg-signal-soft")}>
                        <td className="px-4 py-2.5 whitespace-nowrap md:px-5">
                          <span className="font-medium">Week {w.n}</span>
                          <span className="block text-[11px] text-ink-3">{shortDay(w.starts)} – {shortDay(w.ends)}</span>
                        </td>
                        <td className="px-2 py-2.5">
                          <div className="h-2 w-full max-w-[200px] overflow-hidden rounded-full bg-line">
                            <span data-meter className="block h-full rounded-full" style={{ width: `${Math.min(100, (w.closed / Math.max(1, w.target)) * 100)}%`, background: SERIES.lime }} />
                          </div>
                          <span className="num text-[11px] text-ink-3">{formatLakh(w.closed)} / {formatLakh(w.target)}</span>
                        </td>
                        <td className="num px-2 py-2.5 text-right">{formatLakh(w.cashClosed)}</td>
                        <td className="num px-2 py-2.5 text-right">{formatLakh(w.cumClosed)}<span className="text-ink-3"> / {formatLakh(w.cumTarget)}</span></td>
                        <td className="px-4 py-2.5 md:px-5"><WeekStatus s={w.status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Panel>
            <Panel title="Daily summary" sub="Totals from logged calls and daily reports">
              <div className="-mx-4 max-h-[420px] overflow-auto md:-mx-5">
                <table className="w-full min-w-[820px] text-[12px]">
                  <thead className="sticky top-0 bg-sunken text-right text-[11px] text-ink-3">
                    <tr>
                      <th className="px-4 py-2 text-left font-medium md:px-5">Date</th>
                      {["Emails", "Follow-ups", "Replies", "Calls", "Meetings", "Updates", "Signed", "Closed", "Cumulative", "Target", "Behind", "Payments"].map((h) => (
                        <th key={h} className="px-2 py-2 font-medium">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {[...daily].reverse().map((r) => (
                      <tr key={r.day} className={cx("num border-b border-line text-right last:border-0", r.day === today && "bg-signal-soft")}>
                        <td className="px-4 py-1.5 text-left font-sans md:px-5">{shortDay(r.day, today)}</td>
                        <td className="px-2">{r.emails}</td>
                        <td className="px-2">{r.followups}</td>
                        <td className="px-2">{r.replies}</td>
                        <td className="px-2">{r.calls}</td>
                        <td className="px-2">{r.meetings}</td>
                        <td className="px-2">{r.updates}</td>
                        <td className="px-2">{r.dealsSigned}</td>
                        <td className="px-2">{r.closed ? formatLakh(r.closed) : ""}</td>
                        <td className="px-2">{formatLakh(r.cumClosed)}</td>
                        <td className="px-2 text-ink-3">{formatLakh(r.cumTarget)}</td>
                        <td className={cx("px-2", r.behind ? "text-bad-text" : "")}>{r.behind ? formatLakh(r.behind) : ""}</td>
                        <td className="px-2">{r.paymentsReceived ? formatLakh(r.paymentsReceived) : ""}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Panel>
          </div>
        ) : null}

        {view === "team" ? (
          <div className="grid gap-3 md:gap-4">
            <div className="grid grid-cols-2 gap-2 md:grid-cols-4" data-enter>
              <TeamStat label="Started work today" value={`${d.members.filter((m) => m.presentToday).length} / ${d.members.length}`} />
              <TeamStat label="Calls this week" value={d.members.reduce((s, m) => s + m.callsWeek, 0).toLocaleString("en-IN")} />
              <TeamStat label="Contacts held" value={d.members.reduce((s, m) => s + m.held, 0).toLocaleString("en-IN")} />
              <TeamStat label="Overdue follow-ups" value={d.members.reduce((s, m) => s + m.overdue, 0).toLocaleString("en-IN")} warn={d.members.some((m) => m.overdue > 0)} />
            </div>
            <Panel title="Members" sub="Last 7 days" action={<Link href="/attendance" className="text-[13px] font-medium text-signal-text underline underline-offset-4">Attendance</Link>}>
              {d.members.length === 0 ? (
                <p className="py-6 text-center text-[13px] text-ink-3">No team members yet. Add them in Admin → Team.</p>
              ) : (
                <div className="-mx-4 overflow-x-auto md:-mx-5">
                  <table className="w-full min-w-[620px] text-[13px]">
                    <thead className="text-left text-[11.5px] text-ink-3">
                      <tr className="border-y border-line bg-sunken">
                        <th className="px-4 py-2 font-medium md:px-5">Member</th>
                        <th className="px-2 py-2 text-right font-medium">Contacts</th>
                        <th className="px-2 py-2 text-right font-medium">Calls</th>
                        <th className="px-2 py-2 text-right font-medium">Proposals</th>
                        <th className="px-2 py-2 text-right font-medium">Closed</th>
                        <th className="px-2 py-2 text-right font-medium">Overdue</th>
                        <th className="px-4 py-2 text-right font-medium md:px-5">Days in</th>
                      </tr>
                    </thead>
                    <tbody>
                      {d.members.map((m) => (
                        <tr key={m.id} className="border-b border-line last:border-0">
                          <td className="px-4 py-2.5 md:px-5">
                            <span className="inline-flex items-center gap-2">
                              <span className={cx("inline-flex h-5 items-center rounded-full px-1.5 text-[10.5px] font-semibold", m.presentToday ? "bg-good-soft text-good-text" : "bg-sunken text-ink-3")}>
                                {m.presentToday ? "In today" : "Not in"}
                              </span>
                              {m.name}
                            </span>
                          </td>
                          <td className="num px-2 py-2.5 text-right">{m.held}</td>
                          <td className="num px-2 py-2.5 text-right">{m.callsWeek}</td>
                          <td className="num px-2 py-2.5 text-right">{m.proposals}</td>
                          <td className="num px-2 py-2.5 text-right">{m.closed ? formatLakh(m.closed) : "–"}</td>
                          <td className={cx("num px-2 py-2.5 text-right", m.overdue ? "font-semibold text-bad-text" : "")}>{m.overdue}</td>
                          <td className="num px-4 py-2.5 text-right md:px-5">{m.daysPresentWeek}/7</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Panel>
          </div>
        ) : null}

        {view === "deals" ? <DealLanes deals={p.deals} /> : null}
      </div>
    </div>
  );
}

/** The route to the goal: a line from zero to the goal with milestone stations; the closed part is drawn in green. */
function GoalLine({ progress, goal }: { progress: number; goal: number }) {
  const pct = Math.min(100, Math.max(0, progress * 100));
  const marks = [0, 25, 50, 75, 100];
  return (
    <div className="mt-6 mb-1" role="meter" aria-label="Progress to goal" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pct)}>
      <div className="relative h-7">
        <div className="absolute inset-x-[7px] top-1/2 h-[6px] -translate-y-1/2 overflow-hidden rounded-full bg-line">
          <span data-meter className="block h-full rounded-full bg-good" style={{ width: `${pct}%` }} />
        </div>
        {marks.map((m) => {
          const passed = pct >= m;
          const end = m === 100;
          return (
            <span
              key={m}
              aria-hidden
              className={cx("absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border-[4px]", end ? "size-[22px]" : "size-[14px]")}
              style={{ left: `calc(7px + (100% - 14px) * ${m / 100})`, borderColor: passed ? "var(--good)" : end ? "var(--ink)" : "var(--line-strong)", background: passed && !end ? "var(--good)" : "var(--surface)" }}
            />
          );
        })}
        <span
          aria-hidden
          className="absolute top-1/2 size-[18px] -translate-x-1/2 -translate-y-1/2 rounded-full border-[4px] border-signal bg-surface shadow-[0_0_0_3px_var(--surface)]"
          style={{ left: `calc(7px + (100% - 14px) * ${pct / 100})` }}
        />
      </div>
      <div className="relative mt-1.5 h-4 text-[11px] text-ink-3" aria-hidden>
        {marks.map((m) => (
          <span key={m} className={cx("num absolute -translate-x-1/2 whitespace-nowrap", m === 0 && "translate-x-0", m === 100 && "-translate-x-full font-semibold text-ink")} style={{ left: `${m}%` }}>
            {m === 0 ? "₹0" : formatLakh((goal * m) / 100)}
          </span>
        ))}
      </div>
    </div>
  );
}

function pipelineStops(c: Record<string, number>) {
  const n = (...st: string[]) => st.reduce((s, x) => s + (c[x] ?? 0), 0);
  return [
    { label: "Not contacted", stage: "Not contacted", count: n("Not contacted") },
    { label: "Outreach", stage: "Email sent", count: n("Email sent", "Follow-up 1", "Follow-up 2", "Follow-up 3") },
    { label: "Replied", stage: "Replied", count: n("Replied") },
    { label: "Meeting", stage: "Call or meeting scheduled", count: n("Call or meeting scheduled") },
    { label: "Proposal", stage: "Proposal sent", count: n("Proposal sent") },
    { label: "Negotiation", stage: "Negotiation", count: n("Negotiation") },
    { label: "Agreed", stage: "Verbally agreed", count: n("Verbally agreed") },
    { label: "Signed", stage: "Agreement signed", count: n("Agreement signed") },
    { label: "Paid", stage: "Payment received", count: n("Payment received"), sub: n("Declined", "Cold") ? `${n("Declined", "Cold")} off the line` : undefined },
  ];
}

function TeamStat({ label, value, warn }: { label: string; value: string; warn?: boolean }) {
  return (
    <div className="reveal rounded-xl border border-line bg-surface p-3.5 shadow-1">
      <p className="text-[12px] text-ink-2">{label}</p>
      <p className={cx("display num mt-1 text-[24px] font-bold", warn && "text-bad-text")}>{value}</p>
    </div>
  );
}

function DealLanes({ deals }: { deals: DealCard[] }) {
  const [only, setOnly] = useState<string>("all");
  const lanes = only === "all" ? LANES : LANES.filter((l) => l.stage === only);
  return (
    <Panel
      title="Pipeline board"
      sub="Open a card to see the company's timeline"
      action={
        <label className="inline-flex h-9 items-center gap-2 rounded-lg border border-line-strong bg-surface px-3 text-[13px]">
          <span className="text-ink-3">Show</span>
          <select value={only} onChange={(e) => setOnly(e.target.value)} className="h-8 bg-transparent font-semibold text-ink focus:outline-none" aria-label="Filter lanes">
            <option value="all">All stages</option>
            {LANES.map((l) => <option key={l.stage} value={l.stage}>{l.stage}</option>)}
          </select>
        </label>
      }
    >
      <div className={cx("grid gap-2.5", only === "all" ? "sm:grid-cols-2 xl:grid-cols-4" : "grid-cols-1")}>
        {lanes.map((l) => {
          const items = deals.filter((x) => x.stage === l.stage);
          const sum = items.reduce((s, x) => s + x.amount, 0);
          return (
            <section key={l.stage} aria-label={l.stage} className="min-w-0 rounded-xl border border-line bg-sunken p-2">
              <header className="flex items-center gap-2 px-1.5 pt-1 pb-2">
                <span className="station" data-fill={l.stage !== "Proposal sent" && l.stage !== "Verbally agreed" ? "" : undefined} style={{ "--st": l.color } as CSSProperties} aria-hidden />
                <h3 className="sign text-[12px]">{l.stage}</h3>
                <span className="num ml-auto text-[11px] text-ink-3">{items.length} · {formatLakh(sum)}</span>
              </header>
              <div className="grid max-h-[460px] gap-1.5 overflow-y-auto">
                {items.map((x) => (
                  <Link
                    key={x.id}
                    href={`/companies/${x.id}`}
                    data-enter
                    className="grid gap-1 rounded-lg border border-line bg-surface p-2.5 shadow-1 transition-[transform,border-color,box-shadow] duration-200 hover:-translate-y-0.5 hover:border-line-strong hover:shadow-2"
                  >
                    <strong className="truncate text-[13px] font-semibold">{x.name}</strong>
                    <span className="flex items-center justify-between gap-2 text-[11.5px] text-ink-3">
                      <span className="truncate">{x.lead ?? "No lead yet"}</span>
                      <span className="num shrink-0 text-ink-2">{x.amount ? formatLakh(x.amount) : "–"}</span>
                    </span>
                  </Link>
                ))}
                {items.length === 0 ? <p className="px-2 py-4 text-[12px] text-ink-3">Nothing here yet.</p> : null}
              </div>
            </section>
          );
        })}
      </div>
    </Panel>
  );
}

export default GlassyDashboard;

