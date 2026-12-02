"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { getLists, getSettings } from "@/lib/data";
import { applyOutcome } from "@/lib/domain/stages";
import { nextFollowUp } from "@/lib/domain/reminders";
import { shortDay, todayIST } from "@/lib/domain/ist";
import { createClient } from "@/lib/supabase/server";
import { refreshApproval } from "../companies/safeguard-actions";

const schema = z.object({
  companyId: z.string().uuid(),
  contactId: z.string().uuid().optional().nullable(),
  kind: z.enum(["call", "email", "whatsapp", "meeting", "note"]),
  outcomeKey: z.string().optional().nullable(),
  notes: z.string().trim().max(4000).optional().default(""),
  pickedDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().nullable().or(z.literal("")),
  quotedCash: z.coerce.number().int().min(0).optional(),
  quotedInkind: z.coerce.number().int().min(0).optional(),
  tier: z.string().optional().nullable(),
  declineReason: z.string().optional().nullable(),
  retryNextYear: z.boolean().optional(),
  clashReason: z.string().trim().optional().nullable(),
});

export type LogResult = { ok: true; message: string } | { ok: false; error: string; holder?: string };

export async function logInteraction(input: unknown): Promise<LogResult> {
  const me = await requireRole("admin", "member");
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const v = parsed.data;
  const db = await createClient();
  const [settings, lists] = await Promise.all([getSettings(), getLists()]);
  const today = todayIST();

  const { data: company } = await db.from("companies").select("*").eq("id", v.companyId).single();
  if (!company) return { ok: false, error: "Company not found." };

  // calls and outcomes need the contact to be yours; an unclaimed one is claimed on the spot
  if (v.contactId && v.kind !== "note") {
    const { data: claim, error } = await db.rpc("claim_contact", { p_contact: v.contactId });
    if (error) return { ok: false, error: error.message };
    if (!claim.ok && me.role !== "admin") {
      return { ok: false, error: `${claim.holder} is in touch with this person. Add a note instead, or ask them.`, holder: claim.holder };
    }
  }

  const outcome = v.kind === "note" ? undefined : lists.outcomes.find((o) => o.key === v.outcomeKey);
  if (v.kind !== "note" && !outcome) return { ok: false, error: "Pick what happened." };
  if (outcome?.needs_reason && !v.declineReason) return { ok: false, error: "Pick a reason for the decline." };
  if (outcome?.reminder === "pick_date" && !v.pickedDate) return { ok: false, error: "Pick the date to follow up." };

  const stageAfter = outcome ? applyOutcome(company.stage, outcome, lists.stages) : company.stage;
  const followUp = outcome ? nextFollowUp(outcome, today, settings, v.pickedDate || null) : null;

  const notes = [v.notes, v.clashReason ? `Clash noted: ${v.clashReason}` : ""].filter(Boolean).join("\n");
  const { error: ie } = await db.from("interactions").insert({
    season_id: company.season_id, company_id: company.id, contact_id: v.contactId ?? null, member_id: me.id,
    kind: v.kind, outcome_key: outcome?.key ?? null, notes: notes || null, stage_after: stageAfter,
    follow_up_on: followUp, happened_on: today,
  });
  if (ie) return { ok: false, error: ie.message.includes("row-level security") ? "You can only log calls on contacts you hold." : ie.message };

  // company: stage and amounts
  const patch: Record<string, unknown> = {};
  if (stageAfter !== company.stage) patch.stage = stageAfter;
  if (outcome?.needs_amount) {
    const isAgree = outcome.key === "verbal";
    if (v.quotedCash !== undefined) patch[isAgree ? "agreed_cash" : "quoted_cash"] = v.quotedCash;
    if (v.quotedInkind !== undefined) patch[isAgree ? "agreed_inkind" : "quoted_inkind"] = v.quotedInkind;
    if (v.tier) patch.tier = v.tier;
  }
  if (outcome?.needs_reason) {
    patch.decline_reason = v.declineReason;
    patch.retry_next_year = !!v.retryNextYear;
  }
  if (Object.keys(patch).length) {
    const { data: upd } = await db.from("companies").update(patch).eq("id", company.id).select("id");
    if (!upd?.length && me.role !== "admin") {
      // the member logged on a contact but isn't allowed to edit the company (shouldn't happen after claiming)
      return { ok: true, message: "Logged. The company stage needs someone working it to update." };
    }
    if (outcome?.needs_amount) await refreshApproval(company.id);
  }

  // contact: reminder and activity
  if (v.contactId && v.kind !== "note") {
    await db
      .from("contacts")
      .update({ next_follow_up: followUp, last_activity_at: new Date().toISOString(), stale_warned_at: null })
      .eq("id", v.contactId);
  }

  revalidatePath(`/companies/${company.id}`);
  revalidatePath("/");
  const bits = ["Logged"];
  if (stageAfter !== company.stage) bits.push(`${company.name} moved to ${stageAfter}`);
  if (followUp) bits.push(`follow up ${shortDay(followUp, today)}`);
  return { ok: true, message: bits.join(" · ") };
}

export async function editInteraction(id: string, notes: string): Promise<{ ok: boolean; error?: string }> {
  await requireRole("admin", "member");
  const db = await createClient();
  const { data, error } = await db.from("interactions").update({ notes, edited_at: new Date().toISOString() }).eq("id", id).select("company_id");
  if (error) return { ok: false, error: error.message };
  if (!data?.length) return { ok: false, error: "Entries can be edited by their author for 24 hours." };
  revalidatePath(`/companies/${data[0].company_id}`);
  return { ok: true };
}

export async function deleteInteraction(id: string): Promise<{ ok: boolean; error?: string }> {
  await requireRole("admin", "member");
  const db = await createClient();
  const { data, error } = await db.from("interactions").delete().eq("id", id).select("company_id");
  if (error) return { ok: false, error: error.message };
  if (!data?.length) return { ok: false, error: "Entries can be deleted by their author for 24 hours." };
  revalidatePath(`/companies/${data[0].company_id}`);
  return { ok: true };
}
