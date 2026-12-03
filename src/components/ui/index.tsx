import Link from "next/link";
import type { ComponentProps, CSSProperties, ReactNode } from "react";
import { formatINR, formatLakh } from "@/lib/domain/money";

export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(" ");
}

type BtnVariant = "primary" | "secondary" | "ghost" | "danger";
const btn: Record<BtnVariant, string> = {
  primary: "bg-signal text-signal-ink font-semibold shadow-1 hover:brightness-[1.06] active:brightness-95",
  secondary: "bg-surface text-ink border border-line-strong shadow-1 hover:border-ink-3 hover:bg-sunken",
  ghost: "text-ink-2 hover:bg-sunken hover:text-ink",
  danger: "bg-surface text-bad-text border border-line-strong hover:border-bad hover:bg-bad-soft",
};
const btnBase =
  "inline-flex items-center justify-center gap-1.5 press rounded-lg px-3.5 h-11 md:h-9 text-[13.5px] font-medium disabled:opacity-50 disabled:pointer-events-none select-none whitespace-nowrap";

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
  "h-11 md:h-9 w-full rounded-lg border border-line-strong bg-surface px-3 text-ink placeholder:text-ink-3 shadow-[inset_0_1px_1px_rgba(11,20,48,0.04)] transition-[border-color,box-shadow] duration-150 hover:border-ink-3 focus:border-cobalt focus:shadow-[0_0_0_3px_var(--cobalt-soft)] focus:outline-none";
export const textareaCls =
  "min-h-24 w-full rounded-lg border border-line-strong bg-surface px-3 py-2 text-ink placeholder:text-ink-3 transition-[border-color,box-shadow] duration-150 hover:border-ink-3 focus:border-cobalt focus:shadow-[0_0_0_3px_var(--cobalt-soft)] focus:outline-none";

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
    <span className={cx("inline-flex items-center gap-1 rounded-md border px-1.5 py-px text-[12px] font-semibold leading-5 whitespace-nowrap", tones[tone], className)}>
      {children}
    </span>
  );
}

/* ---------- the line: stages as stations ---------- */

type Line = "grey" | "amber" | "cobalt" | "good" | "bad";
const LINE_INK: Record<Line, string> = {
  grey: "var(--grey-line)",
  amber: "var(--amber)",
  cobalt: "var(--cobalt)",
  good: "var(--good)",
  bad: "var(--bad)",
};
type Stop = { line: Line; fill?: boolean; branch?: boolean };
const STAGE_STOP: Record<string, Stop> = {
  "Not contacted": { line: "grey" },
  "Email sent": { line: "grey" },
  "Follow-up 1": { line: "grey" },
  "Follow-up 2": { line: "grey" },
  "Follow-up 3": { line: "grey" },
  Replied: { line: "amber" },
  "Call or meeting scheduled": { line: "amber", fill: true },
  "Proposal sent": { line: "cobalt" },
  Negotiation: { line: "cobalt", fill: true },
  "Verbally agreed": { line: "good" },
  "Agreement signed": { line: "good", fill: true },
  "Payment received": { line: "good", fill: true },
  Declined: { line: "bad", branch: true },
  Cold: { line: "grey", branch: true },
};

export function stageInk(stage: string) {
  return LINE_INK[(STAGE_STOP[stage] ?? { line: "grey" }).line];
}

/** A station dot in the stage's line colour. */
export function Station({ stage, className }: { stage: string; className?: string }) {
  const s = STAGE_STOP[stage] ?? { line: "grey" as Line };
  return (
    <span
      aria-hidden
      className={cx("station", className)}
      data-fill={s.fill ? "" : undefined}
      data-branch={s.branch ? "" : undefined}
      style={{ "--st": LINE_INK[s.line] } as CSSProperties}
    />
  );
}

/** A stage reads as a station on its line: dot plus signage. */
export function StageBadge({ stage }: { stage: string }) {
  const s = STAGE_STOP[stage];
  const quiet = !s || s.line === "grey";
  return (
    <span className={cx("inline-flex items-center gap-1.5 whitespace-nowrap", quiet ? "text-ink-3" : "text-ink")}>
      <Station stage={stage} />
      <span className="sign text-[11.5px] leading-none tracking-[0.06em]">{stage}</span>
    </span>
  );
}

/**
 * The route strip: the main line from first contact to payment, the current stage as an
 * interchange ring, passed stations filled. Declined and Cold show as a branch off the line.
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
  const main = stages.filter((s) => !STAGE_STOP[s]?.branch);
  const branched = STAGE_STOP[current]?.branch;
  const at = branched ? -1 : main.indexOf(current);
  return (
    <div className={cx("relative", animate && "route-animate", className)} role="img" aria-label={`Stage: ${current}${at >= 0 ? `, station ${at + 1} of ${main.length}` : ""}`}>
      <div className="relative flex h-6 items-center">
        <div className="route-track absolute inset-x-1.5 top-1/2 flex h-[6px] -translate-y-1/2 overflow-hidden rounded-full">
          {main.slice(0, -1).map((s, i) => (
            <span
              key={s}
              className="route-seg h-full flex-1"
              style={{ background: stageInk(main[i + 1]), opacity: at >= 0 && i < at ? 1 : 0.28 }}
            />
          ))}
        </div>
        <ol className="relative flex w-full items-center justify-between">
          {main.map((s, i) => {
            const here = i === at;
            const passed = at >= 0 && i < at;
            return (
              <li key={s} className="route-stop grid place-items-center" style={{ "--i": i } as CSSProperties} title={s}>
                <span
                  className={cx("block rounded-full border-[3px]", here ? "size-[18px] border-[4px]" : "size-[11px]")}
                  style={{
                    borderColor: stageInk(s),
                    opacity: here || passed ? 1 : 0.55,
                    background: passed ? stageInk(s) : "var(--surface)",
                    boxShadow: here ? `0 0 0 3px var(--surface), 0 0 0 4.5px ${stageInk(s)}` : undefined,
                  }}
                />
              </li>
            );
          })}
        </ol>
      </div>
      <div className="mt-1.5 flex items-center justify-between gap-2 text-[11.5px]">
        <span className={cx("sign text-ink-3", at === 0 && "invisible")}>{main[0]}</span>
        {branched ? (
          <span className="sign inline-flex items-center gap-1.5 text-bad-text"><Station stage={current} /> Off the line · {current}</span>
        ) : (
          <span className="sign text-ink">{current} <span className="num font-semibold text-ink-3">{at + 1}/{main.length}</span></span>
        )}
        <span className={cx("sign text-ink-3", at === main.length - 1 && "invisible")}>{main[main.length - 1]}</span>
      </div>
    </div>
  );
}

/**
 * A line map: stations in order with a count at each, the track coloured by each station's line.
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
      {/* phone: the line runs down the screen */}
      <ol className="relative flex flex-col sm:hidden">
        {stops.map((s, i) => {
          const st = STAGE_STOP[s.stage];
          const ink = stageInk(s.stage);
          const next = stops[i + 1];
          return (
            <li key={s.label} className="relative flex min-h-10 items-center gap-3">
              {next ? <span aria-hidden className="absolute top-1/2 left-[10px] h-full w-[5px]" style={{ background: stageInk(next.stage) }} /> : null}
              <span aria-hidden className="relative block size-[25px] shrink-0 rounded-full border-[5px] bg-surface" style={{ borderColor: ink, background: (st?.fill && s.count) || i === stops.length - 1 ? ink : undefined }} />
              <span className="sign min-w-0 flex-1 text-[12px] text-ink-2">{s.label}{s.sub ? <span className="ml-2 font-sans text-[11.5px] tracking-normal text-ink-3 normal-case">{s.sub}</span> : null}</span>
              <span className={cx("display num text-[22px] leading-none font-extrabold", s.count ? "text-ink" : "text-ink-3/60")}>{s.count}</span>
            </li>
          );
        })}
      </ol>
      <div className="relative hidden sm:block">
        <div aria-hidden className={cx("absolute top-[13px] flex h-[6px] overflow-hidden rounded-full", reveal ? "reveal-line" : "route-animate")} style={{ left: `calc(100% / ${stops.length * 2})`, right: `calc(100% / ${stops.length * 2})` }}>
          <div className="route-track flex h-full w-full">
            {stops.slice(1).map((s) => (
              <span key={s.label} className="h-full flex-1" style={{ background: stageInk(s.stage) }} />
            ))}
          </div>
        </div>
        <ol className="relative grid" style={{ gridTemplateColumns: `repeat(${stops.length}, minmax(0, 1fr))` }}>
          {stops.map((s, i) => {
            const st = STAGE_STOP[s.stage];
            const ink = stageInk(s.stage);
            return (
              <li key={s.label} className={cx("flex flex-col items-center text-center", reveal ? "reveal" : "route-animate")}>
                <span
                  className="route-stop block size-[32px] rounded-full border-[5px] bg-surface"
                  style={{ borderColor: ink, background: (st?.fill && s.count) || i === stops.length - 1 ? ink : undefined, "--i": i } as CSSProperties}
                  aria-hidden
                />
                <span className={cx("display num mt-1.5 text-[26px] leading-none font-extrabold", s.count ? "text-ink" : "text-ink-3/60")}>{s.count}</span>
                <span className="sign mt-1 text-[11px] leading-tight text-ink-2">{s.label}</span>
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
        <h2 className="sign text-[15px] tracking-[0.06em]">{title}</h2>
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
        <h1 className="text-[30px] leading-[1.05] font-extrabold md:text-[34px]">{title}</h1>
        {sub ? <p className="mt-1 text-[13.5px] text-ink-3">{sub}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-4 py-8 text-center">
      <span className="mb-3 flex items-center gap-1" aria-hidden>
        <span className="station" />
        <span className="h-[3px] w-8 rounded-full bg-line-strong" />
        <span className="station" />
      </span>
      <p className="text-sm font-semibold text-ink-2">{title}</p>
      {children ? <div className="mt-1 max-w-[52ch] text-[13px] text-ink-3">{children}</div> : null}
    </div>
  );
}

export function Notice({ tone = "warn", children }: { tone?: Tone; children: ReactNode }) {
  return <div className={cx("rounded-lg border px-3 py-2 text-[13px]", tones[tone])}>{children}</div>;
}
