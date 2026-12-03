import Link from "next/link";
import { requireProfile, isStaff } from "@/lib/auth";
import { getLists, getPeople, getSettings } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { ButtonLink, Money, PageHead, StageBadge, cx } from "@/components/ui";
import { Search } from "lucide-react";
import { daysBetween, istDateOf, shortDay, todayIST } from "@/lib/domain/ist";
import type { Company } from "@/lib/types";
import { ExportMenu } from "@/components/ExportMenu";

export const metadata = { title: "Companies" };

type Row = Company & { contacts: { claimed_by: string | null; next_follow_up: string | null; last_activity_at: string | null }[] };

export default async function CompaniesPage({ searchParams }: PageProps<"/companies">) {
  const me = await requireProfile();
  const sp = await searchParams;
  const one = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : "");
  const f = { stage: one("stage"), category: one("category"), member: one("member"), tier: one("tier"), mine: one("mine"), q: one("q"), retry: one("retry") };

  const [settings, lists, people] = await Promise.all([getSettings(), getLists(), getPeople()]);
  const db = await createClient();
  let query = db
    .from("companies")
    .select("*, contacts(claimed_by,next_follow_up,last_activity_at)")
    .eq("season_id", settings.current_season_id)
    .order("updated_at", { ascending: false })
    .limit(1000);
  if (f.stage) query = query.eq("stage", f.stage);
  if (f.category) query = query.eq("category", f.category);
  if (f.tier) query = query.eq("tier", f.tier);
  if (f.q) query = query.ilike("name", `%${f.q}%`);
  if (f.retry) query = query.eq("retry_next_year", true);
  const [{ data }, { data: stageRows }] = await Promise.all([
    query,
    db.from("companies").select("stage").eq("season_id", settings.current_season_id).limit(5000),
  ]);
  const stageCount = new Map<string, number>();
  for (const r of stageRows ?? []) stageCount.set(r.stage as string, (stageCount.get(r.stage as string) ?? 0) + 1);
  const total = stageRows?.length ?? 0;
  let rows = (data ?? []) as Row[];
  const member = f.mine ? me.id : f.member;
  if (member) rows = rows.filter((r) => r.lead_id === member || r.contacts.some((c) => c.claimed_by === member));

  const nameOf = new Map(people.map((p) => [p.id, p.full_name]));
  const today = todayIST();
  const staffPeople = people.filter((p) => p.role !== "faculty");
  const qs = new URLSearchParams(Object.entries(f).filter(([, v]) => v) as [string, string][]).toString();
  const withStage = (stage: string) => {
    const p = new URLSearchParams(Object.entries({ ...f, stage }).filter(([, v]) => v) as [string, string][]).toString();
    return p ? `/companies?${p}` : "/companies";
  };
  const stagesShown = lists.stages.filter((st) => stageCount.get(st.name) || st.name === f.stage);
  const sel = "h-9 w-[calc(50%-4px)] shrink-0 truncate rounded-md border sm:w-[150px] border-line-strong bg-sunken px-2.5 pr-7 text-[13px] text-ink focus:border-signal focus:outline-none";

  return (
    <div>
      <PageHead
        title="Companies"
        sub={`${rows.length} ${rows.length === 1 ? "company" : "companies"}${qs ? " match these filters" : " this season"}`}
        actions={
          <>
            <ExportMenu dataset="companies" query={qs} />
            {isStaff(me) ? <ButtonLink href="/companies/new">Add company</ButtonLink> : null}
          </>
        }
      />

      <section className="overflow-hidden panel">
        {total ? (
          <nav className="flex gap-1 overflow-x-auto border-b border-line px-2 py-2" aria-label="Stage">
            <Link href={withStage("")} className={cx("press inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md px-2.5 text-[12.5px]", !f.stage ? "bg-raised font-medium text-ink shadow-[inset_0_0_0_1px_var(--line-strong)]" : "text-ink-3 hover:text-ink")}>
              All <span className="num text-ink-3">{total}</span>
            </Link>
            {stagesShown.map((st) => (
              <Link key={st.name} href={withStage(st.name)} className={cx("press inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md px-2.5 text-[12.5px] whitespace-nowrap", f.stage === st.name ? "bg-raised font-medium text-ink shadow-[inset_0_0_0_1px_var(--line-strong)]" : "text-ink-3 hover:text-ink")}>
                {st.name} <span className="num text-ink-3">{stageCount.get(st.name) ?? 0}</span>
              </Link>
            ))}
          </nav>
        ) : null}

        <form className="flex flex-wrap items-center gap-2 border-b border-line px-3 py-2">
          {f.stage ? <input type="hidden" name="stage" value={f.stage} /> : null}
          <label className="relative w-full sm:w-[220px]">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-ink-3" aria-hidden />
            <span className="sr-only">Company name</span>
            <input name="q" defaultValue={f.q} placeholder="Company name" className="h-9 w-full rounded-md border border-line-strong bg-sunken pr-2.5 pl-8 text-[13px] text-ink placeholder:text-ink-3 focus:border-signal focus:outline-none" />
          </label>
          <select name="category" defaultValue={f.category} className={sel} aria-label="Category">
            <option value="">Any category</option>
            {lists.categories.map((c) => <option key={c.name}>{c.name}</option>)}
          </select>
          <select name="tier" defaultValue={f.tier} className={sel} aria-label="Tier">
            <option value="">Any tier</option>
            {lists.tiers.map((t) => <option key={t.name}>{t.name}</option>)}
          </select>
          <select name="member" defaultValue={f.member} className={sel} aria-label="Person">
            <option value="">Anyone</option>
            {staffPeople.map((p) => <option key={p.id} value={p.id}>{p.full_name}</option>)}
          </select>
          {isStaff(me) ? (
            <label className="flex h-9 items-center gap-1.5 px-1 text-[13px] text-ink-2">
              <input type="checkbox" name="mine" value="1" defaultChecked={!!f.mine} className="size-4 accent-[var(--signal)]" /> Mine
            </label>
          ) : null}
          <label className="flex h-9 items-center gap-1.5 px-1 text-[13px] text-ink-2">
            <input type="checkbox" name="retry" value="1" defaultChecked={!!f.retry} className="size-4 accent-[var(--signal)]" /> Retry next year
          </label>
          <span className="ml-auto flex items-center gap-2">
            {qs ? <Link href="/companies" className="text-[12.5px] text-ink-3 hover:text-ink">Clear</Link> : null}
            <button className="press h-9 rounded-md border border-line-strong bg-raised px-3 text-[13px] font-medium hover:bg-line">Apply</button>
          </span>
        </form>

        {rows.length === 0 ? (
          <div className="px-4 py-6 text-[13px] text-ink-3">
            {qs ? (
              <>Nothing matches these filters. <Link href="/companies" className="text-ink underline">Show all</Link></>
            ) : isStaff(me) ? (
              <>Companies land here as the team logs calls. <Link href="/log" className="font-medium text-signal-text underline">Log your first call</Link></>
            ) : (
              "Companies land here as the team logs calls."
            )}
          </div>
        ) : (
          <table className="w-full text-[13px]">
            <thead className="hidden border-b border-line bg-sunken text-left text-[11.5px] text-ink-3 md:table-header-group">
              <tr>
                <th className="px-4 py-1.5 font-medium">Company</th>
                <th className="px-2 py-2 font-medium">Stage</th>
                <th className="px-2 py-2 font-medium">Lead</th>
                <th className="px-2 py-2 text-right font-medium">Quoted</th>
                <th className="px-2 py-2 font-medium">Last activity</th>
                <th className="px-4 py-2 font-medium">Next follow-up</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const last = r.contacts.map((c) => c.last_activity_at).filter(Boolean).sort().at(-1);
                const next = r.contacts.map((c) => c.next_follow_up).filter(Boolean).sort()[0];
                const overdue = next && next < today;
                return (
                  <tr key={r.id} className="hoverable relative block border-b border-line px-4 py-3 last:border-0 md:table-row md:p-0">
                    <td className="block md:table-cell md:px-4 md:py-2">
                      <Link href={`/companies/${r.id}`} className="font-medium after:absolute after:inset-0">{r.name}</Link>
                      <div className="text-[12px] text-ink-3">{[r.category, r.tier].filter(Boolean).join(" · ")}</div>
                    </td>
                    <td className="inline-block pt-1 md:table-cell md:px-2 md:py-2"><StageBadge stage={r.stage} /></td>
                    <td className="ml-2 inline-block text-[13px] text-ink-2 md:ml-0 md:table-cell md:px-2 md:py-2">{r.lead_id ? nameOf.get(r.lead_id) : <span className="text-ink-3">Unassigned</span>}</td>
                    <td className="hidden text-right md:table-cell md:px-2 md:py-2"><Money value={r.quoted_cash + r.quoted_inkind || null} short /></td>
                    <td className="hidden text-[13px] text-ink-2 md:table-cell md:px-2 md:py-2">{last ? shortDay(istDateOf(last), today) : <span className="text-ink-3">–</span>}</td>
                    <td className={cx("hidden text-[13px] md:table-cell md:px-4 md:py-2", overdue ? "font-medium text-bad-text" : "text-ink-2")}>
                      {next ? (overdue ? `${daysBetween(next, today)}d overdue` : shortDay(next, today)) : <span className="text-ink-3">–</span>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}
