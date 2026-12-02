import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { formatINR, formatLakh } from "@/lib/domain/money";

export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(" ");
}

type BtnVariant = "primary" | "secondary" | "ghost" | "danger";
const btn: Record<BtnVariant, string> = {
  primary: "bg-navy text-navy-ink hover:brightness-110 active:brightness-95",
  secondary: "bg-surface text-ink border border-line-strong hover:bg-sunken",
  ghost: "text-ink-2 hover:bg-sunken hover:text-ink",
  danger: "bg-surface text-bad border border-line-strong hover:bg-bad-soft",
};
const btnBase =
  "inline-flex items-center justify-center gap-1.5 rounded-md px-3.5 h-10 md:h-9 text-sm font-medium transition-[background-color,filter] duration-150 disabled:opacity-50 disabled:pointer-events-none select-none whitespace-nowrap";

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
    <label className={cx("flex flex-col gap-1", className)}>
      <span className="text-[13px] font-medium text-ink-2">{label}</span>
      {children}
      {error ? <span className="text-[13px] text-bad">{error}</span> : hint ? <span className="text-[13px] text-ink-3">{hint}</span> : null}
    </label>
  );
}

export const inputCls =
  "h-11 md:h-9 w-full rounded-md border border-line-strong bg-surface px-3 text-ink placeholder:text-ink-3 focus:border-navy focus:outline-none";
export const textareaCls =
  "min-h-24 w-full rounded-md border border-line-strong bg-surface px-3 py-2 text-ink placeholder:text-ink-3 focus:border-navy focus:outline-none";

export function Input(p: ComponentProps<"input">) {
  return <input {...p} className={cx(inputCls, p.className)} />;
}
export function Textarea(p: ComponentProps<"textarea">) {
  return <textarea {...p} className={cx(textareaCls, p.className)} />;
}
export function Select({ className, ...p }: ComponentProps<"select">) {
  return <select {...p} className={cx(inputCls, "pr-8", className)} />;
}

type Tone = "neutral" | "navy" | "gold" | "good" | "warn" | "bad";
const tones: Record<Tone, string> = {
  neutral: "bg-sunken text-ink-2 border-line",
  navy: "bg-navy-soft text-navy border-transparent",
  gold: "bg-gold-soft text-gold border-transparent",
  good: "bg-good-soft text-good border-transparent",
  warn: "bg-warn-soft text-warn border-transparent",
  bad: "bg-bad-soft text-bad border-transparent",
};

export function Badge({ tone = "neutral", children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  return (
    <span className={cx("inline-flex items-center gap-1 rounded border px-1.5 py-px text-[12px] font-medium leading-5 whitespace-nowrap", tones[tone], className)}>
      {children}
    </span>
  );
}

const STAGE_TONE: Record<string, Tone> = {
  "Not contacted": "neutral",
  "Email sent": "neutral",
  "Follow-up 1": "neutral",
  "Follow-up 2": "neutral",
  "Follow-up 3": "neutral",
  Replied: "navy",
  "Call or meeting scheduled": "navy",
  "Proposal sent": "gold",
  Negotiation: "gold",
  "Verbally agreed": "warn",
  "Agreement signed": "good",
  "Payment received": "good",
  Declined: "bad",
  Cold: "neutral",
};

export function StageBadge({ stage }: { stage: string }) {
  return <Badge tone={STAGE_TONE[stage] ?? "neutral"}>{stage}</Badge>;
}

export function Money({ value, short, className }: { value: number | null | undefined; short?: boolean; className?: string }) {
  if (value === null || value === undefined) return <span className={cx("num text-ink-3", className)}>–</span>;
  return <span className={cx("num", className)}>{short ? formatLakh(value) : formatINR(value)}</span>;
}

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <section className={cx("rounded-lg border border-line bg-surface", className)}>{children}</section>;
}

export function SectionHead({ title, action, sub }: { title: string; action?: ReactNode; sub?: ReactNode }) {
  return (
    <div className="flex items-end justify-between gap-3 px-4 pt-4 pb-2">
      <div>
        <h2 className="text-[15px] font-semibold">{title}</h2>
        {sub ? <p className="text-[13px] text-ink-3">{sub}</p> : null}
      </div>
      {action}
    </div>
  );
}

export function PageHead({ title, sub, actions }: { title: string; sub?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-[22px] font-semibold tracking-tight">{title}</h1>
        {sub ? <p className="mt-0.5 text-sm text-ink-3">{sub}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="px-4 py-8 text-center">
      <p className="text-sm font-medium text-ink-2">{title}</p>
      {children ? <div className="mt-1 text-[13px] text-ink-3">{children}</div> : null}
    </div>
  );
}

export function Notice({ tone = "warn", children }: { tone?: Tone; children: ReactNode }) {
  return <div className={cx("rounded-md border px-3 py-2 text-[13px]", tones[tone])}>{children}</div>;
}
