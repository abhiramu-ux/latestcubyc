"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { SearchHit } from "@/app/api/search/route";
import { Search } from "lucide-react";
import { StageBadge } from "@/components/ui";
import { istDateOf, shortDay } from "@/lib/domain/ist";

export function SearchBox({ tone = "page" }: { tone?: "page" | "rail" }) {
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<SearchHit[]>([]);
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (q.trim().length < 2) {
      const t = setTimeout(() => setHits([]), 0);
      return () => clearTimeout(t);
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
      <Search className={`pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 ${tone === "rail" ? "text-rail-ink-2" : "text-ink-3"}`} aria-hidden />
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        onFocus={() => hits.length && setOpen(true)}
        onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
        placeholder="Find a company or person"
        aria-label="Search"
        className={tone === "rail" ? "h-10 w-full rounded-[4px] border border-rail-line bg-rail-2/70 pr-3 pl-9 text-[13.5px] text-rail-ink placeholder:text-rail-ink-2 transition-colors hover:border-rail-ink-2/50 focus:border-signal focus:outline-none" : "h-10 w-full rounded-[4px] border border-line-strong bg-sunken pr-3 pl-9 text-[14px] text-ink placeholder:text-ink-3 transition-colors hover:border-ink-3 focus:border-signal focus:outline-none"}
      />
      {open && q.trim().length >= 2 ? (
        <div className="absolute right-0 left-0 z-40 mt-1 max-h-[70vh] overflow-auto rounded-[6px] border border-line-strong bg-surface text-ink shadow-2 lg:right-auto lg:w-[420px]">
          {hits.length === 0 ? (
            <p className="px-3 py-4 text-[13px] text-ink-3">Nothing found. Not in the site yet, so it&apos;s free to add.</p>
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
                      <span className="shrink-0"><StageBadge stage={h.stage} /></span>
                    </div>
                    {h.contactId ? (
                      <p className="mt-0.5 truncate text-[13px]">
                        {h.holderName ? (
                          <span className="font-medium text-warn-text">{h.holderName} is in touch</span>
                        ) : (
                          <span className="text-good-text">Free to claim</span>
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
