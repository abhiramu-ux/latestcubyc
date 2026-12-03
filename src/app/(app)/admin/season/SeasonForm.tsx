"use client";
import { useState, useTransition } from "react";
import { Field, Input } from "@/components/ui";
import { startNewSeason } from "./actions";

export function SeasonForm() {
  const [name, setName] = useState("");
  const [confirm, setConfirm] = useState("");
  const [startsOn, setStartsOn] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const ready = name.trim().length >= 3 && confirm.trim() === name.trim() && startsOn;
  return (
    <form
      className="grid gap-3 p-4 sm:grid-cols-3"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const r = await startNewSeason({ name, confirm, startsOn });
          setMsg(r.ok ? { ok: true, text: r.message } : { ok: false, text: r.error });
        });
      }}
    >
      <Field label="New season name"><Input value={name} onChange={(e) => setName(e.target.value)} /></Field>
      <Field label="Starts on"><Input type="date" value={startsOn} onChange={(e) => setStartsOn(e.target.value)} /></Field>
      <Field label="Type the name again to confirm"><Input value={confirm} onChange={(e) => setConfirm(e.target.value)} /></Field>
      <div className="flex flex-wrap items-center justify-end gap-3 sm:col-span-3">
        {msg ? <p className={msg.ok ? "text-[13px] text-good-text" : "text-[13px] text-bad-text"} role="status">{msg.text}</p> : null}
        <button type="submit" disabled={!ready || pending} className="press h-9 rounded-md bg-bad px-5 text-[13.5px] font-semibold text-white disabled:opacity-40">
          {pending ? "Starting…" : "Start the new season"}
        </button>
      </div>
    </form>
  );
}
