import { Card } from "@/components/ui";
import { createClient } from "@/lib/supabase/server";
import { istDateOf, istTime, shortDay } from "@/lib/domain/ist";
import { formatINR } from "@/lib/domain/money";

const FIELD: Record<string, string> = {
  stage: "Stage", tier: "Tier", deal_type: "Deal type", category: "Category", lead_id: "Lead",
  quoted_cash: "Quoted cash", quoted_inkind: "Quoted in-kind", agreed_cash: "Agreed cash", agreed_inkind: "Agreed in-kind",
  signed_on: "Signed on", invoice_on: "Invoice on", cash_received: "Cash received", tds: "TDS", paid_on: "Paid on",
  approval: "Approval", decline_reason: "Decline reason", claimed_by: "Contact holder",
};
const MONEY = new Set(["quoted_cash", "quoted_inkind", "agreed_cash", "agreed_inkind", "cash_received", "tds"]);

export async function AuditTrail({ companyId, nameOf }: { companyId: string; nameOf: Record<string, string> }) {
  const db = await createClient();
  const { data: contactIds } = await db.from("contacts").select("id").eq("company_id", companyId);
  const ids = [companyId, ...(contactIds ?? []).map((c) => c.id)];
  const { data } = await db.from("audit_log").select("*").in("row_id", ids).order("at", { ascending: false }).limit(60);
  if (!data?.length) return null;
  const show = (f: string, v: string | null) => {
    if (v === null || v === "") return "–";
    if (MONEY.has(f)) return formatINR(Number(v));
    if (f === "lead_id" || f === "claimed_by") return nameOf[v] ?? "someone";
    return v;
  };
  return (
    <Card>
      <details>
        <summary className="cursor-pointer px-4 py-3 text-[15px] font-semibold">Change history <span className="text-[13px] font-normal text-ink-3">({data.length})</span></summary>
        <ul className="px-4 pb-3 text-[13px]">
          {data.map((a) => (
            <li key={a.id} className="border-t border-line py-2">
              <span className="font-medium">{FIELD[a.field] ?? a.field}</span>{" "}
              <span className="text-ink-3">{show(a.field, a.old_value)}</span> → <span>{show(a.field, a.new_value)}</span>
              <p className="text-[12px] text-ink-3">{a.actor_id ? nameOf[a.actor_id] ?? "Someone" : "System"} · {shortDay(istDateOf(a.at))} {istTime(a.at)}</p>
            </li>
          ))}
        </ul>
      </details>
    </Card>
  );
}
