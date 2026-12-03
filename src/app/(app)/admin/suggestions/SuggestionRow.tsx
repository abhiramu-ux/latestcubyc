"use client";
import { useState, useTransition } from "react";
import { acceptSuggestion, dismissSuggestion } from "../../suggest/actions";

type S = { id: string; company_name: string; person: string | null; phone: string | null; email: string | null; linkedin: string | null; note: string | null };

export function SuggestionRow({ s, by, when }: { s: S; by: string; when: string }) {
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const act = (fn: () => Promise<{ ok: boolean; error?: string; message?: string }>) =>
    start(async () => {
      const r = await fn();
      setMsg(r.ok ? { ok: true, text: r.message ?? "Done." } : { ok: false, text: r.error ?? "Could not do that." });
    });
  return (
    <li className="flex flex-wrap items-start gap-3 px-4 py-3">
      <div className="min-w-0 flex-1">
        <p className="text-[14px] font-medium">{s.company_name}</p>
        <p className="text-[12.5px] text-ink-2">{[s.person, s.phone, s.email, s.linkedin].filter(Boolean).join(" · ") || "No person given"}</p>
        {s.note ? <p className="mt-0.5 text-[12.5px] text-ink-3">{s.note}</p> : null}
        <p className="mt-0.5 text-[12px] text-ink-3">From {by}, {when}</p>
        {msg ? <p className={msg.ok ? "mt-1 text-[12.5px] text-good-text" : "mt-1 text-[12.5px] text-bad-text"}>{msg.text}</p> : null}
      </div>
      <div className="flex gap-2">
        <button type="button" disabled={pending} onClick={() => act(() => dismissSuggestion(s.id))} className="press h-8 rounded-md border border-line-strong px-3 text-[12.5px] text-ink-2 hover:bg-raised disabled:opacity-60">Dismiss</button>
        <button type="button" disabled={pending} onClick={() => act(() => acceptSuggestion(s.id))} className="press h-8 rounded-md bg-signal px-3 text-[12.5px] font-semibold text-signal-ink hover:brightness-105 disabled:opacity-60">Add to list</button>
      </div>
    </li>
  );
}
