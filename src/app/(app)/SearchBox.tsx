"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { SearchHit } from "@/app/api/search/route";
import { istDateOf, shortDay } from "@/lib/domain/ist";

export function SearchBox() {
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<SearchHit[]>([]);
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (q.trim().length < 2) {
      setHits([]);
      return;
    }
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      try {
        const r = await fetch(`/api/search?q=${encodeURIComponent(q)}`, { signal: ctrl.signal });
        const j = await r.json();
        setHits(j.hits ?? []);
        setOpen(true);
      } catch {}
    }, 180);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [q]);

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  return (
    <div ref={box} className="relative w-full">
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        onFocus={() => hits.length && setOpen(true)}
        onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
        placeholder="Search company, person, phone…"
        aria-label="Search"
        className="h-9 w-full rounded-md border border-line bg-surface px-3 text-ink placeholder:text-ink-3 focus:border-navy focus:outline-none"
      />
      {open && q.trim().length >= 2 ? (
        <div className="absolute right-0 left-0 z-40 mt-1 max-h-[70vh] overflow-auto rounded-lg border border-line bg-surface shadow-[0_8px_24px_-8px_rgba(0,0,0,0.18)] md:left-auto md:w-[420px]">
          {hits.length === 0 ? (
            <p className="px-3 py-4 text-[13px] text-ink-3">Nothing found. Not in the site yet, so it's free to add.</p>
          ) : (
            <ul>
              {hits.map((h) => (
                <li key={(h.contactId ?? "") + h.companyId} className="border-b border-line last:border-0">
                  <Link
                    href={`/companies/${h.companyId}${h.contactId ? `#c-${h.contactId}` : ""}`}
                    onClick={() => setOpen(false)}
                    className="hoverable block px-3 py-2.5"
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="truncate text-sm font-medium">
                        {h.contactName ? `${h.contactName} · ` : ""}
                        <span className={h.contactName ? "font-normal text-ink-2" : ""}>{h.companyName}</span>
                      </span>
                      <span className="shrink-0 text-[12px] text-ink-3">{h.stage}</span>
                    </div>
                    {h.contactId ? (
                      <p className="mt-0.5 truncate text-[13px]">
                        {h.holderName ? (
                          <span className="font-medium text-warn">{h.holderName} is in touch</span>
                        ) : (
                          <span className="text-good">Free to claim</span>
                        )}
                        {h.lastAt ? (
                          <span className="text-ink-3">
                            {" "}· {shortDay(istDateOf(h.lastAt))}
                            {h.lastNote ? ` · ${h.lastNote}` : ""}
                          </span>
                        ) : null}
                      </p>
                    ) : null}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}
    </div>
  );
}
