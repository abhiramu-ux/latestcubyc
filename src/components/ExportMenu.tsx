"use client";
import { useEffect, useRef, useState } from "react";

export function ExportMenu({ dataset, query = "" }: { dataset: string; query?: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const close = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);
  const href = (fmt: string) => `/api/export/${dataset}?format=${fmt}${query ? `&${query}` : ""}`;
  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className="inline-flex h-10 items-center gap-1 rounded-md border border-line-strong bg-surface px-3.5 text-sm font-medium md:h-9"
        aria-expanded={open}
      >
        Download
      </button>
      {open ? (
        <div className="absolute right-0 z-20 mt-1 w-40 overflow-hidden rounded-md border border-line bg-surface shadow-[0_8px_24px_-8px_rgba(0,0,0,0.18)]">
          <a href={href("xlsx")} className="hoverable block px-3 py-2 text-sm">Excel (.xlsx)</a>
          <a href={href("csv")} className="hoverable block px-3 py-2 text-sm">CSV</a>
        </div>
      ) : null}
    </div>
  );
}
