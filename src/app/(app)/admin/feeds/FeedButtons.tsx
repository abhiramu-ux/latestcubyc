"use client";
import { useState, useTransition } from "react";
import { createFeed, revokeFeed } from "./actions";

export function FeedButtons({ dataset, revokeId }: { dataset: string; revokeId?: string }) {
  const [sure, setSure] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const run = (fn: () => Promise<{ ok: boolean; error?: string }>) => start(async () => { const r = await fn(); setErr(r.ok ? null : r.error ?? "Failed"); });
  if (err) return <span className="text-[12.5px] text-bad-text">{err}</span>;
  if (!revokeId)
    return (
      <button type="button" disabled={pending} onClick={() => run(() => createFeed(dataset))} className="press h-8 rounded-md border border-line-strong bg-raised px-3 text-[12.5px] font-medium hover:bg-line disabled:opacity-60">
        {pending ? "Making…" : "Make a feed link"}
      </button>
    );
  return sure ? (
    <span className="flex items-center gap-1.5 text-[12.5px]">
      <button type="button" disabled={pending} onClick={() => run(() => revokeFeed(revokeId))} className="press h-8 rounded-md bg-bad px-2.5 font-semibold text-white">Turn off link</button>
      <button type="button" onClick={() => setSure(false)} className="h-8 px-1 text-ink-3 hover:text-ink">Keep</button>
    </span>
  ) : (
    <button type="button" onClick={() => setSure(true)} className="press h-8 rounded-md border border-line-strong px-2.5 text-[12.5px] text-ink-2 hover:bg-raised">Turn off</button>
  );
}
