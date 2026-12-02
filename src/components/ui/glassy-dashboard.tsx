"use client";

/*
  Glass dashboard for faculty and the team.
  Structure adapted from 21st.dev "glassy-dashboard": a frosted stage, a dock with a sliding
  indicator, a period switch, counters that run up once, and charts with hover/focus readouts.
  Everything here is real season data; nothing is sample content.
*/

import Link from "next/link";
import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { useGSAP } from "@gsap/react";
import { gsap } from "gsap";
import {
  ArrowDownToLine, CalendarRange, CircleCheck, CircleDot, CircleX, Columns3, Gauge, HandCoins, LayoutDashboard,
  TrendingUp, TriangleAlert, Users, Wallet,
} from "lucide-react";
import type { Dashboard } from "@/lib/domain/dashboard";
import { formatINR, formatLakh } from "@/lib/domain/money";
import { shortDay } from "@/lib/domain/ist";
import { cx } from "@/components/ui";

gsap.registerPlugin(useGSAP);

/* data series colours, validated (dataviz validator, dark, surface #17132a): all checks pass */
const SERIES = { lime: "#7fb01a", violet: "#8670ee", pink: "#e64a92" } as const;

export type DealCard = { id: string; name: string; stage: string; amount: number; lead: string | null; updated_at: string };

export type GlassyDashboardProps = {
  data: Dashboard;
  deals: DealCard[];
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
    <section data-enter className={cx("glass-panel min-w-0 rounded-[20px] p-4 md:p-5", className)}>
      <header className="mb-3 flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
        <div className="min-w-0">
          <h2 className="text-[15px] font-semibold">{title}</h2>
          {sub ? <p className="mt-0.5 text-[12px] text-ink-3">{sub}</p> : null}
        </div>
        {action}
      </header>
      {children}
    </section>
  );
}

function Metric({ label, icon, value, sub, warn, tone }: { label: string; icon: ReactNode; value: number; sub: string; warn?: boolean; tone?: "lime" }) {
  return (
    <article
      data-enter
      className={cx(
        "flex min-h-[116px] min-w-0 flex-col justify-between rounded-[16px] border p-3.5",
        tone === "lime" ? "border-navy/40 bg-navy text-navy-ink" : "glass-inner border-white/[0.07]",
      )}
    >
      <div className="flex items-center justify-between gap-2 text-[12px] font-medium">
        <span className={tone === "lime" ? "" : "text-ink-2"}>{label}</span>
        <span className={cx("grid size-7 place-items-center rounded-[9px]", tone === "lime" ? "bg-black/10" : "bg-white/[0.06] text-ink-2")} aria-hidden>{icon}</span>
      </div>
      <strong className="display num mt-1 block text-[22px] leading-tight font-bold md:text-[26px]"><Counter value={value} money /></strong>
      <p className={cx("flex items-center gap-1 text-[11.5px]", tone === "lime" ? "text-navy-ink/75" : warn ? "text-warn" : "text-ink-3")}>
        {warn ? <TriangleAlert className="size-3.5 shrink-0" aria-hidden /> : null}
        {sub}
      </p>
    </article>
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
    <button type="button" onClick={onClick} className="inline-flex h-10 items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.06] px-3.5 text-[12.5px] font-semibold text-ink hover:bg-white/[0.11]">
      <ArrowDownToLine className="size-4" aria-hidden />
      {label}
    </button>
  );
}

/* ---------- charts ---------- */

function ActivityChart({ rows, today }: { rows: Dashboard["daily"]; today: string }) {
  const [active, setActive] = useState<number | null>(null);
  if (!rows.length || rows.every((r) => r.updates === 0)) {
    return <p className="grid h-[180px] place-items-center rounded-xl bg-white/[0.03] text-center text-[13px] text-ink-3">No calls or updates logged in this period yet.</p>;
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
              className={cx("flex h-full min-w-0 flex-col items-center justify-end rounded-md pt-1", active === i && "bg-white/[0.05]")}
            >
              <span className="flex w-[min(70%,26px)] flex-col gap-[2px]" style={{ height: `${(r.updates / max) * 100}%` }} data-bar>
                {other > 0 ? <i className="block rounded-t-[4px]" style={{ flexGrow: other, background: SERIES.violet, minHeight: 2 }} /> : null}
                {r.calls > 0 ? <i className={cx("block", other > 0 ? "" : "rounded-t-[4px]")} style={{ flexGrow: r.calls, background: SERIES.lime, minHeight: 2 }} /> : null}
              </span>
            </button>
          );
        })}
      </div>
      <div className="mt-1.5 grid gap-[3px] border-t border-white/10 pt-1.5 text-[10.5px] text-ink-3" style={{ gridTemplateColumns: `repeat(${rows.length}, minmax(0,1fr))` }} aria-hidden>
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
  const fillId = `cum-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const [active, setActive] = useState<number | null>(null);
  if (rows.length < 2) {
    return <p className="grid h-[220px] place-items-center rounded-xl bg-white/[0.03] text-[13px] text-ink-3">The trend appears after two days of data.</p>;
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
            <defs>
              <linearGradient id={fillId} x1="0" x2="0" y1="0" y2="1">
                <stop offset="0" stopColor={SERIES.lime} stopOpacity=".28" />
                <stop offset="1" stopColor={SERIES.lime} stopOpacity="0" />
              </linearGradient>
            </defs>
            {ticks.map((t, i) => <line key={t} x1="0" x2={W} y1={(H * i) / 4} y2={(H * i) / 4} stroke="rgba(255,255,255,.08)" strokeDasharray="3 4" vectorEffect="non-scaling-stroke" />)}
            <g data-line>
              <path d={`${line} L ${W} ${H} L 0 ${H} Z`} fill={`url(#${fillId})`} />
              <path d={curve(target)} fill="none" stroke="var(--ink-3)" strokeWidth="1.5" strokeDasharray="5 4" vectorEffect="non-scaling-stroke" />
              <path d={line} fill="none" stroke={SERIES.lime} strokeWidth="2.5" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
            </g>
            {active !== null ? (
              <g>
                <line x1={closed[active][0]} x2={closed[active][0]} y1="0" y2={H} stroke="rgba(255,255,255,.3)" strokeDasharray="2 4" vectorEffect="non-scaling-stroke" />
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
              className="pointer-events-none absolute top-1 grid min-w-[150px] -translate-x-1/2 gap-0.5 rounded-[10px] border border-white/10 bg-raised/95 px-2.5 py-2 text-[11.5px] shadow-[0_8px_24px_-8px_rgba(0,0,0,.6)]"
              style={{ left: `clamp(78px, ${(active! / (rows.length - 1)) * 100}%, calc(100% - 78px))` }}
            >
              <strong>{shortDay(a.day, today)}</strong>
              <span className="flex justify-between gap-3">Closed <b className="num">{formatLakh(a.cumClosed)}</b></span>
              <span className="flex justify-between gap-3 text-ink-2">Target <b className="num">{formatLakh(a.cumTarget)}</b></span>
              {a.behind ? <span className="flex justify-between gap-3 text-bad">Behind <b className="num">{formatLakh(a.behind)}</b></span> : null}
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
    return <p className="grid h-[200px] place-items-center rounded-xl bg-white/[0.03] px-4 text-center text-[13px] text-ink-3">The mix appears once the first deal is signed.</p>;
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
          <circle cx="62" cy="62" r="47" fill="none" stroke="rgba(255,255,255,.07)" strokeWidth="14" />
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
            className={cx("grid min-h-9 grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_42px] items-center gap-2 rounded-lg px-2 text-left text-[12px]", active === i ? "bg-white/[0.07]" : "hover:bg-white/[0.04]")}
          >
            <span className="flex items-center gap-1.5 truncate"><i className="size-2 shrink-0 rounded-full" style={{ background: p.color }} aria-hidden />{p.label}</span>
            <span className="h-1 overflow-hidden rounded-full bg-white/[0.07]" aria-hidden><i className="block h-full rounded-full" style={{ width: `${pct[i]}%`, background: p.color }} data-meter /></span>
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
    <div ref={nav} role="tablist" aria-label="Dashboard views" className="glass-rail relative flex w-full gap-1 overflow-x-auto rounded-full p-1 sm:w-auto">
      <span ref={marker} aria-hidden className="dock-marker pointer-events-none absolute top-1 bottom-1 left-0 rounded-full bg-navy shadow-[0_6px_18px_-8px_rgba(198,255,61,.6)]" />
      {VIEWS.map(({ id, label, icon: Icon }) => (
        <button
          key={id}
          role="tab"
          aria-selected={view === id}
          aria-current={view === id ? "page" : undefined}
          onClick={() => onSelect(id)}
          className={cx(
            "relative z-[1] inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full px-3.5 text-[13px] font-semibold whitespace-nowrap transition-colors duration-200 sm:flex-none",
            view === id ? "text-navy-ink" : "text-ink-2 hover:text-ink",
          )}
        >
          <Icon className="size-4" aria-hidden />
          {label}
        </button>
      ))}
    </div>
  );
}

function PeriodSwitch({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  return (
    <div role="group" aria-label="Period" className="glass-rail inline-flex rounded-full p-1">
      {PERIODS.map((p) => (
        <button
          key={p.id}
          type="button"
          aria-pressed={value === p.id}
          onClick={() => onChange(p.id)}
          className={cx("h-8 min-w-[64px] rounded-full px-3 text-[12px] font-semibold whitespace-nowrap", value === p.id ? "bg-ink text-paper" : "text-ink-2 hover:text-ink")}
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
    Met: { cls: "text-good", Icon: CircleCheck },
    Missed: { cls: "text-bad", Icon: CircleX },
    "In progress": { cls: "text-ink font-medium", Icon: CircleDot },
    Upcoming: { cls: "text-ink-3", Icon: CalendarRange },
  }[s];
  return <span className={cx("inline-flex items-center gap-1 whitespace-nowrap", map.cls)}><map.Icon className="size-3.5" aria-hidden />{s}</span>;
}

const LANES: { stage: string; color: string }[] = [
  { stage: "Proposal sent", color: SERIES.violet },
  { stage: "Negotiation", color: SERIES.pink },
  { stage: "Verbally agreed", color: "#ffb547" },
  { stage: "Agreement signed", color: SERIES.lime },
];

export function GlassyDashboard(p: GlassyDashboardProps) {
  const { data: d, today } = p;
  const [view, setView] = useState<View>("overview");
  const [period, setPeriod] = useState<number>(7);
  const [reduced, setReduced] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fromHash = location.hash.slice(1) as View;
    if (VIEWS.some((v) => v.id === fromHash)) setView(fromHash);
    const mq = matchMedia("(prefers-reduced-motion: reduce)");
    const upd = () => setReduced(mq.matches);
    upd();
    mq.addEventListener("change", upd);
    const onPop = () => {
      const h = location.hash.slice(1) as View;
      setView(VIEWS.some((v) => v.id === h) ? h : "overview");
    };
    addEventListener("popstate", onPop);
    return () => {
      mq.removeEventListener("change", upd);
      removeEventListener("popstate", onPop);
    };
  }, []);

  const { contextSafe } = useGSAP({ scope: root });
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
      tl.from(layer.querySelectorAll("[data-enter]"), { y: 14, opacity: 0, stagger: 0.04, duration: 0.6, clearProps: "transform,opacity" }, 0.03);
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
    <div ref={root} className="glass-stage rounded-[28px] p-3 sm:p-5 md:p-7">
      <header className="mb-5 flex flex-col gap-4 md:mb-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <Dock view={view} onSelect={select} />
          <p className="text-[12px] text-ink-3 sm:text-right">{p.latestText}</p>
        </div>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-[28px] leading-[1.05] font-bold md:text-[40px]">{current.title}</h1>
            <p className="mt-1.5 text-[13px] text-ink-2">{current.sub}</p>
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
            <div className="grid gap-3 md:gap-4 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
              <Panel title={`Closed against the ${formatLakh(d.goal)} goal`} sub="Sponsorship deals only; general partners are counted separately">
                <p className="display num text-[38px] leading-none font-extrabold tracking-[-0.03em] md:text-[56px]"><Counter value={sponsorshipClosed} money /></p>
                <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-white/[0.07]" role="meter" aria-label="Progress to goal" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(d.progressToGoal * 100)}>
                  <span data-meter className="block h-full rounded-full bg-navy" style={{ width: `${Math.min(100, d.progressToGoal * 100)}%` }} />
                </div>
                <div className="mt-2 flex flex-wrap justify-between gap-2 text-[12px] text-ink-3">
                  <span><b className="num text-ink">{(d.progressToGoal * 100).toFixed(1)}%</b> of goal</span>
                  <span><b className="num text-ink">{d.daysToFest}</b> days to the fest</span>
                </div>
                <div className="glass-inner mt-4 grid grid-cols-3 divide-x divide-white/[0.08] rounded-[14px] py-2.5 text-[11px]">
                  <div className="px-3"><span className="text-ink-3">Deals signed</span><strong className="num mt-0.5 block text-[14px] text-ink">{d.dealsSigned}</strong></div>
                  <div className="px-3"><span className="text-ink-3">In play</span><strong className="num mt-0.5 block text-[14px] text-ink">{d.inPlayCount}</strong></div>
                  <div className="px-3"><span className="text-ink-3">Total quoted</span><strong className="num mt-0.5 block text-[14px] text-ink">{formatLakh(d.totalQuoted)}</strong></div>
                </div>
              </Panel>
              <div className="glass-inner grid grid-cols-2 gap-2 rounded-[20px] p-2" data-enter>
                <Metric tone="lime" label="Money raised" icon={<Wallet className="size-3.5" />} value={d.moneyRaised} sub={`TDS so far ${formatINR(d.tdsTotal)}`} />
                <Metric label="Pending pipeline" icon={<Gauge className="size-3.5" />} value={d.pending} warn={d.pending < p.pipelineTarget} sub={d.pending < p.pipelineTarget ? `Below ${formatLakh(p.pipelineTarget)} (3× weekly)` : `${d.inPlayCount} companies in play`} />
                <Metric label="Payment pending" icon={<HandCoins className="size-3.5" />} value={d.paymentPending} sub="Agreed cash not yet received" />
                <Metric label="Cash closed" icon={<Wallet className="size-3.5" />} value={d.cashClosed} warn={cashLow} sub={d.cashShare === null ? "Cash share appears after a deal" : `Cash share ${Math.round(d.cashShare * 100)}% (min ${Math.round(p.minCashShare * 100)}%)`} />
              </div>
            </div>
            <div className="grid gap-3 md:gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
              <Panel title="Team activity" sub="Calls and other updates logged each day">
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
                    <tr className="border-y border-white/[0.08] bg-white/[0.03]">
                      <th className="px-4 py-2 font-medium md:px-5">Week</th>
                      <th className="px-2 py-2 font-medium">Closed vs target</th>
                      <th className="px-2 py-2 text-right font-medium">Cash</th>
                      <th className="px-2 py-2 text-right font-medium">Cumulative</th>
                      <th className="px-4 py-2 font-medium md:px-5">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {d.weeks.map((w) => (
                      <tr key={w.n} className={cx("border-b border-white/[0.06] last:border-0", w === currentWeek && "bg-navy-soft")}>
                        <td className="px-4 py-2.5 whitespace-nowrap md:px-5">
                          <span className="font-medium">Week {w.n}</span>
                          <span className="block text-[11px] text-ink-3">{shortDay(w.starts)} – {shortDay(w.ends)}</span>
                        </td>
                        <td className="px-2 py-2.5">
                          <div className="h-2 w-full max-w-[200px] overflow-hidden rounded-full bg-white/[0.07]">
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
                  <thead className="sticky top-0 bg-raised text-right text-[11px] text-ink-3">
                    <tr>
                      <th className="px-4 py-2 text-left font-medium md:px-5">Date</th>
                      {["Emails", "Follow-ups", "Replies", "Calls", "Meetings", "Updates", "Signed", "Closed", "Cumulative", "Target", "Behind", "Payments"].map((h) => (
                        <th key={h} className="px-2 py-2 font-medium">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {[...daily].reverse().map((r) => (
                      <tr key={r.day} className={cx("num border-b border-white/[0.06] text-right last:border-0", r.day === today && "bg-navy-soft")}>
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
                        <td className={cx("px-2", r.behind ? "text-bad" : "")}>{r.behind ? formatLakh(r.behind) : ""}</td>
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
            <Panel title="Members" sub="Last 7 days" action={<Link href="/attendance" className="text-[13px] font-medium text-navy underline underline-offset-4">Attendance</Link>}>
              {d.members.length === 0 ? (
                <p className="py-6 text-center text-[13px] text-ink-3">No team members yet. Add them in Admin → Team.</p>
              ) : (
                <div className="-mx-4 overflow-x-auto md:-mx-5">
                  <table className="w-full min-w-[620px] text-[13px]">
                    <thead className="text-left text-[11.5px] text-ink-3">
                      <tr className="border-y border-white/[0.08] bg-white/[0.03]">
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
                        <tr key={m.id} className="border-b border-white/[0.06] last:border-0">
                          <td className="px-4 py-2.5 md:px-5">
                            <span className="inline-flex items-center gap-2">
                              <span className={cx("inline-flex h-5 items-center rounded-full px-1.5 text-[10.5px] font-semibold", m.presentToday ? "bg-good-soft text-good" : "bg-white/[0.06] text-ink-3")}>
                                {m.presentToday ? "In today" : "Not in"}
                              </span>
                              {m.name}
                            </span>
                          </td>
                          <td className="num px-2 py-2.5 text-right">{m.held}</td>
                          <td className="num px-2 py-2.5 text-right">{m.callsWeek}</td>
                          <td className="num px-2 py-2.5 text-right">{m.proposals}</td>
                          <td className="num px-2 py-2.5 text-right">{m.closed ? formatLakh(m.closed) : "–"}</td>
                          <td className={cx("num px-2 py-2.5 text-right", m.overdue ? "font-semibold text-bad" : "")}>{m.overdue}</td>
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

function TeamStat({ label, value, warn }: { label: string; value: string; warn?: boolean }) {
  return (
    <div className="glass-inner rounded-[16px] border border-white/[0.07] p-3.5">
      <p className="text-[12px] text-ink-2">{label}</p>
      <p className={cx("display num mt-1 text-[24px] font-bold", warn && "text-bad")}>{value}</p>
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
        <label className="glass-rail inline-flex h-10 items-center gap-2 rounded-full px-3 text-[12.5px]">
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
            <section key={l.stage} aria-label={l.stage} className="glass-inner min-w-0 rounded-[16px] p-2">
              <header className="flex items-center gap-2 px-1.5 pt-1 pb-2">
                <i className="size-2 rounded-full" style={{ background: l.color }} aria-hidden />
                <h3 className="text-[12.5px] font-semibold">{l.stage}</h3>
                <span className="num ml-auto text-[11px] text-ink-3">{items.length} · {formatLakh(sum)}</span>
              </header>
              <div className="grid max-h-[460px] gap-1.5 overflow-y-auto">
                {items.map((x) => (
                  <Link
                    key={x.id}
                    href={`/companies/${x.id}`}
                    data-enter
                    className="grid gap-1 rounded-[12px] border border-white/[0.07] bg-surface/70 p-2.5 transition-colors hover:bg-raised"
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

