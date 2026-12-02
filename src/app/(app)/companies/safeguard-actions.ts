"use server";
import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { getLists, getSettings } from "@/lib/data";
import { needsApproval } from "@/lib/domain/safeguards";
import { createClient } from "@/lib/supabase/server";
import { adminClient } from "@/lib/supabase/admin";
import { todayIST } from "@/lib/domain/ist";

/** Sets approval to 'needed' when a deal breaks the cash rule or brochure price; clears it when it no longer does. */
export async function refreshApproval(companyId: string) {
  await requireRole("admin", "member");
  const db = adminClient();
  const { data: c } = await db.from("companies").select("agreed_cash,agreed_inkind,deal_type,tier,approval").eq("id", companyId).single();
  if (!c) return;
  const [{ tiers }, settings] = await Promise.all([getLists(), getSettings()]);
  const need = needsApproval(c, tiers.find((t) => t.name === c.tier), settings);
  const next = need ? (c.approval === "approved" ? "approved" : "needed") : "none";
  if (next !== c.approval) await db.from("companies").update({ approval: next }).eq("id", companyId);
}

export async function decideApproval(companyId: string, approve: boolean, comment: string) {
  const me = await requireRole("admin");
  const db = await createClient();
  const { data: c } = await db.from("companies").select("season_id").eq("id", companyId).single();
  if (!c) throw new Error("Company not found");
  await db.from("companies").update({ approval: approve ? "approved" : "needed" }).eq("id", companyId);
  await db.from("interactions").insert({
    season_id: c.season_id, company_id: companyId, member_id: me.id, kind: "note",
    notes: `${approve ? "Approved by team lead" : "Sent back by team lead"}${comment ? `: ${comment}` : ""}`,
    happened_on: todayIST(),
  });
  revalidatePath("/admin/approvals");
  revalidatePath(`/companies/${companyId}`);
}
