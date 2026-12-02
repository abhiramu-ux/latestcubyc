"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button, Field, Input, Notice, Select, Textarea } from "@/components/ui";
import { Sheet } from "@/components/Sheet";
import type { Company } from "@/lib/types";
import { updateCompany } from "../actions";

type Lists = { stages: string[]; categories: string[]; tiers: string[]; dealTypes: string[]; sources: string[]; reasons: string[] };

export function CompanyEditor({ company: c, lists }: { company: Company; lists: Lists }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const opt = (xs: string[], blank = true) => (
    <>
      {blank ? <option value="">–</option> : null}
      {xs.map((x) => <option key={x}>{x}</option>)}
    </>
  );
  return (
    <>
      <Button onClick={() => setOpen(true)}>Edit deal</Button>
      <Sheet open={open} onClose={() => setOpen(false)} title={`Edit ${c.name}`} wide>
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            const v: Record<string, unknown> = Object.fromEntries(fd);
            v.retry_next_year = fd.get("retry_next_year") === "on";
            for (const k of ["quoted_cash", "quoted_inkind", "agreed_cash", "agreed_inkind", "cash_received", "tds"]) v[k] = String(v[k] || "0").replace(/[^\d]/g, "") || "0";
            start(async () => {
              const r = await updateCompany(c.id, v);
              if (r.ok) { setOpen(false); router.refresh(); } else setErr(r.error ?? "Could not save");
            });
          }}
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Company name" className="sm:col-span-2"><Input name="name" defaultValue={c.name} required /></Field>
            <Field label="Stage"><Select name="stage" defaultValue={c.stage}>{opt(lists.stages, false)}</Select></Field>
            <Field label="Deal type"><Select name="deal_type" defaultValue={c.deal_type}>{opt(lists.dealTypes, false)}</Select></Field>
            <Field label="Package / tier"><Select name="tier" defaultValue={c.tier ?? ""}>{opt(lists.tiers)}</Select></Field>
            <Field label="Category"><Select name="category" defaultValue={c.category ?? ""}>{opt(lists.categories)}</Select></Field>
            <Field label="Found via"><Select name="source" defaultValue={c.source ?? ""}>{opt(lists.sources)}</Select></Field>
            <Field label="Decline reason"><Select name="decline_reason" defaultValue={c.decline_reason ?? ""}>{opt(lists.reasons)}</Select></Field>
          </div>

          <fieldset className="grid grid-cols-2 gap-3 rounded-md border border-line p-3">
            <legend className="px-1 text-[13px] font-medium text-ink-2">Money (₹, whole rupees)</legend>
            <Field label="Quoted – cash"><Input name="quoted_cash" inputMode="numeric" defaultValue={c.quoted_cash || ""} className="num" /></Field>
            <Field label="Quoted – in-kind"><Input name="quoted_inkind" inputMode="numeric" defaultValue={c.quoted_inkind || ""} className="num" /></Field>
            <Field label="Agreed – cash"><Input name="agreed_cash" inputMode="numeric" defaultValue={c.agreed_cash || ""} className="num" /></Field>
            <Field label="Agreed – in-kind"><Input name="agreed_inkind" inputMode="numeric" defaultValue={c.agreed_inkind || ""} className="num" /></Field>
            <Field label="Cash received"><Input name="cash_received" inputMode="numeric" defaultValue={c.cash_received || ""} className="num" /></Field>
            <Field label="TDS deducted"><Input name="tds" inputMode="numeric" defaultValue={c.tds || ""} className="num" /></Field>
          </fieldset>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Field label="Agreement signed on"><Input type="date" name="signed_on" defaultValue={c.signed_on ?? ""} /></Field>
            <Field label="Invoice raised on"><Input type="date" name="invoice_on" defaultValue={c.invoice_on ?? ""} /></Field>
            <Field label="Payment received on"><Input type="date" name="paid_on" defaultValue={c.paid_on ?? ""} /></Field>
          </div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="retry_next_year" defaultChecked={c.retry_next_year} className="size-4" /> Try again next year</label>
          <Field label="Notes"><Textarea name="notes" defaultValue={c.notes ?? ""} rows={3} /></Field>
          <p className="text-[12px] text-ink-3">Every change to stage, money and dates is recorded with your name.</p>
          {err ? <Notice tone="bad">{err}</Notice> : null}
          <Button variant="primary" type="submit" disabled={pending}>{pending ? "Saving…" : "Save"}</Button>
        </form>
      </Sheet>
    </>
  );
}
