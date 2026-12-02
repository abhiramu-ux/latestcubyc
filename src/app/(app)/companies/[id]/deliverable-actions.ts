"use server";
import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { getLists } from "@/lib/data";
import { deliverablesToSeed } from "@/lib/domain/deliverables";
import { createClient } from "@/lib/supabase/server";

export async function seedDeliverables(companyId: string) {
  await requireRole("admin", "member");
  const db = await createClient();
  const [{ data: c }, { count }, { tiers }] = await Promise.all([
    db.from("companies").select("tier").eq("id", companyId).single(),
    db.from("deliverables").select("id", { count: "exact", head: true }).eq("company_id", companyId),
    getLists(),
  ]);
  const rows = deliverablesToSeed(count ?? 0, tiers.find((t) => t.name === c?.tier)?.default_deliverables ?? [], companyId);
  if (rows.length) await db.from("deliverables").insert(rows);
  revalidatePath(`/companies/${companyId}`);
}

export async function addDeliverable(companyId: string, item: string, dueOn: string | null) {
  await requireRole("admin", "member");
  const db = await createClient();
  await db.from("deliverables").insert({ company_id: companyId, item: item.trim(), due_on: dueOn || null });
  revalidatePath(`/companies/${companyId}`);
}

export async function toggleDeliverable(id: string, done: boolean, photoPath?: string | null) {
  const me = await requireRole("admin", "member");
  const db = await createClient();
  const patch: Record<string, unknown> = done
    ? { done: true, done_by: me.id, done_at: new Date().toISOString() }
    : { done: false, done_by: null, done_at: null };
  if (photoPath !== undefined) patch.photo_path = photoPath;
  const { data } = await db.from("deliverables").update(patch).eq("id", id).select("company_id").single();
  if (data) revalidatePath(`/companies/${data.company_id}`);
}

export async function removeDeliverable(id: string) {
  await requireRole("admin", "member");
  const db = await createClient();
  const { data } = await db.from("deliverables").delete().eq("id", id).select("company_id").single();
  if (data) revalidatePath(`/companies/${data.company_id}`);
}
