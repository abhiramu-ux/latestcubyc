import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { cx } from "@/components/ui";
import { KeywordEditor, ListEditor, type Row } from "./ListEditor";

export const metadata = { title: "Lists" };

const TABS = [
  ["outcomes", "Call outcomes", "The buttons under What happened. Each one can move the company to a stage and set a follow-up."],
  ["categories", "Categories", "Kinds of company. Exclusive means one signed sponsor per category; Do not pitch warns before adding one."],
  ["tiers", "Tiers and prices", "Sponsorship levels with the brochure price and how many slots there are."],
  ["decline_reasons", "Decline reasons", "Picked when a company says no."],
  ["lead_sources", "Lead sources", "Where a company came from."],
  ["deal_types", "Deal types", "Sponsorship, general partner and the like."],
  ["keywords", "Do-not-pitch words", "A company whose name contains one of these gets a warning before it is added."],
] as const;

export default async function ListsPage({ searchParams }: PageProps<"/admin/lists">) {
  await requireRole("admin");
  const sp = await searchParams;
  const tab = (TABS.find(([id]) => id === sp.tab) ?? TABS[0])[0];
  const meta = TABS.find(([id]) => id === tab)!;
  const db = await createClient();
  const [rows, stages, uses] = await Promise.all([
    tab === "keywords"
      ? db.from("do_not_pitch_keywords").select("id,keyword").order("keyword")
      : db.from(tab).select("*").order("position"),
    db.from("stages").select("name").order("position"),
    db.from("companies").select("category,tier,decline_reason,source,deal_type"),
  ]);
  const col = { categories: "category", tiers: "tier", decline_reasons: "decline_reason", lead_sources: "source", deal_types: "deal_type" } as Record<string, string>;
  const count = new Map<string, number>();
  if (col[tab]) for (const c of uses.data ?? []) { const v = (c as Record<string, string | null>)[col[tab]]; if (v) count.set(v, (count.get(v) ?? 0) + 1); }

  return (
    <div className="flex flex-col gap-4">
      <div>
        <Link href="/admin" className="mb-1 inline-flex items-center gap-1 text-[12.5px] text-ink-3 hover:text-ink">
          <ChevronLeft className="size-3.5" aria-hidden />Admin
        </Link>
        <h1 className="text-[30px] leading-[1.05] font-extrabold md:text-[34px]">Lists</h1>
        <p className="mt-0.5 text-[13px] text-ink-3">Renaming carries the new name onto every company that used the old one.</p>
      </div>
      <div className="grid items-start gap-4 lg:grid-cols-[220px_minmax(0,1fr)]">
        <nav className="flex gap-1 overflow-x-auto lg:flex-col" aria-label="Lists">
          {TABS.map(([id, label]) => (
            <Link
              key={id}
              href={`/admin/lists?tab=${id}`}
              aria-current={id === tab ? "page" : undefined}
              className={cx("press flex h-9 shrink-0 items-center rounded-md px-3 text-[13px] whitespace-nowrap", id === tab ? "bg-raised font-medium text-ink shadow-[inset_0_0_0_1px_var(--line-strong)]" : "text-ink-3 hover:text-ink")}
            >
              {label}
            </Link>
          ))}
        </nav>
        <section className="min-w-0 panel">
          <header className="border-b border-line px-4 py-3">
            <h2 className="sign text-[14px] tracking-[0.06em]">{meta[1]}</h2>
            <p className="mt-0.5 text-[12.5px] text-ink-3">{meta[2]}</p>
          </header>
          {tab === "keywords" ? (
            <KeywordEditor rows={(rows.data ?? []) as { id: string; keyword: string }[]} />
          ) : (
            <ListEditor
              key={tab}
              table={tab}
              rows={((rows.data ?? []) as Row[]).map((r) => ({ ...r, uses: count.get((r.name ?? r.label) as string) ?? 0 }))}
              stages={(stages.data ?? []).map((s) => s.name as string)}
            />
          )}
        </section>
      </div>
    </div>
  );
}
