"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireProfile, requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { addCompany } from "../companies/actions";

const schema = z.object({
  company_name: z.string().trim().min(1, "Type the company.").max(200),
  person: z.string().trim().max(200).optional().default(""),
  phone: z.string().trim().max(40).optional().default(""),
  email: z.string().trim().max(200).optional().default(""),
  linkedin: z.string().trim().max(300).optional().default(""),
  note: z.string().trim().max(2000).optional().default(""),
});
type R = { ok: true; message?: string } | { ok: false; error: string };
const nul = (s: string) => s || null;

export async function suggestLead(input: unknown): Promise<R> {
  const me = await requireProfile();
  const p = schema.safeParse(input);
  if (!p.success) return { ok: false, error: p.error.issues[0].message };
  const v = p.data;
  const db = await createClient();
  const { error } = await db.from("lead_suggestions").insert({
    author_id: me.id, company_name: v.company_name, person: nul(v.person), phone: nul(v.phone),
    email: nul(v.email), linkedin: nul(v.linkedin), note: nul(v.note),
  });
  if (error) return { ok: false, error: error.message };
  revalidatePath("/suggest");
  revalidatePath("/admin/suggestions");
  return { ok: true };
}

/** Admin: add the suggested company (and person) to the site, through the usual duplicate check. */
export async function acceptSuggestion(id: string): Promise<R> {
  await requireRole("admin");
  const db = await createClient();
  const { data: s } = await db.from("lead_suggestions").select("*").eq("id", id).single();
  if (!s) return { ok: false, error: "Suggestion not found." };
  const { data: author } = await db.from("profiles").select("full_name,role").eq("id", s.author_id).single();
  const r = await addCompany(
    { name: s.company_name, source: author?.role === "faculty" ? "Faculty referral" : "Personal network", notes: [s.note, author ? `Suggested by ${author.full_name}` : ""].filter(Boolean).join("\n") },
    s.person ? { name: s.person, phone: s.phone, email: s.email, linkedin: s.linkedin, claim: false } : undefined,
  );
  if (!r.ok) {
    const d = r.duplicates?.[0];
    return { ok: false, error: d ? `Already on the site: ${d.label}${d.holder ? `, with ${d.holder}` : ""}. Dismiss it instead.` : r.error ?? "Could not add it." };
  }
  await db.from("lead_suggestions").update({ status: "accepted" }).eq("id", id);
  revalidatePath("/admin/suggestions");
  revalidatePath("/admin");
  return { ok: true, message: `${s.company_name} added. Anyone can claim it now.` };
}

export async function dismissSuggestion(id: string): Promise<R> {
  await requireRole("admin");
  const db = await createClient();
  const { error } = await db.from("lead_suggestions").update({ status: "dismissed" }).eq("id", id);
  if (error) return { ok: false, error: error.message };
  revalidatePath("/admin/suggestions");
  revalidatePath("/admin");
  return { ok: true };
}
