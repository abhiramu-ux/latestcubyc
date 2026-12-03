"use client";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { Building2, Check, Mail, MessageCircle, Phone, Plus, Users, X } from "lucide-react";
import { cx } from "@/components/ui";
import type { SearchHit } from "@/app/api/search/route";
import type { InteractionKind, Outcome } from "@/lib/types";
import { addDays, shortDay } from "@/lib/domain/ist";
import { followUpFor } from "@/lib/domain/reminders";
import { quickLog } from "./actions";

const KINDS: { id: InteractionKind; label: string; icon: typeof Phone }[] = [
  { id: "call", label: "Call", icon: Phone },
  { id: "whatsapp", label: "WhatsApp", icon: MessageCircle },
  { id: "email", label: "Email", icon: Mail },
  { id: "meeting", label: "Meeting", icon: Users },
];
const GAPS: { label: string; days: number | "none" }[] = [
  { label: "Tomorrow", days: 1 },
  { label: "3 days", days: 3 },
  { label: "5 days", days: 5 },
  { label: "1 week", days: 7 },
  { label: "No follow-up", days: "none" },
];

type Picked = { companyId: string | null; companyName: string; contactId: string | null; personName: string; holder?: string | null; stage?: string };
const EMPTY: Picked = { companyId: null, companyName: "", contactId: null, personName: "" };

const inputCls =
  "h-10 w-full rounded-md border border-line-strong bg-sunken px-3 text-ink placeholder:text-ink-3 focus:border-signal focus:outline-none md:h-9";
const chip = (on: boolean) =>
  cx(
    "press inline-flex h-8 items-center gap-1.5 rounded-md border px-2.5 text-[12.5px] whitespace-nowrap",
    on ? "border-signal bg-signal font-semibold text-signal-ink" : "border-line-strong text-ink-2 hover:bg-raised hover:text-ink",
  );

export function QuickLog({
  outcomes,
  tiers,
  reasons,
  today,
  gapDays,
  retryDays,
  callsToday,
}: {
  outcomes: Outcome[];
  tiers: string[];
  reasons: string[];
  today: string;
  gapDays: number;
  retryDays: number;
  callsToday: number;
}) {
  const companyRef = useRef<HTMLInputElement>(null);
  const [p, setP] = useState<Picked>(EMPTY);
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [title, setTitle] = useState("");
  const [more, setMore] = useState(false);
  const [kind, setKind] = useState<InteractionKind>("call");
  const [outcomeKey, setOutcomeKey] = useState("");
  const [gap, setGap] = useState<string | null>(null); // null = automatic
  const [notes, setNotes] = useState("");
  const [cash, setCash] = useState("");
  const [inkind, setInkind] = useState("");
  const [tier, setTier] = useState("");
  const [reason, setReason] = useState("");
  const [retry, setRetry] = useState(false);
  const [sentWa, setSentWa] = useState(false); // WhatsApp hook sent after a missed call
  const [hits, setHits] = useState<SearchHit[]>([]);
  const [openList, setOpenList] = useState(false);
  const [err, setErr] = useState<{ text: string; field?: string } | null>(null);
  const [confirm, setConfirm] = useState<string | null>(null);
  const [done, setDone] = useState<{ text: string; companyId?: string; saving?: boolean } | null>(null);
  const [count, setCount] = useState(callsToday);
  const [saving, setSaving] = useState(0); // saves still on their way to the server
  const saveId = useRef(0);

  const outcome = outcomes.find((o) => o.key === outcomeKey);
  const auto = useMemo(
    () => (outcome ? followUpFor(outcome, today, { proposal_gap_days: gapDays, retry_days: retryDays }, null, null) : null),
    [outcome, today, gapDays, retryDays],
  );
  const chosen = gap === "none" ? null : gap ?? auto;

  // suggestions for the company / person field
  const q = p.companyId ? "" : p.companyName;
  useEffect(() => {
    if (q.trim().length < 2) {
      const t = setTimeout(() => setHits([]), 0);
      return () => clearTimeout(t);
    }
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      try {
        const r = await fetch(`/api/search?q=${encodeURIComponent(q)}`, { signal: ctrl.signal });
        setHits((await r.json()).hits ?? []);
      } catch {}
    }, 160);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [q]);

  const exact = hits.some((h) => !h.contactId && h.companyName.toLowerCase() === p.companyName.trim().toLowerCase());

  function pick(h: SearchHit) {
    setP({ companyId: h.companyId, companyName: h.companyName, contactId: h.contactId ?? null, personName: h.contactName ?? "", holder: h.holderName, stage: h.stage });
    setOpenList(false);
  }

  function reset() {
    setP(EMPTY);
    setPhone("");
    setEmail("");
    setTitle("");
    setMore(false);
    setOutcomeKey("");
    setGap(null);
    setNotes("");
    setCash("");
    setInkind("");
    setTier("");
    setReason("");
    setRetry(false);
    setSentWa(false);
    setConfirm(null);
    companyRef.current?.focus();
  }

  /**
   * Optimistic: the form clears at once so the next call can start, and the save runs in the background.
   * If the server refuses it, the entry comes back into the form with the reason.
   */
  function save(confirmDoNotPitch = false) {
    setErr(null);
    if (!outcome) return setErr({ text: "Pick what happened on the call.", field: "outcome" });
    const snap = { p, phone, email, title, more, kind, outcomeKey, gap, notes, cash, inkind, tier, reason, retry, sentWa };
    const isCall = kind === "call";
    const missed = isCall && outcome.reminder === "next_day";
    const who = p.personName || "Contact";
    const company = p.companyName;
    const id = ++saveId.current;

    const call = quickLog(
      { companyId: p.companyId, companyName: p.companyName, contactId: p.contactId, personName: p.personName, title, phone, email, confirmDoNotPitch },
      {
        kind,
        outcomeKey,
        notes,
        followUpOn: gap ?? null,
        pickedDate: chosen ?? null,
        quotedCash: outcome.needs_amount && cash ? Number(cash.replace(/\D/g, "")) : undefined,
        quotedInkind: outcome.needs_amount && inkind ? Number(inkind.replace(/\D/g, "")) : undefined,
        tier: tier || null,
        declineReason: outcome.needs_reason ? reason : null,
        retryNextYear: retry,
        whatsappSent: missed && sentWa,
      },
    );

    if (isCall) setCount((c) => c + 1);
    setDone({ text: `${who}, ${company}`, saving: true });
    setSaving((n) => n + 1);
    reset();

    const putBack = () => {
      if (isCall) setCount((c) => c - 1);
      setP(snap.p); setPhone(snap.phone); setEmail(snap.email); setTitle(snap.title); setMore(snap.more);
      setKind(snap.kind); setOutcomeKey(snap.outcomeKey); setGap(snap.gap); setNotes(snap.notes);
      setCash(snap.cash); setInkind(snap.inkind); setTier(snap.tier); setReason(snap.reason); setRetry(snap.retry); setSentWa(snap.sentWa);
      setDone(null);
    };

    call
      .then((r) => {
        if (!r.ok) {
          putBack();
          if (r.confirm) return setConfirm(r.confirm);
          return setErr({ text: r.error, field: r.field });
        }
        const added = r.created.length ? ` · added ${r.created.map((c) => (c === "company" ? "the company" : "the person")).join(" and ")}` : "";
        // a later save may already own the banner; only update it if this is still the latest
        if (id === saveId.current) setDone({ text: `${who}, ${company}: ${r.message.replace(/^Logged( · )?/, "")}${added}`, companyId: r.companyId });
      })
      .catch(() => {
        putBack();
        setErr({ text: "Couldn't save that call. Check your connection and press Save again." });
      })
      .finally(() => setSaving((n) => n - 1));
  }

  return (
    <section className="panel" aria-labelledby="quicklog-h">
      <header className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
        <h2 id="quicklog-h" className="sign text-[14px] tracking-[0.06em]">Log a call</h2>
        <span className="text-[12.5px] text-ink-3">
          Call <span className="num font-semibold text-ink">{count + 1}</span> today
        </span>
      </header>

      <form
        className="flex flex-col gap-3 p-4"
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) save();
        }}
      >
        {done ? (
          <div className="flex items-start justify-between gap-3 rounded-md border border-good/30 bg-good-soft px-3 py-2 text-[13px] text-good-text" role="status">
            <span className="flex items-start gap-2">
              <Check className="mt-0.5 size-4 shrink-0" aria-hidden />
              <span>
                {done.saving ? <>Saving {done.text}…</> : <>Saved. {done.text}.{" "}</>}
                {done.companyId ? <Link href={`/companies/${done.companyId}`} className="font-medium text-ink underline">Open company</Link> : null}
              </span>
            </span>
            <button type="button" onClick={() => setDone(null)} className="shrink-0 text-good-text/80 hover:text-good-text" aria-label="Dismiss">
              <X className="size-4" aria-hidden />
            </button>
          </div>
        ) : null}

        {/* who */}
        <div className="grid gap-2 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,0.8fr)]">
          <label className="relative flex flex-col gap-1">
            <span className="text-[12px] font-medium text-ink-2">Company</span>
            <input
              ref={companyRef}
              autoFocus
              value={p.companyName}
              onChange={(e) => {
                setP({ ...EMPTY, companyName: e.target.value, personName: p.contactId ? "" : p.personName });
                setOpenList(true);
              }}
              onFocus={() => setOpenList(true)}
              onBlur={() => setTimeout(() => setOpenList(false), 120)}
              autoComplete="off"
              aria-invalid={err?.field === "company"}
              className={cx(inputCls, err?.field === "company" && "border-bad")}
            />
            {openList && p.companyName.trim().length >= 2 && !p.companyId ? (
              <ul className="absolute top-full right-0 left-0 z-20 mt-1 max-h-72 overflow-auto rounded-[4px] border border-line-strong bg-surface py-1 shadow-2">
                {hits.map((h) => (
                  <li key={(h.contactId ?? "c") + h.companyId}>
                    <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => pick(h)} className="flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-[13px] hover:bg-line">
                      <span className="min-w-0 truncate">
                        {h.contactName ? (
                          <>
                            <span className="font-medium">{h.contactName}</span> <span className="text-ink-3">· {h.companyName}</span>
                          </>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 font-medium"><Building2 className="size-3.5 text-ink-3" aria-hidden />{h.companyName}</span>
                        )}
                      </span>
                      {h.contactId ? (
                        h.holderName ? <span className="shrink-0 text-[11.5px] text-warn-text">{h.holderName} has them</span> : <span className="shrink-0 text-[11.5px] text-good-text">Free</span>
                      ) : (
                        <span className="shrink-0 text-[11.5px] text-ink-3">{h.stage}</span>
                      )}
                    </button>
                  </li>
                ))}
                {!exact ? (
                  <li>
                    <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => setOpenList(false)} className="flex w-full items-center gap-2 px-3 py-2 text-left text-[13px] text-signal-text hover:bg-line">
                      <Plus className="size-3.5" aria-hidden />
                      Add &ldquo;{p.companyName.trim()}&rdquo; as a new company
                    </button>
                  </li>
                ) : null}
              </ul>
            ) : null}
            {p.companyName.trim() && !p.companyId && !openList ? <span className="text-[11.5px] text-ink-3">New company, added when you save</span> : null}
            {p.companyId && p.holder && p.contactId ? <span className="text-[11.5px] text-warn-text">{p.holder} is in touch with this person</span> : null}
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-[12px] font-medium text-ink-2">Person you spoke to</span>
            <input
              value={p.personName}
              onChange={(e) => setP({ ...p, contactId: null, holder: null, personName: e.target.value })}
              autoComplete="off"
              aria-invalid={err?.field === "person"}
              className={cx(inputCls, err?.field === "person" && "border-bad")}
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-[12px] font-medium text-ink-2">Phone</span>
            <input value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" autoComplete="off" className={cx(inputCls, "num")} disabled={!!p.contactId} />
          </label>
        </div>
        {more ? (
          <div className="grid gap-2 md:grid-cols-2">
            <label className="flex flex-col gap-1">
              <span className="text-[12px] font-medium text-ink-2">Designation</span>
              <input value={title} onChange={(e) => setTitle(e.target.value)} className={inputCls} disabled={!!p.contactId} />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[12px] font-medium text-ink-2">Email</span>
              <input value={email} onChange={(e) => setEmail(e.target.value)} inputMode="email" className={inputCls} disabled={!!p.contactId} />
            </label>
          </div>
        ) : !p.contactId ? (
          <button type="button" onClick={() => setMore(true)} className="-mt-1 self-start text-[12.5px] text-ink-3 hover:text-ink">+ Designation and email</button>
        ) : null}

        {/* how and what happened */}
        <div className="flex flex-col gap-1.5">
          <span className="text-[12px] font-medium text-ink-2">How</span>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="How you reached them">
            {KINDS.map((k) => (
              <button key={k.id} type="button" aria-pressed={kind === k.id} onClick={() => setKind(k.id)} className={chip(kind === k.id)}>
                <k.icon className="size-3.5" aria-hidden />
                {k.label}
              </button>
            ))}
          </div>
        </div>
        <div className="flex flex-col gap-1.5">
          <span className={cx("text-[12px] font-medium", err?.field === "outcome" ? "text-bad-text" : "text-ink-2")}>What happened</span>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="What happened">
            {outcomes.map((o) => (
              <button key={o.key} type="button" aria-pressed={outcomeKey === o.key} onClick={() => { setOutcomeKey(o.key); setGap(null); setErr(null); }} className={chip(outcomeKey === o.key)}>
                {o.label}
              </button>
            ))}
          </div>
        </div>

        {kind === "call" && outcome?.reminder === "next_day" ? (
          <label className="flex h-9 items-center gap-2 self-start text-[13px] text-ink-2">
            <input type="checkbox" checked={sentWa} onChange={(e) => setSentWa(e.target.checked)} className="size-4 accent-[var(--signal)]" />
            <MessageCircle className="size-4 text-ink-3" aria-hidden />
            Sent them a WhatsApp message
          </label>
        ) : null}

        {outcome?.needs_amount ? (
          <div className="grid gap-2 sm:grid-cols-3">
            <label className="flex flex-col gap-1">
              <span className="text-[12px] font-medium text-ink-2">{outcome.key === "verbal" ? "Agreed cash (₹)" : "Quoted cash (₹)"}</span>
              <input value={cash} onChange={(e) => setCash(e.target.value)} inputMode="numeric" className={cx(inputCls, "num")} />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[12px] font-medium text-ink-2">In-kind (₹)</span>
              <input value={inkind} onChange={(e) => setInkind(e.target.value)} inputMode="numeric" className={cx(inputCls, "num")} />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[12px] font-medium text-ink-2">Tier</span>
              <select value={tier} onChange={(e) => setTier(e.target.value)} className={inputCls}>
                <option value="">Not decided</option>
                {tiers.map((t) => <option key={t}>{t}</option>)}
              </select>
            </label>
          </div>
        ) : null}
        {outcome?.needs_reason ? (
          <div className="grid items-end gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
            <label className="flex flex-col gap-1">
              <span className="text-[12px] font-medium text-ink-2">Why they declined</span>
              <select value={reason} onChange={(e) => setReason(e.target.value)} className={inputCls}>
                <option value="">Pick a reason</option>
                {reasons.map((r) => <option key={r}>{r}</option>)}
              </select>
            </label>
            <label className="flex h-9 items-center gap-2 text-[13px] text-ink-2">
              <input type="checkbox" checked={retry} onChange={(e) => setRetry(e.target.checked)} className="size-4 accent-[var(--signal)]" />
              Try again next year
            </label>
          </div>
        ) : null}

        {/* follow-up */}
        <div className="flex flex-col gap-1.5">
          <span className="text-[12px] font-medium text-ink-2">
            Follow up{" "}
            <span className="font-normal text-ink-3">
              {chosen ? <>on <span className="num font-semibold text-ink">{shortDay(chosen, today)}</span>, shows in Follow-ups that day</> : outcome ? "not set" : "after you pick what happened"}
            </span>
          </span>
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Follow up">
            <button type="button" aria-pressed={gap === null} onClick={() => setGap(null)} className={chip(gap === null)}>
              Auto{auto ? ` · ${shortDay(auto, today)}` : ""}
            </button>
            {GAPS.map((g) => {
              const val = g.days === "none" ? "none" : addDays(today, g.days);
              return (
                <button key={g.label} type="button" aria-pressed={gap === val} onClick={() => setGap(val)} className={chip(gap === val)}>
                  {g.label}
                </button>
              );
            })}
            <input
              type="date"
              min={today}
              value={gap && gap !== "none" && !GAPS.some((g) => g.days !== "none" && addDays(today, g.days) === gap) ? gap : ""}
              onChange={(e) => setGap(e.target.value || null)}
              aria-label="Pick a follow-up date"
              className="h-8 rounded-md border border-line-strong bg-sunken px-2 text-[12.5px] text-ink-2"
            />
          </div>
        </div>

        <label className="flex flex-col gap-1">
          <span className="text-[12px] font-medium text-ink-2">What was said</span>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={2}
            className="w-full rounded-md border border-line-strong bg-sunken px-3 py-2 text-ink placeholder:text-ink-3 focus:border-signal focus:outline-none"
          />
        </label>

        {confirm ? (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-warn/30 bg-warn-soft px-3 py-2 text-[13px] text-warn-text">
            <span>{confirm}</span>
            <span className="flex gap-1.5">
              <button type="button" onClick={() => setConfirm(null)} className="press h-8 rounded-md border border-warn/40 px-2.5">Cancel</button>
              <button type="button" onClick={() => { setConfirm(null); save(true); }} className="press h-8 rounded-md bg-warn px-2.5 font-semibold text-signal-ink">Log anyway</button>
            </span>
          </div>
        ) : null}
        {err ? <p className="text-[13px] text-bad-text" role="alert">{err.text}</p> : null}

        <div className="flex items-center justify-between gap-3 border-t border-line pt-3">
          <span className="hidden text-[12px] text-ink-3 sm:inline">Ctrl + Enter saves</span>
          <span className="flex gap-2">
            {p.companyName || p.personName || notes || outcomeKey ? (
              <button type="button" onClick={reset} className="press h-10 rounded-md px-3 text-[13px] text-ink-3 hover:bg-raised hover:text-ink md:h-9">Clear</button>
            ) : null}
            <button type="submit" aria-busy={saving > 0} className="press h-10 rounded-md bg-signal px-5 text-[13.5px] font-semibold text-signal-ink hover:brightness-105 md:h-9">
              Save and next call
            </button>
          </span>
        </div>
      </form>
    </section>
  );
}
