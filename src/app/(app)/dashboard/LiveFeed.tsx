"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { browserClient } from "@/lib/supabase/client";
import { istDateOf, istTime, shortDay } from "@/lib/domain/ist";

type Row = {
  id: string;
  kind: string;
  outcome_key: string | null;
  notes: string | null;
  created_at: string;
  member: { full_name: string } | null;
  company: { id: string; name: string } | null;
  contact: { name: string } | null;
};

const SELECT = "id,kind,outcome_key,notes,created_at,member:profiles(full_name),company:companies(id,name),contact:contacts(name)";

export function LiveFeed() {
  const [rows, setRows] = useState<Row[]>([]);
  const [outcomes, setOutcomes] = useState<Record<string, string>>({});

  useEffect(() => {
    const db = browserClient();
    let alive = true;
    const load = async () => {
      const { data } = await db.from("interactions").select(SELECT).order("created_at", { ascending: false }).limit(25);
      if (alive) setRows((data ?? []) as unknown as Row[]);
    };
    load();
    db.from("outcomes").select("key,label").then(({ data }: { data: { key: string; label: string }[] | null }) => {
      if (alive) setOutcomes(Object.fromEntries((data ?? []).map((o) => [o.key, o.label])));
    });
    const ch = db.channel("feed").on("postgres_changes", { event: "INSERT", schema: "public", table: "interactions" }, load).subscribe();
    return () => {
      alive = false;
      db.removeChannel(ch);
    };
  }, []);

  return (
    <section className="panel">
      <div className="flex items-center justify-between border-b border-line px-4 py-3">
        <h2 className="sign text-[14px] tracking-[0.06em]">Team activity</h2>
        <span className="flex items-center gap-1.5 text-[12px] text-ink-3"><span className="size-1.5 rounded-full bg-good" />Live</span>
      </div>
      {rows.length === 0 ? (
        <p className="px-4 py-5 text-[13px] text-ink-3">Every call the team logs shows up here as it happens.</p>
      ) : (
        <ul className="max-h-[460px] divide-y divide-line overflow-auto">
          {rows.map((r) => (
            <li key={r.id} className="px-4 py-2.5 text-[13px]">
              <p>
                <span className="font-medium">{r.member?.full_name ?? "Someone"}</span>
                <span className="text-ink-2">
                  {" "}{r.kind === "note" ? "noted on" : `${r.kind === "call" ? "called" : r.kind === "meeting" ? "met" : r.kind === "email" ? "emailed" : "messaged"}`}{" "}
                </span>
                {r.contact ? <span>{r.contact.name}, </span> : null}
                {r.company ? <Link href={`/companies/${r.company.id}`} className="font-medium hover:underline">{r.company.name}</Link> : null}
                {r.outcome_key ? <span className="text-ink-2"> · {outcomes[r.outcome_key] ?? r.outcome_key}</span> : null}
              </p>
              {r.notes ? <p className="mt-0.5 line-clamp-2 text-ink-3">{r.notes}</p> : null}
              <p className="num mt-0.5 text-[11.5px] text-ink-3">{shortDay(istDateOf(r.created_at))} {istTime(r.created_at)}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
