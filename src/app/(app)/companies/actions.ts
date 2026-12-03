"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { getLists, getSettings } from "@/lib/data";
import { todayIST } from "@/lib/domain/ist";
import { stageKind } from "@/lib/domain/stages";
import { createClient } from "@/lib/supabase/server";
import {
  findDuplicates,
  normalizeCompany,
  normalizeEmail,
  normalizeLinkedIn,
  normalizePhone,
  type Duplicate,
} from "@/lib/domain/dedupe";

export type DupInfo = Duplicate & { label: string; holder?: string | null; companyId: string };
export type AddResult = { ok: true; id: string } | { ok: false; error?: string; duplicates?: DupInfo[] };

const companySchema = z.object({
  name: z.string().trim().min(1, "Enter the company name"),
  category: z.string().trim().optional().nullable(),
  deal_type: z.string().trim().optional().default("Sponsorship"),
  tier: z.string().trim().optional().nullable(),
  source: z.string().trim().optional().nullable(),
  notes: z.string().trim().optional().nullable(),
});

const contactSchema = z.object({
  name: z.string().trim().min(1, "Enter the person's name"),
  title: z.string().trim().optional().nullable(),
  level: z.string().trim().optional().nullable(),
  linkedin: z.string().trim().optional().nullable(),
  email: z.string().trim().optional().nullable(),
  phone: z.string().trim().optional().nullable(),
  claim: z.boolean().optional().default(true),
});

const blank = (s?: string | null) => (s && s.length ? s : null);

export async function addCompany(input: unknown, contact?: unknown): Promise<AddResult> {
  const me = await requireRole("admin", "member");
  const parsed = companySchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const v = parsed.data;
  const db = await createClient();
  const { current_season_id: season } = await getSettings();
  const norm = normalizeCompany(v.name);

  const { data: same } = await db.from("companies").select("id,name,lead_id").eq("season_id", season).eq("name_norm", norm);
  const dups = findDuplicates({ kind: "company", name: v.name }, { companies: same ?? [], contacts: [] });
  if (dups.length) {
    const lead = same![0].lead_id
      ? (await db.from("profiles").select("full_name").eq("id", same![0].lead_id).single()).data?.full_name
      : null;
    return { ok: false, duplicates: dups.map((d) => ({ ...d, label: same![0].name, holder: lead, companyId: d.id })) };
  }

  const { data, error } = await db
    .from("companies")
    .insert({
      season_id: season, name: v.name, name_norm: norm, category: blank(v.category), deal_type: v.deal_type || "Sponsorship",
      tier: blank(v.tier), source: blank(v.source), notes: blank(v.notes), created_by: me.id,
    })
    .select("id")
    .single();
  if (error) return { ok: false, error: error.message };
  if (contact) {
    const r = await addContact(data.id, contact);
    if (!r.ok) return { ok: true, id: data.id };
  }
  revalidatePath("/companies");
  return { ok: true, id: data.id };
}

export async function checkContactDuplicates(input: { phone?: string | null; email?: string | null; linkedin?: string | null; name?: string }) {
  await requireRole("admin", "member");
  const db = await createClient();
  const { current_season_id: season } = await getSettings();
  const phone = normalizePhone(input.phone);
  const email = normalizeEmail(input.email);
  const li = normalizeLinkedIn(input.linkedin);
  const ors = [phone && `phone_norm.eq.${phone}`, email && `email_norm.eq.${email}`, li && `linkedin_norm.eq.${li}`].filter(Boolean);
  if (!ors.length) return [] as DupInfo[];
  const { data } = await db
    .from("contacts")
    .select("id,name,phone,email,linkedin,claimed_by,company:companies!inner(id,name,season_id)")
    .eq("company.season_id", season)
    .or(ors.join(","));
  const rows = (data ?? []) as unknown as { id: string; name: string; phone: string | null; email: string | null; linkedin: string | null; claimed_by: string | null; company: { id: string; name: string } }[];
  const dups = findDuplicates({ kind: "contact", name: input.name ?? "", ...input }, { companies: [], contacts: rows });
  const holders = await holderNames(db, rows.map((r) => r.claimed_by));
  return dups.map((d) => {
    const r = rows.find((x) => x.id === d.id)!;
    return { ...d, label: `${r.name} · ${r.company.name}`, holder: r.claimed_by ? holders.get(r.claimed_by) : null, companyId: r.company.id };
  });
}

async function holderNames(db: Awaited<ReturnType<typeof createClient>>, ids: (string | null)[]) {
  const list = [...new Set(ids.filter(Boolean))] as string[];
  if (!list.length) return new Map<string, string>();
  const { data } = await db.from("profiles").select("id,full_name").in("id", list);
  return new Map((data ?? []).map((p) => [p.id as string, p.full_name as string]));
}

export async function addContact(companyId: string, input: unknown): Promise<AddResult> {
  const me = await requireRole("admin", "member");
  const parsed = contactSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const v = parsed.data;
  const dups = await checkContactDuplicates(v);
  if (dups.length) return { ok: false, duplicates: dups };
  const db = await createClient();
  const { data, error } = await db
    .from("contacts")
    .insert({
      company_id: companyId, name: v.name, title: blank(v.title), level: blank(v.level),
      linkedin: blank(v.linkedin), linkedin_norm: normalizeLinkedIn(v.linkedin),
      email: blank(v.email), email_norm: normalizeEmail(v.email),
      phone: blank(v.phone), phone_norm: normalizePhone(v.phone),
      claimed_by: v.claim ? me.id : null, claimed_at: v.claim ? new Date().toISOString() : null, created_by: me.id,
    })
    .select("id")
    .single();
  if (error) return { ok: false, error: error.message };
  revalidatePath(`/companies/${companyId}`);
  return { ok: true, id: data.id };
}

export async function updateContact(contactId: string, input: unknown): Promise<{ ok: boolean; error?: string }> {
  await requireRole("admin", "member");
  const parsed = contactSchema.omit({ claim: true }).safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const v = parsed.data;
  const db = await createClient();
  const { data, error } = await db
    .from("contacts")
    .update({
      name: v.name, title: blank(v.title), level: blank(v.level),
      linkedin: blank(v.linkedin), linkedin_norm: normalizeLinkedIn(v.linkedin),
      email: blank(v.email), email_norm: normalizeEmail(v.email),
      phone: blank(v.phone), phone_norm: normalizePhone(v.phone),
    })
    .eq("id", contactId)
    .select("company_id");
  if (error) return { ok: false, error: error.message };
  if (!data?.length) return { ok: false, error: "Only the person holding this contact can edit it." };
  revalidatePath(`/companies/${data[0].company_id}`);
  return { ok: true };
}

export async function claimContact(contactId: string): Promise<{ ok: true } | { ok: false; holder: string }> {
  await requireRole("admin", "member");
  const db = await createClient();
  const { data, error } = await db.rpc("claim_contact", { p_contact: contactId });
  if (error) throw new Error(error.message);
  revalidatePath("/companies", "layout");
  return data as { ok: true } | { ok: false; holder: string };
}

export async function releaseContact(contactId: string) {
  await requireRole("admin", "member");
  const db = await createClient();
  const { error } = await db.rpc("release_contact", { p_contact: contactId });
  if (error) throw new Error(error.message);
  revalidatePath("/companies", "layout");
}

const moneyish = z.coerce.number().int().min(0).optional();
const companyPatch = z.object({
  name: z.string().trim().min(1).optional(),
  category: z.string().nullable().optional(),
  deal_type: z.string().optional(),
  tier: z.string().nullable().optional(),
  stage: z.string().optional(),
  source: z.string().nullable().optional(),
  quoted_cash: moneyish, quoted_inkind: moneyish, agreed_cash: moneyish, agreed_inkind: moneyish,
  cash_received: moneyish, tds: moneyish,
  signed_on: z.string().nullable().optional(), invoice_on: z.string().nullable().optional(), paid_on: z.string().nullable().optional(),
  decline_reason: z.string().nullable().optional(),
  retry_next_year: z.boolean().optional(),
  notes: z.string().nullable().optional(),
});

export async function updateCompany(id: string, patch: unknown): Promise<{ ok: boolean; error?: string }> {
  await requireRole("admin", "member");
  const parsed = companyPatch.safeParse(patch);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const v: Record<string, unknown> = { ...parsed.data };
  for (const k of ["signed_on", "invoice_on", "paid_on", "category", "tier", "source", "decline_reason", "notes"]) {
    if (v[k] === "") v[k] = null;
  }
  if (typeof v.name === "string") v.name_norm = normalizeCompany(v.name);
  const db = await createClient();
  // a deal moved to signed without a date would never count in the weekly numbers: date it today
  if (typeof v.stage === "string" && !v.signed_on) {
    const lists = await getLists();
    if (stageKind(v.stage, lists.stages) === "closed") {
      const { data: cur } = await db.from("companies").select("signed_on").eq("id", id).maybeSingle();
      if (!cur?.signed_on) v.signed_on = todayIST();
    }
  }
  const { data, error } = await db.from("companies").update(v).eq("id", id).select("id");
  if (error) return { ok: false, error: error.message };
  if (!data?.length) return { ok: false, error: "Only people working this company can change it." };
  const { refreshApproval } = await import("./safeguard-actions");
  await refreshApproval(id);
  revalidatePath(`/companies/${id}`);
  revalidatePath("/companies");
  return { ok: true };
}
