"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { Badge, Button, Card, Field, Input, Notice, Select, StageBadge, Textarea, cx } from "@/components/ui";
import type { SearchHit } from "@/app/api/search/route";
import type { InteractionKind, Outcome } from "@/lib/types";
import { addDays } from "@/lib/domain/ist";
import { logInteraction } from "./actions";
import { startWork } from "../attendance/actions";

export type LogTarget = {
  company: { id: string; name: string; stage: string; tier: string | null; quoted_cash: number; quoted_inkind: number };
  contact: { id: string; name: string; title: string | null; phone: string | null; holder: string | null; mine: boolean } | null;
};

const KINDS: [InteractionKind, string][] = [["call", "Call"], ["email", "Email"], ["whatsapp", "WhatsApp"], ["meeting", "Meeting"], ["note", "Note"]];

export function LogForm({
  target,
  initialKind,
  outcomes,
  tiers,
  reasons,
  isAdmin,
  startedWork,
  today,
  reply = false,
}: {
  target: LogTarget | null;
  initialKind: InteractionKind;
  /** logging their reply to a WhatsApp message: hides the "no answer" outcomes */
  reply?: boolean;
  outcomes: Outcome[];
  tiers: string[];
  reasons: string[];
  isAdmin: boolean;
  startedWork: boolean;
  today: string;
}) {
  const router = useRouter();
  const [kind, setKind] = useState<InteractionKind>(initialKind);
  const [outcomeKey, setOutcomeKey] = useState<string>("");
  const [done, setDone] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [started, setStarted] = useState(startedWork);
  const [pending, start] = useTransition();

  if (!target) return <Picker />;

  const blockedCall = target.contact && target.contact.holder && !target.contact.mine && !isAdmin;
  const effectiveKind: InteractionKind = blockedCall ? "note" : kind;
  const outcome = outcomes.find((o) => o.key === outcomeKey);
  const choices = reply ? outcomes.filter((o) => o.reminder !== "next_day" && o.key !== "no_reply") : outcomes;
  const isAgree = outcome?.key === "verbal";

  if (done) {
    return (
      <Card className="p-5">
        <p className="text-[15px] font-medium text-good-text">{done}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button variant="primary" onClick={() => router.push(`/companies/${target.company.id}`)}>Open {target.company.name}</Button>
          <Button onClick={() => router.push("/log")}>Log another</Button>
          <Button variant="ghost" onClick={() => router.push("/")}>Back to today</Button>
        </div>
      </Card>
    );
  }

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        const g = (k: string) => (fd.get(k) as string | null) ?? "";
        const money = (k: string) => {
          const s = g(k).replace(/[^\d]/g, "");
          return s ? Number(s) : undefined;
        };
        setErr(null);
        start(async () => {
          if (!started) {
            await startWork();
            setStarted(true);
          }
          const r = await logInteraction({
            companyId: target.company.id,
            contactId: target.contact?.id ?? null,
            kind: effectiveKind,
            outcomeKey: effectiveKind === "note" ? null : outcomeKey,
            notes: g("notes"),
            pickedDate: g("pickedDate") || null,
            quotedCash: money("cash"),
            quotedInkind: money("inkind"),
            tier: g("tier") || null,
            declineReason: g("reason") || null,
            retryNextYear: fd.get("retry") === "on",
            whatsappSent: fd.get("whatsapp") === "on",
          });
          if (r.ok) {
            setDone(r.message);
            router.refresh();
          } else setErr(r.error);
        });
      }}
    >
      <Card className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-[17px] font-semibold">{target.contact ? target.contact.name : target.company.name}</p>
            <p className="truncate text-[13px] text-ink-3">
              {target.contact ? `${target.contact.title ? target.contact.title + " · " : ""}${target.company.name}` : "Company-level entry"}
            </p>
          </div>
          <StageBadge stage={target.company.stage} />
        </div>
        {target.contact?.phone ? (
          <a href={`tel:${target.contact.phone.replace(/[^\d+]/g, "")}`} className="num mt-2 inline-block text-sm text-signal-text underline">{target.contact.phone}</a>
        ) : null}
        {blockedCall ? (
          <div className="mt-3"><Notice tone="warn">{target.contact!.holder} is in touch with this person. You can add a note, and it will show on the timeline as yours.</Notice></div>
        ) : target.contact && !target.contact.holder ? (
          <p className="mt-2 text-[13px] text-ink-3">Free contact. Logging a call claims them for you.</p>
        ) : null}
        <Link href="/log" className="mt-2 inline-block text-[13px] text-ink-3 hover:text-ink">Change</Link>
      </Card>

      {!blockedCall ? (
        <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Type">
          {KINDS.map(([k, label]) => (
            <button
              type="button"
              key={k}
              role="radio"
              aria-checked={kind === k}
              onClick={() => setKind(k)}
              className={cx("h-9 rounded-[4px] border px-3.5 text-sm", kind === k ? "border-signal bg-signal-soft font-medium text-ink" : "border-line-strong bg-surface text-ink-2")}
            >
              {label}
            </button>
          ))}
        </div>
      ) : null}

      {effectiveKind !== "note" ? (
        <fieldset className="flex flex-col gap-1">
          <legend className="mb-1 text-[13px] font-medium text-ink-2">What happened?</legend>
          <div className="grid gap-1.5 sm:grid-cols-2">
            {choices.map((o) => (
              <label
                key={o.key}
                className={cx(
                  "flex min-h-11 cursor-pointer items-center gap-2.5 rounded-[4px] border px-3 py-2 text-sm",
                  outcomeKey === o.key ? "border-signal bg-signal-soft font-medium" : "border-line bg-surface",
                )}
              >
                <input type="radio" name="outcome" value={o.key} checked={outcomeKey === o.key} onChange={() => setOutcomeKey(o.key)} className="sr-only" />
                <span className={cx("hex size-3.5 shrink-0", outcomeKey === o.key ? "bg-signal" : "bg-line-strong")} />
                {o.label}
                {o.target_stage ? <span className="ml-auto hidden text-[11px] text-ink-3 sm:inline">→ {o.target_stage}</span> : null}
              </label>
            ))}
          </div>
        </fieldset>
      ) : null}

      {outcome && (outcome.reminder === "pick_date" || outcome.reminder === "optional_date" || outcome.reminder === "proposal_gap") ? (
        <Field
          label={outcome.reminder === "pick_date" ? "When to follow up" : "Follow up on (optional)"}
          hint={outcome.reminder === "proposal_gap" ? "Leave empty to use the usual gap." : undefined}
        >
          <div className="flex flex-wrap items-center gap-2">
            <Input type="date" name="pickedDate" min={today} required={outcome.reminder === "pick_date"} className="w-auto" id="picked" />
            {[1, 2, 7].map((n) => (
              <button
                key={n}
                type="button"
                className="h-9 rounded-md border border-line-strong px-2.5 text-[13px]"
                onClick={() => {
                  const el = document.getElementById("picked") as HTMLInputElement;
                  el.value = addDays(today, n);
                }}
              >
                {n === 1 ? "Tomorrow" : n === 7 ? "Next week" : `In ${n} days`}
              </button>
            ))}
          </div>
        </Field>
      ) : null}

      {outcome?.needs_amount ? (
        <Card className="grid grid-cols-2 gap-3 p-4">
          <p className="col-span-2 text-[13px] font-medium text-ink-2">{isAgree ? "Agreed amount" : "Amount quoted"}</p>
          <Field label="Cash (₹)"><Input name="cash" inputMode="numeric" className="num" defaultValue={!isAgree && target.company.quoted_cash ? target.company.quoted_cash : ""} /></Field>
          <Field label="In-kind (₹)"><Input name="inkind" inputMode="numeric" className="num" defaultValue={!isAgree && target.company.quoted_inkind ? target.company.quoted_inkind : ""} /></Field>
          <Field label="Package / tier" className="col-span-2">
            <Select name="tier" defaultValue={target.company.tier ?? ""}>
              <option value="">–</option>
              {tiers.map((t) => <option key={t}>{t}</option>)}
            </Select>
          </Field>
        </Card>
      ) : null}

      {effectiveKind === "call" && outcome?.reminder === "next_day" && target.contact ? (
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="whatsapp" className="size-4" /> Sent them a WhatsApp message
        </label>
      ) : null}

      {outcome?.needs_reason ? (
        <Card className="flex flex-col gap-3 p-4">
          <Field label="Why did they say no?">
            <Select name="reason" required defaultValue="">
              <option value="" disabled>Pick a reason</option>
              {reasons.map((r) => <option key={r}>{r}</option>)}
            </Select>
          </Field>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="retry" className="size-4" /> Try them again next year</label>
        </Card>
      ) : null}

      <Field label="Notes">
        <Textarea name="notes" rows={3} />
      </Field>

      {!started ? <p className="text-[13px] text-ink-3">Saving will also mark you as started work for today.</p> : null}
      {err ? <Notice tone="bad">{err}</Notice> : null}
      <Button variant="primary" type="submit" disabled={pending || (effectiveKind !== "note" && !outcomeKey)} className="h-12 text-base">
        {pending ? "Saving…" : "Save"}
      </Button>
    </form>
  );
}

function Picker() {
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<SearchHit[]>([]);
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
    }, 180);
    return () => { clearTimeout(t); ctrl.abort(); };
  }, [q]);
  return (
    <div className="flex flex-col gap-3">
      <Input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Who did you call? Name, company or phone" className="h-12 text-base" />
      {q.trim().length >= 2 ? (
        <Card>
          {hits.length === 0 ? (
            <div className="p-4 text-sm text-ink-2">
              Not found. <Link href="/companies/new" className="font-medium text-signal-text underline">Add the company</Link> first.
            </div>
          ) : (
            <ul>
              {hits.map((h) => (
                <li key={(h.contactId ?? "") + h.companyId} className="border-b border-line last:border-0">
                  <Link href={h.contactId ? `/log?contact=${h.contactId}` : `/companies/${h.companyId}`} className="hoverable flex items-center justify-between gap-3 px-4 py-3">
                    <span className="min-w-0">
                      <span className="block truncate font-medium">{h.contactName ?? h.companyName}</span>
                      <span className="block truncate text-[13px] text-ink-3">{h.contactName ? h.companyName : "Company: open it to pick a person"}</span>
                    </span>
                    {h.contactId ? (h.holderName ? <Badge tone="warn">{h.holderName}</Badge> : <Badge tone="good">Free</Badge>) : null}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      ) : (
        <p className="text-[13px] text-ink-3">Tip: open a contact from your follow-ups and tap Log, and it&apos;ll be filled in for you.</p>
      )}
    </div>
  );
}
