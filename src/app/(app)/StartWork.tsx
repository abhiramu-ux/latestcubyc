"use client";
import { useState, useTransition } from "react";
import { istTime } from "@/lib/domain/ist";
import { startWork } from "./attendance/actions";

export function StartWork({ startedAt }: { startedAt: string | null }) {
  const [at, setAt] = useState(startedAt);
  const [pending, start] = useTransition();
  if (at) {
    return (
      <p className="text-sm text-ink-2">
        <span className="mr-1.5 inline-block size-2 rounded-full bg-good align-middle" />
        Started work at <span className="num font-medium text-ink">{istTime(at)}</span>
      </p>
    );
  }
  return (
    <button
      onClick={() => start(async () => setAt((await startWork()).startedAt))}
      disabled={pending}
      className="flex h-14 w-full items-center justify-center rounded-lg bg-navy text-base font-semibold text-navy-ink transition-[filter] hover:brightness-110 active:brightness-95 disabled:opacity-60 sm:w-auto sm:px-8"
    >
      {pending ? "Marking…" : "Start work"}
    </button>
  );
}
