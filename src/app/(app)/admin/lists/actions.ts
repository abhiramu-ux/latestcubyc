"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

/** list tables the admin edits, and the company column that stores each one's names */
const TABLES = {
  categories: "category",
  tiers: "tier",
  decline_reasons: "decline_reason",
  lead_sources: "source",
  deal_types: "deal_type",
  outcomes: null,
} as const;
export type ListTable = keyof typeof TABLES;
type R = { ok: true } | { ok: false; error: string };

const table = z.enum(Object.keys(TABLES) as [ListTable, ...ListTable[]]);
const name = z.string().trim().min(1, "Type a name.").max(80);

function done(): R {
  revalidatePath("/admin/lists");
  revalidatePath("/", "layout");
  return { ok: true };
}
const fail = (e: { message: string } | null | undefined): R | null =>
  e ? { ok: false, error: e.message.includes("duplicate") ? "That name is already in the list." : e.message } : null;

export async function addItem(t: string, n: string): Promise<R> {
  await requireRole("admin");
  const tt = table.parse(t);
  if (tt === "outcomes") return { ok: false, error: "Outcomes are fixed; rename them instead." };
  const v = name.safeParse(n);
  if (!v.success) return { ok: false, error: v.error.issues[0].message };
  const db = await createClient();
  const { data: last } = await db.from(tt).select("position").order("position", { ascending: false }).limit(1);
  const { error } = await db.from(tt).insert({ name: v.data, position: (last?.[0]?.position ?? 0) + 1 });
  return fail(error) ?? done();
}

/** rename, and carry the new name onto every company that used the old one */
export async function renameItem(t: string, id: string, n: string): Promise<R> {
  await requireRole("admin");
  const tt = table.parse(t);
  const v = name.safeParse(n);
  if (!v.success) return { ok: false, error: v.error.issues[0].message };
  const db = await createClient();
  const col = tt === "outcomes" ? "label" : "name";
  const { data: before } = await db.from(tt).select(col).eq("id", id).single();
  const { error } = await db.from(tt).update({ [col]: v.data }).eq("id", id);
  if (error) return fail(error)!;
  const companyCol = TABLES[tt];
  const old = (before as Record<string, string> | null)?.[col];
  if (companyCol && old && old !== v.data) {
    const { error: ce } = await db.from("companies").update({ [companyCol]: v.data }).eq(companyCol, old);
    if (ce) return fail(ce)!;
  }
  return done();
}

export async function setActive(t: string, id: string, active: boolean): Promise<R> {
  await requireRole("admin");
  const db = await createClient();
  const { error } = await db.from(table.parse(t)).update({ active }).eq("id", id);
  return fail(error) ?? done();
}

export async function moveItem(t: string, id: string, dir: -1 | 1): Promise<R> {
  await requireRole("admin");
  const tt = table.parse(t);
  const db = await createClient();
  const { data } = await db.from(tt).select("id,position").order("position");
  const rows = data ?? [];
  const i = rows.findIndex((r) => r.id === id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= rows.length) return { ok: true };
  // renumber the whole list so equal positions can't stick
  const order = rows.map((r) => r.id as string);
  [order[i], order[j]] = [order[j], order[i]];
  for (const [k, rid] of order.entries()) await db.from(tt).update({ position: k + 1 }).eq("id", rid);
  return done();
}

const categoryPatch = z.object({ exclusive: z.boolean().optional(), do_not_pitch: z.boolean().optional() });
export async function updateCategory(id: string, patch: unknown): Promise<R> {
  await requireRole("admin");
  const db = await createClient();
  const { error } = await db.from("categories").update(categoryPatch.parse(patch)).eq("id", id);
  return fail(error) ?? done();
}

const num = z.preprocess((v) => (v === "" || v === null ? null : Number(String(v).replace(/[,\s₹]/g, ""))), z.number().int().min(0).nullable());
const tierPatch = z.object({ brochure_price: num.optional(), slots: num.optional() });
export async function updateTier(id: string, patch: unknown): Promise<R> {
  await requireRole("admin");
  const p = tierPatch.safeParse(patch);
  if (!p.success) return { ok: false, error: "Use whole numbers." };
  const db = await createClient();
  const { error } = await db.from("tiers").update(p.data).eq("id", id);
  return fail(error) ?? done();
}

const outcomePatch = z.object({
  target_stage: z.string().nullable().optional(),
  reminder: z.enum(["none", "next_day", "proposal_gap", "pick_date", "optional_date"]).optional(),
});
export async function updateOutcome(id: string, patch: unknown): Promise<R> {
  await requireRole("admin");
  const db = await createClient();
  const p = outcomePatch.parse(patch);
  const { error } = await db.from("outcomes").update({ ...p, target_stage: p.target_stage === "" ? null : p.target_stage }).eq("id", id);
  return fail(error) ?? done();
}

export async function addKeyword(k: string): Promise<R> {
  await requireRole("admin");
  const v = name.safeParse(k);
  if (!v.success) return { ok: false, error: v.error.issues[0].message };
  const db = await createClient();
  const { error } = await db.from("do_not_pitch_keywords").insert({ keyword: v.data.toLowerCase() });
  return fail(error) ?? done();
}
export async function removeKeyword(id: string): Promise<R> {
  await requireRole("admin");
  const db = await createClient();
  const { error } = await db.from("do_not_pitch_keywords").delete().eq("id", id);
  return fail(error) ?? done();
}
