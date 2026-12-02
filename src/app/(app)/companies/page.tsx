import Link from "next/link";
import { requireProfile, isStaff } from "@/lib/auth";
import { getLists, getPeople, getSettings } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { ButtonLink, Card, Empty, Money, PageHead, Select, StageBadge, cx } from "@/components/ui";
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
  const { data } = await query;
  let rows = (data ?? []) as Row[];
  const member = f.mine ? me.id : f.member;
  if (member) rows = rows.filter((r) => r.lead_id === member || r.contacts.some((c) => c.claimed_by === member));

  const nameOf = new Map(people.map((p) => [p.id, p.full_name]));
  const today = todayIST();
  const staffPeople = people.filter((p) => p.role !== "faculty");
  const qs = new URLSearchParams(Object.entries(f).filter(([, v]) => v) as [string, string][]).toString();

  return (
    <div>
      <PageHead
        title="Companies"
        sub={`${rows.length} ${rows.length === 1 ? "company" : "companies"}${qs ? " match these filters" : " this season"}`}
        actions={
          <>
            <ExportMenu dataset="companies" query={qs} />
            {isStaff(me) ? <ButtonLink href="/companies/new" variant="primary">Add company</ButtonLink> : null}
          </>
        }
      />

      <form className="mb-4 grid grid-cols-2 gap-2 md:flex md:flex-wrap md:items-center">
        <input name="q" defaultValue={f.q} placeholder="Filter by name" className="col-span-2 h-10 rounded-md border border-line-strong bg-surface px-3 md:h-9 md:w-48" />
        <Select name="stage" defaultValue={f.stage} className="md:w-48">
          <option value="">All stages</option>
          {lists.stages.map((s) => <option key={s.name}>{s.name}</option>)}
        </Select>
        <Select name="category" defaultValue={f.category} className="md:w-52">
          <option value="">All categories</option>
          {lists.categories.map((c) => <option key={c.name}>{c.name}</option>)}
        </Select>
        <Select name="tier" defaultValue={f.tier} className="md:w-48">
          <option value="">All tiers</option>
          {lists.tiers.map((t) => <option key={t.name}>{t.name}</option>)}
        </Select>
        <Select name="member" defaultValue={f.member} className="md:w-44">
          <option value="">Everyone</option>
          {staffPeople.map((p) => <option key={p.id} value={p.id}>{p.full_name}</option>)}
        </Select>
        <div className="col-span-2 flex items-center gap-3 md:col-span-1">
          {isStaff(me) ? (
            <label className="flex items-center gap-1.5 text-sm text-ink-2">
              <input type="checkbox" name="mine" value="1" defaultChecked={!!f.mine} className="size-4" /> Mine
            </label>
          ) : null}
          <label className="flex items-center gap-1.5 text-sm text-ink-2">
            <input type="checkbox" name="retry" value="1" defaultChecked={!!f.retry} className="size-4" /> Try again next year
          </label>
          <button className="h-9 rounded-md border border-line-strong bg-surface px-3 text-sm">Apply</button>
          {qs ? <Link href="/companies" className="text-sm text-ink-3 hover:text-ink">Clear</Link> : null}
        </div>
      </form>

      <Card className="overflow-hidden">
        {rows.length === 0 ? (
          <Empty title={qs ? "No companies match these filters" : "No companies yet"}>
            {qs ? null : "Add one, or ask an admin to upload your spreadsheet."}
          </Empty>
        ) : (
          <table className="w-full text-sm">
            <thead className="hidden border-b border-line bg-sunken text-left text-[12px] text-ink-3 md:table-header-group">
              <tr>
                <th className="px-4 py-2 font-medium">Company</th>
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
                    <td className="block md:table-cell md:px-4 md:py-2.5">
                      <Link href={`/companies/${r.id}`} className="font-medium after:absolute after:inset-0">{r.name}</Link>
                      <div className="text-[12px] text-ink-3">{[r.category, r.tier].filter(Boolean).join(" · ")}</div>
                    </td>
                    <td className="inline-block pt-1 md:table-cell md:px-2 md:py-2.5"><StageBadge stage={r.stage} /></td>
                    <td className="ml-2 inline-block text-[13px] text-ink-2 md:ml-0 md:table-cell md:px-2 md:py-2.5">{r.lead_id ? nameOf.get(r.lead_id) : <span className="text-ink-3">Unassigned</span>}</td>
                    <td className="hidden text-right md:table-cell md:px-2 md:py-2.5"><Money value={r.quoted_cash + r.quoted_inkind || null} short /></td>
                    <td className="hidden text-[13px] text-ink-2 md:table-cell md:px-2 md:py-2.5">{last ? shortDay(istDateOf(last), today) : <span className="text-ink-3">–</span>}</td>
                    <td className={cx("hidden text-[13px] md:table-cell md:px-4 md:py-2.5", overdue ? "font-medium text-bad" : "text-ink-2")}>
                      {next ? (overdue ? `${daysBetween(next, today)}d overdue` : shortDay(next, today)) : <span className="text-ink-3">–</span>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  );
}
