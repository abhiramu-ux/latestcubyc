"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { getLists, getSettings } from "@/lib/data";
import { applyOutcome } from "@/lib/domain/stages";
import { followUpFor } from "@/lib/domain/reminders";
import { planQuickLog } from "@/lib/domain/quicklog";
import { checkDoNotPitch } from "@/lib/domain/safeguards";
import { normalizeCompany, normalizeEmail, normalizePhone } from "@/lib/domain/dedupe";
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
  followUpOn: z.string().optional().nullable(),
  // "Not picked up" and a WhatsApp hook message sent straight after
  whatsappSent: z.boolean().optional(),
});

export type LogResult = { ok: true; message: string } | { ok: false; error: string; holder?: string };

export async function logInteraction(input: unknown): Promise<LogResult> {
  const me = await requireRole("admin", "member");
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const v = parsed.data;
  const db = await createClient();
  const today = todayIST();

  // independent reads run together: settings, lists, the company, and the claim on the contact
  // (calls and outcomes need the contact to be yours; an unclaimed one is claimed on the spot)
  const claiming = !!v.contactId && v.kind !== "note";
  const [settings, lists, { data: company }, claimRes] = await Promise.all([
    getSettings(),
    getLists(),
    db.from("companies").select("*").eq("id", v.companyId).single(),
    claiming ? db.rpc("claim_contact", { p_contact: v.contactId }) : Promise.resolve(null),
  ]);
  if (!company) return { ok: false, error: "Company not found." };

  if (claiming && claimRes) {
    const { data: claim, error } = claimRes;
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
  const followUp = outcome
    ? followUpFor(outcome, today, settings, v.pickedDate || null, v.followUpOn ?? null)
    : v.followUpOn && v.followUpOn !== "none" && v.followUpOn >= today ? v.followUpOn : null;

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
  // contact (reminder and activity) and company (stage and amounts) update together
  const contactUpdate = claiming
    ? db
        .from("contacts")
        .update({ next_follow_up: followUp, last_activity_at: new Date().toISOString(), stale_warned_at: null })
        .eq("id", v.contactId!)
        .then(() => undefined)
    : Promise.resolve();
  if (Object.keys(patch).length) {
    const [{ data: upd }] = await Promise.all([db.from("companies").update(patch).eq("id", company.id).select("id"), contactUpdate]);
    if (!upd?.length && me.role !== "admin") {
      // the member logged on a contact but isn't allowed to edit the company (shouldn't happen after claiming)
      return { ok: true, message: "Logged. The company stage needs someone working it to update." };
    }
    if (outcome?.needs_amount) await refreshApproval(company.id);
  } else await contactUpdate;

  // the hook message goes on the timeline as its own WhatsApp entry, keeping the call's reminder
  const hook = v.whatsappSent && v.kind === "call" && outcome?.reminder === "next_day" && !!v.contactId;
  if (hook) {
    await db.from("interactions").insert({
      season_id: company.season_id, company_id: company.id, contact_id: v.contactId, member_id: me.id,
      kind: "whatsapp", outcome_key: lists.outcomes.some((o) => o.key === "no_reply") ? "no_reply" : null,
      notes: "WhatsApp message sent after the missed call", stage_after: stageAfter, follow_up_on: followUp, happened_on: today,
    });
  }

  revalidatePath(`/companies/${company.id}`);
  revalidatePath("/");
  const bits = ["Logged"];
  if (hook) bits.push("WhatsApp sent");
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

const quickSchema = z.object({
  companyId: z.string().uuid().optional().nullable(),
  companyName: z.string().trim().max(200).default(""),
  contactId: z.string().uuid().optional().nullable(),
  personName: z.string().trim().max(200).default(""),
  title: z.string().trim().max(200).optional().default(""),
  phone: z.string().trim().max(40).optional().default(""),
  email: z.string().trim().max(200).optional().default(""),
  confirmDoNotPitch: z.boolean().optional(),
});

export type QuickResult =
  | { ok: true; message: string; companyId: string; contactId: string; created: ("company" | "contact")[] }
  | { ok: false; error: string; field?: "company" | "person"; confirm?: string; holder?: string };

/**
 * Log a call in one step from the Today page: the company and the person are found by
 * name, phone or email, or created on the spot, then the call is logged as usual.
 */
export async function quickLog(input: unknown, log: unknown): Promise<QuickResult> {
  const me = await requireRole("admin", "member");
  const parsed = quickSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const v = parsed.data;
  const db = await createClient();
  const [settings, lists] = await Promise.all([getSettings(), getLists()]);
  const season = settings.current_season_id;

  const phone = normalizePhone(v.phone);
  const email = normalizeEmail(v.email);
  const ors = [phone && `phone_norm.eq.${phone}`, email && `email_norm.eq.${email}`].filter(Boolean) as string[];
  const [companies, contacts] = await Promise.all([
    v.companyId || !v.companyName
      ? Promise.resolve({ data: [] as { id: string; name: string }[] })
      : db.from("companies").select("id,name").eq("season_id", season).eq("name_norm", normalizeCompany(v.companyName)).limit(1),
    v.contactId || !ors.length
      ? Promise.resolve({ data: [] as { id: string; name: string; company_id: string }[] })
      : db.from("contacts").select("id,name,company_id,company:companies!inner(season_id)").eq("company.season_id", season).or(ors.join(",")).limit(1),
  ]);
  const plan = planQuickLog(
    { companyId: v.companyId, companyName: v.companyName, contactId: v.contactId, personName: v.personName, phone: v.phone, email: v.email },
    { companies: companies.data ?? [], contacts: (contacts.data ?? []) as { id: string; name: string; company_id: string }[] },
  );
  if (!plan.ok) return { ok: false, error: plan.error, field: plan.field };

  const created: ("company" | "contact")[] = [];
  let companyId: string;
  if ("create" in plan.company) {
    const hit = checkDoNotPitch(plan.company.create, null, lists.keywords, lists.categories);
    if (hit && !v.confirmDoNotPitch) {
      return { ok: false, confirm: `"${plan.company.create}" matches the do-not-pitch list (${hit}). Log it anyway?`, error: "" };
    }
    const { data, error } = await db
      .from("companies")
      .insert({ season_id: season, name: plan.company.create, name_norm: normalizeCompany(plan.company.create), deal_type: "Sponsorship", source: "Cold call", created_by: me.id })
      .select("id")
      .single();
    if (error) return { ok: false, error: error.message };
    companyId = data.id;
    created.push("company");
  } else companyId = plan.company.id;

  let contactId: string;
  if ("create" in plan.contact) {
    const c = plan.contact.create;
    const { data, error } = await db
      .from("contacts")
      .insert({
        company_id: companyId, name: c.name, title: v.title || null,
        phone: c.phone, phone_norm: normalizePhone(c.phone), email: c.email, email_norm: normalizeEmail(c.email),
        claimed_by: me.id, claimed_at: new Date().toISOString(), created_by: me.id,
      })
      .select("id")
      .single();
    if (error) return { ok: false, error: error.message };
    contactId = data.id;
    created.push("contact");
  } else contactId = plan.contact.id;

  const r = await logInteraction({ ...(log as object), companyId, contactId });
  if (!r.ok) return { ok: false, error: r.error, holder: r.holder };
  revalidatePath("/log");
  revalidatePath("/companies");
  return { ok: true, message: r.message, companyId, contactId, created };
}
