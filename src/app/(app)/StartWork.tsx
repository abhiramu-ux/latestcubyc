"use client";
import { useState, useTransition } from "react";
import { Play } from "lucide-react";
import { istTime } from "@/lib/domain/ist";
import { startWork } from "./attendance/actions";

export function StartWork({ startedAt }: { startedAt: string | null }) {
  const [at, setAt] = useState(startedAt);
  const [pending, start] = useTransition();
  if (at) {
    return (
      <p className="inline-flex h-9 items-center gap-2 rounded-md border border-good/25 bg-good-soft px-3 text-[13px] text-good-text">
        <span className="size-1.5 rounded-full bg-good" aria-hidden />
        Started work at <span className="num font-semibold">{istTime(at)}</span>
      </p>
    );
  }
  return (
    <button
      onClick={() => start(async () => setAt((await startWork()).startedAt))}
      disabled={pending}
      className="press inline-flex h-10 w-full items-center justify-center gap-2 rounded-md bg-signal px-5 text-[14px] font-semibold text-signal-ink hover:brightness-105 disabled:opacity-60 sm:w-auto"
    >
      <Play className="size-4 fill-current" aria-hidden />
      {pending ? "Marking you in…" : "Start work"}
    </button>
  );
}
