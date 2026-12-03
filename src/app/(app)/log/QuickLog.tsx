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
import type { DirCompany, DirContact } from "@/app/api/directory/route";
import { matchRank, moveHighlight, rankByName } from "@/lib/domain/suggest";
import { normalizePhone } from "@/lib/domain/dedupe";

// Companies load once per visit and are filtered in the browser, so suggestions show from the first letter.
let companiesCache: Promise<DirCompany[]> | null = null;
function loadCompanies(fresh = false) {
  if (fresh || !companiesCache) {
    companiesCache = fetch("/api/directory")
      .then((r) => (r.ok ? r.json() : { companies: [] }))
      .then((d) => (d.companies ?? []) as DirCompany[])
      .catch(() => {
        companiesCache = null;
        return [];
      });
  }
  return companiesCache;
}
const peopleCache = new Map<string, Promise<DirContact[]>>();
function loadPeople(companyId: string) {
  let p = peopleCache.get(companyId);
  if (!p) {
    p = fetch(`/api/directory?company=${companyId}`)
      .then((r) => (r.ok ? r.json() : { contacts: [] }))
      .then((d) => (d.contacts ?? []) as DirContact[])
      .catch(() => []);
    peopleCache.set(companyId, p);
  }
  return p;
}

type CoOpt = { kind: "company"; c: DirCompany } | { kind: "person"; h: SearchHit } | { kind: "new" };

/** Arrow keys move through a suggestion list; Enter or Tab takes the highlighted row; Escape closes it. */
function listKeys<T>(e: React.KeyboardEvent, opts: T[], hi: number, setHi: (n: number) => void, choose: (o: T) => void, close: () => void) {
  if (!opts.length) return;
  if (e.key === "ArrowDown" || e.key === "ArrowUp") {
    e.preventDefault();
    setHi(moveHighlight(hi, opts.length, e.key === "ArrowDown" ? 1 : -1));
  } else if ((e.key === "Enter" || (e.key === "Tab" && !e.shiftKey)) && hi >= 0 && hi < opts.length) {
    e.preventDefault();
    choose(opts[hi]);
  } else if (e.key === "Escape") close();
}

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
  const [companies, setCompanies] = useState<DirCompany[] | null>(null);
  const [coHi, setCoHi] = useState<number | null>(null); // null = follow the best match
  const personRef = useRef<HTMLInputElement>(null);
  const [people, setPeople] = useState<DirContact[]>([]);
  const [personOpen, setPersonOpen] = useState(false);
  const [personHi, setPersonHi] = useState<number | null>(null);
  const [dupe, setDupe] = useState<SearchHit | null>(null); // a saved contact with the typed phone or email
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

  // the company list: companies by name (instant, from the loaded list), then people the server matched
  const coQuery = p.companyId ? "" : p.companyName.trim();
  const coOpts = useMemo<CoOpt[]>(() => {
    if (!coQuery) return [];
    const cos: DirCompany[] = companies
      ? rankByName(companies, coQuery, (c) => c.name, 8)
      : hits.filter((h) => !h.contactId).map((h) => ({ id: h.companyId, name: h.companyName, stage: h.stage }));
    const ppl = coQuery.length >= 2 ? hits.filter((h) => h.contactId).slice(0, 5) : [];
    const exact = cos.some((c) => c.name.trim().toLowerCase() === coQuery.toLowerCase());
    return [...cos.map((c) => ({ kind: "company" as const, c })), ...ppl.map((h) => ({ kind: "person" as const, h })), ...(exact ? [] : [{ kind: "new" as const }])];
  }, [coQuery, companies, hits]);
  // Tab/Enter take the top row only when it starts with what was typed; otherwise they leave a new name as typed
  const coAuto = coOpts[0]?.kind === "company" && matchRank(coOpts[0].c.name, coQuery) === 0 ? 0 : -1;
  const coIdx = coHi ?? coAuto;

  // people at the picked company, for the person field
  useEffect(() => {
    if (!p.companyId) return;
    let live = true;
    loadPeople(p.companyId).then((list) => live && setPeople(list));
    return () => {
      live = false;
    };
  }, [p.companyId]);
  const personOpts = useMemo(() => {
    if (!p.companyId || p.contactId || !personOpen) return [];
    const q = p.personName.trim();
    return q ? rankByName(people, q, (c) => c.name, 8) : people.slice(0, 8);
  }, [p.companyId, p.contactId, p.personName, people, personOpen]);
  const personAuto = personOpts.length && p.personName.trim() && matchRank(personOpts[0].name, p.personName) === 0 ? 0 : -1;
  const personIdx = personHi ?? personAuto;

  // cross-check: a phone or email that's already saved points to that person
  const typedPhone = p.contactId ? null : normalizePhone(phone);
  const typedEmail = p.contactId ? "" : /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ? email.trim().toLowerCase() : "";
  const lookup = typedPhone ?? typedEmail;
  useEffect(() => {
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      if (!lookup) return setDupe(null);
      try {
        const r = await fetch(`/api/search?q=${encodeURIComponent(lookup)}`, { signal: ctrl.signal });
        const hit = ((await r.json()).hits as SearchHit[] | undefined)?.find((h) => h.contactId) ?? null;
        setDupe(hit);
      } catch {}
    }, 250);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [lookup]);

  function pick(h: SearchHit) {
    setP({ companyId: h.companyId, companyName: h.companyName, contactId: h.contactId ?? null, personName: h.contactName ?? "", holder: h.holderName, stage: h.stage });
    setOpenList(false);
    setDupe(null);
  }

  function pickCompany(c: DirCompany) {
    setP({ companyId: c.id, companyName: c.name, contactId: null, personName: p.contactId ? "" : p.personName, stage: c.stage });
    setOpenList(false);
    setCoHi(null);
    // straight on to the person, with that company's people listed
    setPersonOpen(true);
    setPersonHi(null);
    setTimeout(() => personRef.current?.focus(), 0);
  }

  function chooseCo(o: CoOpt) {
    if (o.kind === "company") pickCompany(o.c);
    else if (o.kind === "person") pick(o.h);
    else {
      setOpenList(false);
      personRef.current?.focus();
    }
  }

  function pickPerson(c: DirContact) {
    setP({ ...p, contactId: c.id, personName: c.name, holder: c.holderName });
    setPhone(c.phone ?? "");
    setEmail(c.email ?? "");
    setTitle(c.title ?? "");
    setPersonOpen(false);
    setPersonHi(null);
    setDupe(null);
  }

  /** Typing over a picked person: their saved details go too, so they aren't copied to someone new. */
  function dropPicked() {
    if (!p.contactId) return;
    setPhone("");
    setEmail("");
    setTitle("");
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
    setDupe(null);
    setPeople([]);
    setPersonOpen(false);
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
        if (r.created.includes("company")) loadCompanies(true).then(setCompanies);
        if (r.created.length) peopleCache.delete(r.companyId);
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
          <div className="relative flex flex-col gap-1">
            <label htmlFor="ql-company" className="text-[12px] font-medium text-ink-2">Company</label>
            <input
              id="ql-company"
              ref={companyRef}
              autoFocus
              value={p.companyName}
              onChange={(e) => {
                dropPicked();
                setP({ ...EMPTY, companyName: e.target.value, personName: p.contactId ? "" : p.personName });
                setPeople([]);
                setOpenList(true);
                setCoHi(null);
              }}
              onFocus={() => {
                setOpenList(true);
                if (!companies) loadCompanies().then(setCompanies);
              }}
              onBlur={() => setTimeout(() => setOpenList(false), 120)}
              onKeyDown={(e) => listKeys(e, openList ? coOpts : [], coIdx, setCoHi, chooseCo, () => setOpenList(false))}
              role="combobox"
              aria-expanded={openList && coOpts.length > 0}
              aria-controls="ql-company-list"
              aria-activedescendant={coIdx >= 0 ? `ql-co-${coIdx}` : undefined}
              aria-autocomplete="list"
              autoComplete="off"
              aria-invalid={err?.field === "company"}
              className={cx(inputCls, err?.field === "company" && "border-bad")}
            />
            {openList && coOpts.length ? (
              <ul id="ql-company-list" role="listbox" className="absolute top-full right-0 left-0 z-20 mt-1 max-h-80 overflow-auto rounded-[4px] border border-line-strong bg-surface py-1 shadow-2">
                {coOpts.map((o, i) => {
                  const on = i === coIdx;
                  const row = cx("flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-[13px]", on ? "bg-line" : "hover:bg-line");
                  const head =
                    o.kind === "person" && (i === 0 || coOpts[i - 1].kind !== "person") ? (
                      <p className="hud px-3 pt-2 pb-1 text-[10px] text-ink-3">People</p>
                    ) : null;
                  return (
                    <li key={o.kind === "company" ? o.c.id : o.kind === "person" ? `p${o.h.contactId}` : "new"} id={`ql-co-${i}`} role="option" aria-selected={on}>
                      {head}
                      <button type="button" tabIndex={-1} onMouseDown={(e) => e.preventDefault()} onMouseEnter={() => setCoHi(i)} onClick={() => chooseCo(o)} className={row}>
                        {o.kind === "company" ? (
                          <>
                            <span className="inline-flex min-w-0 items-center gap-1.5 font-medium">
                              <Building2 className="size-3.5 shrink-0 text-ink-3" aria-hidden />
                              <span className="truncate">{o.c.name}</span>
                            </span>
                            <span className="shrink-0 text-[11.5px] text-ink-3">{o.c.stage}</span>
                          </>
                        ) : o.kind === "person" ? (
                          <>
                            <span className="min-w-0 truncate">
                              <span className="font-medium">{o.h.contactName}</span> <span className="text-ink-3">· {o.h.companyName}</span>
                            </span>
                            {o.h.holderName ? <span className="shrink-0 text-[11.5px] text-warn-text">{o.h.holderName} has them</span> : <span className="shrink-0 text-[11.5px] text-good-text">Free</span>}
                          </>
                        ) : (
                          <span className="inline-flex items-center gap-2 text-signal-text">
                            <Plus className="size-3.5" aria-hidden />
                            Add &ldquo;{p.companyName.trim()}&rdquo; as a new company
                          </span>
                        )}
                      </button>
                    </li>
                  );
                })}
                <li aria-hidden className="border-t border-line px-3 pt-1.5 pb-1 text-[11px] text-ink-3">↑ ↓ to move · Tab or Enter to pick</li>
              </ul>
            ) : null}
            {p.companyName.trim() && !p.companyId && !openList ? <span className="text-[11.5px] text-ink-3">New company, added when you save</span> : null}
            {p.companyId && p.holder && p.contactId ? <span className="text-[11.5px] text-warn-text">{p.holder} is in touch with this person</span> : null}
          </div>
          <div className="relative flex flex-col gap-1">
            <label htmlFor="ql-person" className="text-[12px] font-medium text-ink-2">Person you spoke to</label>
            <input
              id="ql-person"
              ref={personRef}
              value={p.personName}
              onChange={(e) => {
                dropPicked();
                setP({ ...p, contactId: null, holder: null, personName: e.target.value });
                setPersonOpen(true);
                setPersonHi(null);
              }}
              onFocus={() => setPersonOpen(true)}
              onBlur={() => setTimeout(() => setPersonOpen(false), 120)}
              onKeyDown={(e) => listKeys(e, personOpts, personIdx, setPersonHi, pickPerson, () => setPersonOpen(false))}
              role="combobox"
              aria-expanded={personOpts.length > 0}
              aria-controls="ql-person-list"
              aria-activedescendant={personIdx >= 0 ? `ql-pe-${personIdx}` : undefined}
              aria-autocomplete="list"
              autoComplete="off"
              aria-invalid={err?.field === "person"}
              className={cx(inputCls, err?.field === "person" && "border-bad")}
            />
            {personOpts.length ? (
              <ul id="ql-person-list" role="listbox" className="absolute top-full right-0 left-0 z-20 mt-1 max-h-72 overflow-auto rounded-[4px] border border-line-strong bg-surface py-1 shadow-2">
                <li aria-hidden className="hud px-3 pt-1.5 pb-1 text-[10px] text-ink-3">Saved at {p.companyName}</li>
                {personOpts.map((c, i) => (
                  <li key={c.id} id={`ql-pe-${i}`} role="option" aria-selected={i === personIdx}>
                    <button
                      type="button"
                      tabIndex={-1}
                      onMouseDown={(e) => e.preventDefault()}
                      onMouseEnter={() => setPersonHi(i)}
                      onClick={() => pickPerson(c)}
                      className={cx("flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-[13px]", i === personIdx ? "bg-line" : "hover:bg-line")}
                    >
                      <span className="min-w-0 truncate">
                        <span className="font-medium">{c.name}</span>
                        {c.title ? <span className="text-ink-3"> · {c.title}</span> : null}
                      </span>
                      {c.holderName ? <span className="shrink-0 text-[11.5px] text-warn-text">{c.holderName} has them</span> : <span className="shrink-0 text-[11.5px] text-good-text">Free</span>}
                    </button>
                  </li>
                ))}
                <li aria-hidden className="border-t border-line px-3 pt-1.5 pb-1 text-[11px] text-ink-3">Not listed? Keep typing to add them</li>
              </ul>
            ) : null}
            {p.contactId && p.companyId ? <span className="text-[11.5px] text-good-text">Saved contact{p.holder ? ` · ${p.holder} has them` : ""}</span> : null}
          </div>
          <label className="flex flex-col gap-1">
            <span className="text-[12px] font-medium text-ink-2">Phone</span>
            <input value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" autoComplete="off" className={cx(inputCls, "num")} disabled={!!p.contactId} />
          </label>
        </div>
        {dupe && !p.contactId ? (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-warn/30 bg-warn-soft px-3 py-2 text-[13px] text-warn-text" role="status">
            <span>
              Already saved: <span className="font-semibold">{dupe.contactName}</span> · {dupe.companyName}
              {dupe.holderName ? ` · ${dupe.holderName} has them` : ""}. Saving will log it against them.
            </span>
            <button type="button" onClick={() => pick(dupe)} className="press h-8 rounded-md border border-warn/40 px-2.5 font-semibold">Use this contact</button>
          </div>
        ) : null}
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
