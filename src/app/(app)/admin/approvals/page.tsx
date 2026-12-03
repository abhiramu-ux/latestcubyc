import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { getLists, getPeople, getSettings } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { formatLakh } from "@/lib/domain/money";
import { StageBadge } from "@/components/ui";
import { ApprovalActions } from "./ApprovalActions";

export const metadata = { title: "Approvals" };

export default async function ApprovalsPage() {
  await requireRole("admin");
  const db = await createClient();
  const [{ data }, lists, settings, people] = await Promise.all([
    db.from("companies").select("id,name,stage,tier,deal_type,lead_id,agreed_cash,agreed_inkind,approval,updated_at").in("approval", ["needed", "approved"]).order("updated_at", { ascending: false }),
    getLists(),
    getSettings(),
    getPeople(),
  ]);
  const name = new Map(people.map((p) => [p.id, p.full_name]));
  const rows = data ?? [];
  const waiting = rows.filter((r) => r.approval === "needed");
  const approved = rows.filter((r) => r.approval === "approved");
  const why = (r: (typeof rows)[number]) => {
    const total = r.agreed_cash + r.agreed_inkind;
    const tier = lists.tiers.find((t) => t.name === r.tier);
    const out: string[] = [];
    if (tier?.brochure_price && total < tier.brochure_price) out.push(`${formatLakh(total)} against a ${formatLakh(tier.brochure_price)} brochure price`);
    if (total && r.agreed_cash / total < settings.min_cash_share) out.push(`${Math.round((r.agreed_cash / total) * 100)}% cash, rule is ${Math.round(settings.min_cash_share * 100)}%`);
    return out.join(" · ") || "Needs a look";
  };

  return (
    <div className="flex flex-col gap-4">
      <div>
        <Link href="/admin" className="mb-1 inline-flex items-center gap-1 text-[12.5px] text-ink-3 hover:text-ink">
          <ChevronLeft className="size-3.5" aria-hidden />Admin
        </Link>
        <h1 className="text-[30px] leading-[1.05] font-extrabold md:text-[34px]">Approvals</h1>
        <p className="mt-0.5 text-[13px] text-ink-3">Deals that come in below the brochure price or under the cash rule wait here for you.</p>
      </div>
      <section className="panel">
        <h2 className="border-b border-line px-4 py-3 sign text-[14px] tracking-[0.06em]">Waiting <span className="num font-normal text-ink-3">{waiting.length}</span></h2>
        {waiting.length ? (
          <ul className="divide-y divide-line">
            {waiting.map((r) => (
              <li key={r.id} className="flex flex-wrap items-start gap-3 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2">
                    <Link href={`/companies/${r.id}`} className="text-[14px] font-medium hover:underline">{r.name}</Link>
                    <StageBadge stage={r.stage} />
                  </p>
                  <p className="mt-0.5 text-[12.5px] text-ink-2">
                    {r.tier ?? "No tier"} · cash {formatLakh(r.agreed_cash)} + in-kind {formatLakh(r.agreed_inkind)} · {r.lead_id ? name.get(r.lead_id) : "Unassigned"}
                  </p>
                  <p className="mt-0.5 text-[12.5px] text-warn-text">{why(r)}</p>
                </div>
                <ApprovalActions id={r.id} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="px-4 py-5 text-[13px] text-ink-3">Nothing waiting. A deal lands here as soon as someone logs one that breaks a rule.</p>
        )}
      </section>
      {approved.length ? (
        <section className="panel">
          <h2 className="border-b border-line px-4 py-3 text-[13px] font-semibold text-ink-2">Approved</h2>
          <ul className="divide-y divide-line">
            {approved.map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-3 px-4 py-2 text-[13px]">
                <Link href={`/companies/${r.id}`} className="truncate hover:underline">{r.name}</Link>
                <span className="num text-[12px] text-ink-3">{formatLakh(r.agreed_cash + r.agreed_inkind)}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
