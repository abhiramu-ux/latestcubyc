"use client";
import { useRef, useState, useTransition } from "react";
import { Check } from "lucide-react";
import { Field, Input, Textarea } from "@/components/ui";
import { suggestLead } from "./actions";

export function SuggestForm() {
  const ref = useRef<HTMLFormElement>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  return (
    <form
      ref={ref}
      className="panel"
      onSubmit={(e) => {
        e.preventDefault();
        const v = Object.fromEntries(new FormData(e.currentTarget));
        start(async () => {
          const r = await suggestLead(v);
          setMsg(r.ok ? { ok: true, text: "Sent. Thank you." } : { ok: false, text: r.error });
          if (r.ok) ref.current?.reset();
        });
      }}
    >
      <div className="grid gap-3 p-4 sm:grid-cols-2">
        <Field label="Company" className="sm:col-span-2"><Input name="company_name" required /></Field>
        <Field label="Person to talk to"><Input name="person" /></Field>
        <Field label="Their designation or link"><Input name="linkedin" /></Field>
        <Field label="Phone"><Input name="phone" inputMode="tel" className="num" /></Field>
        <Field label="Email"><Input name="email" inputMode="email" /></Field>
        <Field label="Anything the caller should know" className="sm:col-span-2"><Textarea name="note" rows={3} /></Field>
      </div>
      <div className="flex items-center justify-end gap-3 border-t border-line px-4 py-3">
        {msg ? (
          <span className={msg.ok ? "flex items-center gap-1.5 text-[13px] text-good-text" : "text-[13px] text-bad-text"} role="status">
            {msg.ok ? <Check className="size-4" aria-hidden /> : null}{msg.text}
          </span>
        ) : null}
        <button type="submit" disabled={pending} className="press h-9 rounded-md bg-signal px-5 text-[13.5px] font-semibold text-signal-ink hover:brightness-105 disabled:opacity-60">
          {pending ? "Sending…" : "Send suggestion"}
        </button>
      </div>
    </form>
  );
}
