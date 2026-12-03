"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

const schema = z.object({
  name: z.string().trim().min(1, "Give it a name.").max(80),
  kind: z.enum(["email", "script"]),
  subject: z.string().trim().max(200).optional().default(""),
  body: z.string().trim().min(1, "Write the message.").max(8000),
});
type R = { ok: true; id?: string } | { ok: false; error: string };

function done(id?: string): R {
  revalidatePath("/admin/templates");
  revalidatePath("/templates");
  return { ok: true, id };
}

export async function saveTemplate(id: string | null, input: unknown): Promise<R> {
  await requireRole("admin");
  const p = schema.safeParse(input);
  if (!p.success) return { ok: false, error: p.error.issues[0].message };
  const v = { ...p.data, subject: p.data.kind === "email" ? p.data.subject || null : null, updated_at: new Date().toISOString() };
  const db = await createClient();
  if (id) {
    const { error } = await db.from("templates").update(v).eq("id", id);
    return error ? { ok: false, error: error.message } : done(id);
  }
  const { data: last } = await db.from("templates").select("position").order("position", { ascending: false }).limit(1);
  const { data, error } = await db.from("templates").insert({ ...v, position: (last?.[0]?.position ?? 0) + 1 }).select("id").single();
  return error ? { ok: false, error: error.message } : done(data.id);
}

export async function deleteTemplate(id: string): Promise<R> {
  await requireRole("admin");
  const db = await createClient();
  const { error } = await db.from("templates").delete().eq("id", id);
  return error ? { ok: false, error: error.message } : done();
}
