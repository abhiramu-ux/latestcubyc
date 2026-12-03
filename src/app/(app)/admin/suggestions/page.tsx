import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { getPeople } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { istDateOf, shortDay, todayIST } from "@/lib/domain/ist";
import { SuggestionRow } from "./SuggestionRow";

export const metadata = { title: "Lead suggestions" };

export default async function SuggestionsPage() {
  await requireRole("admin");
  const db = await createClient();
  const [{ data }, people] = await Promise.all([
    db.from("lead_suggestions").select("*").order("created_at", { ascending: false }).limit(200),
    getPeople(),
  ]);
  const name = new Map(people.map((p) => [p.id, p.full_name]));
  const today = todayIST();
  const open = (data ?? []).filter((s) => s.status === "open");
  const closed = (data ?? []).filter((s) => s.status !== "open").slice(0, 30);
  return (
    <div className="flex flex-col gap-4">
      <div>
        <Link href="/admin" className="mb-1 inline-flex items-center gap-1 text-[12.5px] text-ink-3 hover:text-ink">
          <ChevronLeft className="size-3.5" aria-hidden />Admin
        </Link>
        <h1 className="text-[30px] leading-[1.05] font-extrabold md:text-[34px]">Lead suggestions</h1>
        <p className="mt-0.5 text-[13px] text-ink-3">Add puts the company on the list, unclaimed, so anyone can call it. Duplicates are caught.</p>
      </div>
      <section className="panel">
        <h2 className="border-b border-line px-4 py-3 sign text-[14px] tracking-[0.06em]">Waiting <span className="num font-normal text-ink-3">{open.length}</span></h2>
        {open.length ? (
          <ul className="divide-y divide-line">
            {open.map((s) => (
              <SuggestionRow key={s.id} s={s} by={name.get(s.author_id) ?? "Someone"} when={shortDay(istDateOf(s.created_at), today)} />
            ))}
          </ul>
        ) : (
          <p className="px-4 py-5 text-[13px] text-ink-3">Nothing waiting. Faculty and the team send leads from More, Suggest a lead.</p>
        )}
      </section>
      {closed.length ? (
        <section className="panel">
          <h2 className="border-b border-line px-4 py-3 text-[13px] font-semibold text-ink-2">Done</h2>
          <ul className="divide-y divide-line">
            {closed.map((s) => (
              <li key={s.id} className="flex items-center justify-between gap-3 px-4 py-2 text-[13px]">
                <span className="truncate">{s.company_name} <span className="text-ink-3">· {name.get(s.author_id)}</span></span>
                <span className={s.status === "accepted" ? "text-[12px] text-good-text" : "text-[12px] text-ink-3"}>{s.status === "accepted" ? "Added" : "Dismissed"}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
