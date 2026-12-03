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
        className="press inline-flex h-10 items-center gap-1 rounded-md border border-line-strong bg-surface px-3 text-[13px] font-medium hover:bg-raised md:h-9"
        aria-expanded={open}
      >
        Download
      </button>
      {open ? (
        <div className="absolute right-0 z-20 mt-1 w-40 overflow-hidden rounded-[4px] border border-line-strong bg-surface shadow-2">
          <a href={href("xlsx")} className="block px-3 py-2 text-[13px] hover:bg-line">Excel (.xlsx)</a>
          <a href={href("csv")} className="block px-3 py-2 text-[13px] hover:bg-line">CSV</a>
        </div>
      ) : null}
    </div>
  );
}
