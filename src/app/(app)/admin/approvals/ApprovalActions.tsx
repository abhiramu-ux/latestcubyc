"use client";
import { useState, useTransition } from "react";
import { decideApproval } from "../../companies/safeguard-actions";

export function ApprovalActions({ id }: { id: string }) {
  const [comment, setComment] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const decide = (ok: boolean) =>
    start(async () => {
      try {
        await decideApproval(id, ok, comment);
      } catch (e) {
        setErr(e instanceof Error ? e.message : "Could not save.");
      }
    });
  return (
    <div className="flex w-full flex-col gap-2 sm:w-[340px]">
      <input value={comment} onChange={(e) => setComment(e.target.value)} aria-label="Note for the team" placeholder="Note for the team (optional)" className="h-8 rounded-md border border-line-strong bg-sunken px-2.5 text-[13px] focus:border-signal focus:outline-none" />
      <div className="flex justify-end gap-2">
        <button type="button" disabled={pending} onClick={() => decide(false)} className="press h-8 rounded-md border border-line-strong px-3 text-[12.5px] text-ink-2 hover:bg-raised disabled:opacity-60">Send back</button>
        <button type="button" disabled={pending} onClick={() => decide(true)} className="press h-8 rounded-md bg-signal px-3 text-[12.5px] font-semibold text-signal-ink hover:brightness-105 disabled:opacity-60">Approve</button>
      </div>
      {err ? <p className="text-[12.5px] text-bad-text">{err}</p> : null}
    </div>
  );
}
