"use client";
import { useState, useTransition } from "react";
import { ArrowDown, ArrowUp, Plus, X } from "lucide-react";
import { cx } from "@/components/ui";
import { addItem, addKeyword, moveItem, removeKeyword, renameItem, setActive, updateCategory, updateOutcome, updateTier, type ListTable } from "./actions";

export type Row = {
  id: string; name?: string; label?: string; active: boolean; uses?: number;
  exclusive?: boolean; do_not_pitch?: boolean; brochure_price?: number | null; slots?: number | null;
  target_stage?: string | null; reminder?: string;
};

const REMINDERS: [string, string][] = [
  ["none", "No follow-up"],
  ["next_day", "Missed-call gap"],
  ["proposal_gap", "Proposal gap"],
  ["pick_date", "Ask for a date"],
  ["optional_date", "Date if given"],
];
const field = "h-8 rounded-md border border-line-strong bg-sunken px-2 text-[13px] text-ink focus:border-signal focus:outline-none";

export function ListEditor({ table, rows, stages }: { table: ListTable; rows: Row[]; stages: string[] }) {
  const [err, setErr] = useState<string | null>(null);
  const [adding, setAdding] = useState("");
  const [pending, start] = useTransition();
  const run = (fn: () => Promise<{ ok: boolean; error?: string }>) =>
    start(async () => {
      const r = await fn();
      setErr(r.ok ? null : r.error ?? "Could not save.");
    });

  return (
    <div className={cx(pending && "opacity-80")}>
      {err ? <p className="border-b border-line bg-bad-soft px-4 py-2 text-[13px] text-bad-text" role="alert">{err}</p> : null}
      <ul className="divide-y divide-line">
        {rows.map((r, i) => {
          const label = (r.name ?? r.label) as string;
          return (
            <li key={r.id} className={cx("flex flex-wrap items-center gap-2 px-4 py-2", !r.active && "opacity-55")}>
              <span className="flex flex-col">
                <button type="button" aria-label={`Move ${label} up`} disabled={i === 0} onClick={() => run(() => moveItem(table, r.id, -1))} className="text-ink-3 hover:text-ink disabled:opacity-30">
                  <ArrowUp className="size-3.5" aria-hidden />
                </button>
                <button type="button" aria-label={`Move ${label} down`} disabled={i === rows.length - 1} onClick={() => run(() => moveItem(table, r.id, 1))} className="text-ink-3 hover:text-ink disabled:opacity-30">
                  <ArrowDown className="size-3.5" aria-hidden />
                </button>
              </span>
              <input
                defaultValue={label}
                aria-label="Name"
                onBlur={(e) => e.target.value.trim() !== label && run(() => renameItem(table, r.id, e.target.value))}
                onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
                className={cx(field, "min-w-[160px] flex-1")}
              />
              {table === "categories" ? (
                <>
                  <Check label="Exclusive" on={!!r.exclusive} set={(v) => run(() => updateCategory(r.id, { exclusive: v }))} />
                  <Check label="Do not pitch" on={!!r.do_not_pitch} set={(v) => run(() => updateCategory(r.id, { do_not_pitch: v }))} />
                </>
              ) : null}
              {table === "tiers" ? (
                <>
                  <label className="flex items-center gap-1.5 text-[12px] text-ink-3">
                    Price ₹
                    <input
                      defaultValue={r.brochure_price ? r.brochure_price.toLocaleString("en-IN") : ""}
                      inputMode="numeric"
                      onBlur={(e) => run(() => updateTier(r.id, { brochure_price: e.target.value }))}
                      className={cx(field, "num w-[110px]")}
                    />
                  </label>
                  <label className="flex items-center gap-1.5 text-[12px] text-ink-3">
                    Slots
                    <input
                      defaultValue={r.slots ?? ""}
                      inputMode="numeric"
                      onBlur={(e) => run(() => updateTier(r.id, { slots: e.target.value }))}
                      className={cx(field, "num w-[56px]")}
                    />
                  </label>
                </>
              ) : null}
              {table === "outcomes" ? (
                <>
                  <label className="flex items-center gap-1.5 text-[12px] text-ink-3">
                    Moves to
                    <select defaultValue={r.target_stage ?? ""} onChange={(e) => run(() => updateOutcome(r.id, { target_stage: e.target.value }))} className={cx(field, "w-[170px]")}>
                      <option value="">Stage stays</option>
                      {stages.map((s) => <option key={s}>{s}</option>)}
                    </select>
                  </label>
                  <label className="flex items-center gap-1.5 text-[12px] text-ink-3">
                    Follow-up
                    <select defaultValue={r.reminder} onChange={(e) => run(() => updateOutcome(r.id, { reminder: e.target.value }))} className={cx(field, "w-[140px]")}>
                      {REMINDERS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                    </select>
                  </label>
                </>
              ) : null}
              {r.uses ? <span className="num text-[12px] text-ink-3">{r.uses} {r.uses === 1 ? "company" : "companies"}</span> : null}
              <Check label="In use" on={r.active} set={(v) => run(() => setActive(table, r.id, v))} />
            </li>
          );
        })}
      </ul>
      {table !== "outcomes" ? (
        <form
          className="flex gap-2 border-t border-line px-4 py-3"
          onSubmit={(e) => {
            e.preventDefault();
            run(async () => {
              const r = await addItem(table, adding);
              if (r.ok) setAdding("");
              return r;
            });
          }}
        >
          <input value={adding} onChange={(e) => setAdding(e.target.value)} aria-label="New item" className={cx(field, "h-9 flex-1")} />
          <button className="press inline-flex h-9 items-center gap-1.5 rounded-md border border-line-strong bg-raised px-3 text-[13px] font-medium hover:bg-line">
            <Plus className="size-3.5" aria-hidden />Add
          </button>
        </form>
      ) : (
        <p className="border-t border-line px-4 py-3 text-[12.5px] text-ink-3">
          Gaps for Missed-call and Proposal are set in Targets and reminders. Untick In use to hide a button from the call form.
        </p>
      )}
    </div>
  );
}

function Check({ label, on, set }: { label: string; on: boolean; set: (v: boolean) => void }) {
  return (
    <label className="flex h-8 items-center gap-1.5 text-[12.5px] whitespace-nowrap text-ink-2">
      <input type="checkbox" defaultChecked={on} onChange={(e) => set(e.target.checked)} className="size-4 accent-[var(--signal)]" />
      {label}
    </label>
  );
}

export function KeywordEditor({ rows }: { rows: { id: string; keyword: string }[] }) {
  const [v, setV] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <div className={cx("p-4", pending && "opacity-80")}>
      <ul className="flex flex-wrap gap-1.5">
        {rows.map((k) => (
          <li key={k.id} className="inline-flex h-8 items-center gap-1 rounded-md border border-line-strong bg-sunken pr-1 pl-2.5 text-[13px]">
            {k.keyword}
            <button
              type="button"
              aria-label={`Remove ${k.keyword}`}
              onClick={() => start(async () => { const r = await removeKeyword(k.id); setErr(r.ok ? null : r.error); })}
              className="grid size-6 place-items-center rounded text-ink-3 hover:bg-raised hover:text-ink"
            >
              <X className="size-3.5" aria-hidden />
            </button>
          </li>
        ))}
        {rows.length === 0 ? <li className="text-[13px] text-ink-3">No words yet.</li> : null}
      </ul>
      <form
        className="mt-3 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          start(async () => {
            const r = await addKeyword(v);
            setErr(r.ok ? null : r.error);
            if (r.ok) setV("");
          });
        }}
      >
        <input value={v} onChange={(e) => setV(e.target.value)} aria-label="New word" className={cx(field, "h-9 flex-1")} />
        <button className="press inline-flex h-9 items-center gap-1.5 rounded-md border border-line-strong bg-raised px-3 text-[13px] font-medium hover:bg-line">
          <Plus className="size-3.5" aria-hidden />Add
        </button>
      </form>
      {err ? <p className="mt-2 text-[13px] text-bad-text" role="alert">{err}</p> : null}
    </div>
  );
}
