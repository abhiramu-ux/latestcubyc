import Link from "next/link";
import type { ComponentProps, CSSProperties, ReactNode } from "react";
import { Navigation2 } from "lucide-react";
import { formatINR, formatLakh } from "@/lib/domain/money";
import { orbitFor, STAGE_HUE, type StageGroup } from "@/lib/space/orbit";

export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(" ");
}

type BtnVariant = "primary" | "secondary" | "ghost" | "danger";
/* primary is the gold console key: chamfered, uppercase signage. Everything else stays quiet and square. */
const btn: Record<BtnVariant, string> = {
  primary:
    "chamfer-sm [--edge:var(--signal)] [--fill:var(--signal)] hover:[--fill:var(--champagne)] hover:[--edge:var(--champagne)] text-signal-ink font-display font-bold uppercase tracking-[0.1em] text-[13px]",
  secondary: "rounded-[4px] bg-surface text-ink border border-line-strong hover:border-signal hover:bg-raised",
  ghost: "rounded-[4px] text-ink-2 hover:bg-raised hover:text-ink",
  danger: "rounded-[4px] bg-surface text-bad-text border border-line-strong hover:border-bad hover:bg-bad-soft",
};
const btnBase =
  "inline-flex items-center justify-center gap-1.5 press px-3.5 h-11 md:h-9 text-[13.5px] font-medium disabled:opacity-50 disabled:pointer-events-none select-none whitespace-nowrap";

export function Button({
  variant = "secondary",
  className,
  ...p
}: ComponentProps<"button"> & { variant?: BtnVariant }) {
  return <button className={cx(btnBase, btn[variant], className)} {...p} />;
}

export function ButtonLink({
  variant = "secondary",
  className,
  ...p
}: ComponentProps<typeof Link> & { variant?: BtnVariant }) {
  return <Link className={cx(btnBase, btn[variant], className)} {...p} />;
}

export function Field({
  label,
  hint,
  error,
  children,
  className,
}: {
  label: string;
  hint?: ReactNode;
  error?: string | null;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={cx("flex flex-col gap-1.5", className)}>
      <span className="text-[13px] font-semibold text-ink-2">{label}</span>
      {children}
      {error ? <span className="text-[13px] font-medium text-bad-text">{error}</span> : hint ? <span className="text-[13px] text-ink-3">{hint}</span> : null}
    </label>
  );
}

export const inputCls =
  "h-11 md:h-9 w-full rounded-[4px] border border-line-strong bg-sunken px-3 text-ink placeholder:text-ink-3 transition-[border-color,box-shadow,background-color] duration-150 hover:border-ink-3 focus:border-signal focus:bg-surface focus:shadow-[0_0_0_3px_var(--signal-soft)] focus:outline-none";
export const textareaCls =
  "min-h-24 w-full rounded-[4px] border border-line-strong bg-sunken px-3 py-2 text-ink placeholder:text-ink-3 transition-[border-color,box-shadow,background-color] duration-150 hover:border-ink-3 focus:border-signal focus:bg-surface focus:shadow-[0_0_0_3px_var(--signal-soft)] focus:outline-none";

export function Input(p: ComponentProps<"input">) {
  return <input {...p} className={cx(inputCls, p.className)} />;
}
export function Textarea(p: ComponentProps<"textarea">) {
  return <textarea {...p} className={cx(textareaCls, p.className)} />;
}
export function Select({ className, ...p }: ComponentProps<"select">) {
  return <select {...p} className={cx(inputCls, "pr-8", className)} />;
}

type Tone = "neutral" | "signal" | "amber" | "cobalt" | "good" | "warn" | "bad";
const tones: Record<Tone, string> = {
  neutral: "bg-sunken text-ink-2 border-line",
  signal: "bg-signal-soft text-signal-text border-transparent",
  amber: "bg-amber-soft text-amber-text border-transparent",
  cobalt: "bg-cobalt-soft text-cobalt-text border-transparent",
  good: "bg-good-soft text-good-text border-transparent",
  warn: "bg-warn-soft text-warn-text border-transparent",
  bad: "bg-bad-soft text-bad-text border-transparent",
};

export function Badge({ tone = "neutral", children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  return (
    <span className={cx("inline-flex items-center gap-1 rounded-[3px] border px-1.5 py-px text-[12px] font-semibold leading-5 whitespace-nowrap", tones[tone], className)}>
      {children}
    </span>
  );
}

/* ---------- stages: hexagon pips on a trajectory ---------- */

const LOST = new Set<StageGroup>(["lost", "cold"]);

export function stageInk(stage: string) {
  return STAGE_HUE[orbitFor(stage)];
}

/** A stage pip: a small hexagon (the cube's silhouette) in the stage group's hue. */
export function Station({ stage, className }: { stage: string; className?: string }) {
  const g = orbitFor(stage);
  return (
    <span
      aria-hidden
      className={cx("station", className)}
      data-branch={LOST.has(g) ? "" : undefined}
      style={{ "--st": STAGE_HUE[g] } as CSSProperties}
    />
  );
}

/** A stage reads as pip plus HUD signage. */
export function StageBadge({ stage }: { stage: string }) {
  const g = orbitFor(stage);
  const quiet = g === "out" || g === "cold";
  return (
    <span className={cx("inline-flex items-center gap-1.5 whitespace-nowrap", quiet ? "text-ink-3" : "text-ink")}>
      <Station stage={stage} />
      <span className="sign text-[11px] leading-none tracking-[0.1em]">{stage}</span>
    </span>
  );
}

const DASH = "repeating-linear-gradient(90deg, var(--line-strong) 0 6px, transparent 6px 11px)";

/**
 * The trajectory: the deal's flight path from first contact to payment. Flown segments are solid in
 * their stage hue, the rest dashed; the current stage carries the gold craft. Declined and Cold leave
 * the path.
 */
export function RouteStrip({
  stages,
  current,
  className,
  animate = true,
}: {
  stages: string[];
  current: string;
  className?: string;
  animate?: boolean;
}) {
  const main = stages.filter((s) => !LOST.has(orbitFor(s)));
  const branched = LOST.has(orbitFor(current));
  const at = branched ? -1 : main.indexOf(current);
  return (
    <div className={cx("relative", animate && "route-animate", className)} role="img" aria-label={`Stage: ${current}${at >= 0 ? `, station ${at + 1} of ${main.length}` : ""}`}>
      <div className="relative flex h-7 items-center">
        <div className="route-track absolute inset-x-1 top-1/2 flex h-[2px] -translate-y-1/2">
          {main.slice(0, -1).map((s, i) => (
            <span
              key={s}
              className="route-seg h-full flex-1"
              style={at >= 0 && i < at ? { background: stageInk(main[i + 1]) } : { backgroundImage: DASH }}
            />
          ))}
        </div>
        <ol className="relative flex w-full items-center justify-between">
          {main.map((s, i) => {
            const here = i === at;
            const passed = at >= 0 && i < at;
            return (
              <li key={s} className="route-stop grid size-5 place-items-center" style={{ "--i": i } as CSSProperties} title={s}>
                {here ? (
                  <span className="grid size-6 place-items-center text-signal" style={{ filter: "drop-shadow(0 0 6px var(--signal-soft))" }}>
                    <Navigation2 className="size-5 rotate-90 fill-current" strokeWidth={1.5} aria-hidden />
                  </span>
                ) : (
                  <span
                    className="hex block h-[11px] w-[10px]"
                    style={{ background: passed ? stageInk(s) : "var(--line-strong)", opacity: passed ? 1 : 0.9 }}
                  />
                )}
              </li>
            );
          })}
        </ol>
      </div>
      <div className="mt-1 flex items-center justify-between gap-2 text-[11px]">
        <span className={cx("sign text-ink-3", at === 0 && "invisible")}>{main[0]}</span>
        {branched ? (
          <span className="sign inline-flex items-center gap-1.5 text-bad-text"><Station stage={current} /> Off the line · {current}</span>
        ) : (
          <span className="sign text-signal-text">{current} <span className="num font-semibold text-ink-3">{at + 1}/{main.length}</span></span>
        )}
        <span className={cx("sign text-ink-3", at === main.length - 1 && "invisible")}>{main[main.length - 1]}</span>
      </div>
    </div>
  );
}

/**
 * Telemetry: stage groups in order with a count at each, tied by a dashed track.
 * Used for "your contacts on the line" and the season pipeline.
 */
export function LineMap({
  stops,
  className,
  reveal,
}: {
  stops: { label: string; stage: string; count: number; sub?: ReactNode }[];
  className?: string;
  reveal?: boolean;
}) {
  return (
    <div className={className}>
      {/* phone: the track runs down the screen */}
      <ol className="relative flex flex-col sm:hidden">
        <span aria-hidden className="absolute top-5 bottom-5 left-[9px] w-[2px]" style={{ backgroundImage: "repeating-linear-gradient(180deg, var(--line-strong) 0 6px, transparent 6px 11px)" }} />
        {stops.map((s) => {
          const ink = stageInk(s.stage);
          return (
            <li key={s.label} className="relative flex min-h-10 items-center gap-3">
              <span aria-hidden className="hex relative block h-[21px] w-[20px] shrink-0" style={{ background: s.count ? ink : "var(--line-strong)" }} />
              <span className="sign min-w-0 flex-1 text-[11.5px] text-ink-2">{s.label}{s.sub ? <span className="ml-2 font-sans text-[11.5px] tracking-normal text-ink-3 normal-case">{s.sub}</span> : null}</span>
              <span className={cx("display num text-[22px] leading-none font-bold", s.count ? "text-ink" : "text-ink-3")}>{s.count}</span>
            </li>
          );
        })}
      </ol>
      <div className="relative hidden sm:block">
        <div aria-hidden className={cx("absolute top-[10px] h-[2px]", reveal ? "reveal-line" : "route-animate")} style={{ left: `calc(100% / ${stops.length * 2})`, right: `calc(100% / ${stops.length * 2})` }}>
          <div className="route-track h-full w-full" style={{ backgroundImage: DASH }} />
        </div>
        <ol className="relative grid" style={{ gridTemplateColumns: `repeat(${stops.length}, minmax(0, 1fr))` }}>
          {stops.map((s, i) => {
            const ink = stageInk(s.stage);
            return (
              <li key={s.label} className={cx("flex flex-col items-center text-center", reveal ? "reveal" : "route-animate")}>
                <span
                  className="route-stop hex block h-[22px] w-[20px]"
                  style={{ background: s.count ? ink : "var(--line-strong)", "--i": i } as CSSProperties}
                  aria-hidden
                />
                <span className={cx("display num mt-2 text-[28px] leading-none font-bold", s.count ? "text-ink" : "text-ink-3")}>{s.count}</span>
                <span className="sign mt-1.5 text-[10.5px] leading-tight text-ink-2">{s.label}</span>
                {s.sub ? <span className="mt-0.5 text-[11.5px] text-ink-3">{s.sub}</span> : null}
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}

export function Money({ value, short, className }: { value: number | null | undefined; short?: boolean; className?: string }) {
  if (value === null || value === undefined) return <span className={cx("num text-ink-3", className)}>–</span>;
  return <span className={cx("num", className)}>{short ? formatLakh(value) : formatINR(value)}</span>;
}

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <section className={cx("panel", className)}>{children}</section>;
}

export function SectionHead({ title, action, sub }: { title: string; action?: ReactNode; sub?: ReactNode }) {
  return (
    <div className="flex items-end justify-between gap-3 border-b border-line px-4 pt-3.5 pb-3">
      <div>
        <h2 className="sign text-[13px] tracking-[0.16em] text-ink">{title}</h2>
        {sub ? <p className="mt-0.5 text-[13px] text-ink-3">{sub}</p> : null}
      </div>
      {action}
    </div>
  );
}

export function PageHead({ title, sub, actions }: { title: string; sub?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-[30px] leading-[1.02] font-bold tracking-[0.01em] md:text-[38px]">{title}</h1>
        {sub ? <p className="mt-1 text-[13.5px] text-ink-3">{sub}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-4 py-8 text-center">
      <span className="mb-3 grid h-[30px] w-[26px] place-items-center bg-line-strong hex" aria-hidden>
        <span className="hex block h-[26px] w-[22.5px] bg-surface" />
      </span>
      <p className="text-sm font-semibold text-ink-2">{title}</p>
      {children ? <div className="mt-1 max-w-[52ch] text-[13px] text-ink-3">{children}</div> : null}
    </div>
  );
}

export function Notice({ tone = "warn", children }: { tone?: Tone; children: ReactNode }) {
  return <div className={cx("rounded-[4px] border px-3 py-2 text-[13px]", tones[tone])}>{children}</div>;
}
