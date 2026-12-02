"use client";
import { useState, useTransition } from "react";
import { Button, Card, Field, Input, Notice, Textarea } from "@/components/ui";
import type { DailyReport } from "@/lib/types";
import { saveDailyReport } from "./actions";

export function ReportForm({ day, calls, initial }: { day: string; calls: number; initial: DailyReport | null }) {
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        const v = Object.fromEntries(new FormData(e.currentTarget));
        start(async () => {
          const r = await saveDailyReport({ ...v, day });
          setMsg(r.ok ? { ok: true, text: "Saved." } : { ok: false, text: r.error ?? "Could not save" });
        });
      }}
    >
      <Card className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-4">
        <div className="col-span-2 flex items-baseline justify-between rounded-lg bg-sunken px-3 py-2 sm:col-span-4">
          <span className="text-sm text-ink-2">Calls made (from your logs)</span>
          <span className="num text-[20px] font-semibold">{calls}</span>
        </div>
        <Field label="Emails sent"><Input name="emails_sent" inputMode="numeric" defaultValue={initial?.emails_sent ?? ""} className="num" /></Field>
        <Field label="Follow-ups sent"><Input name="followups_sent" inputMode="numeric" defaultValue={initial?.followups_sent ?? ""} className="num" /></Field>
        <Field label="Replies received"><Input name="replies" inputMode="numeric" defaultValue={initial?.replies ?? ""} className="num" /></Field>
        <Field label="Meetings booked"><Input name="meetings" inputMode="numeric" defaultValue={initial?.meetings ?? ""} className="num" /></Field>
        <Field label="In discussion – cash (₹)" className="col-span-2"><Input name="discuss_cash" inputMode="numeric" defaultValue={initial?.discuss_cash || ""} className="num" /></Field>
        <Field label="In discussion – in-kind (₹)" className="col-span-2"><Input name="discuss_inkind" inputMode="numeric" defaultValue={initial?.discuss_inkind || ""} className="num" /></Field>
        <Field label="Highlights for the day" className="col-span-2 sm:col-span-4">
          <Textarea name="highlights" rows={3} defaultValue={initial?.highlights ?? ""} placeholder="e.g. Sent proposals on WhatsApp and mail" />
        </Field>
      </Card>
      {msg ? <Notice tone={msg.ok ? "good" : "bad"}>{msg.text}</Notice> : null}
      <Button variant="primary" type="submit" disabled={pending} className="self-start px-6">{pending ? "Saving…" : initial ? "Update report" : "Save report"}</Button>
    </form>
  );
}
