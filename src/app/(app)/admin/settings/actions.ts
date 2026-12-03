"use server";
import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { settingsSchema } from "@/lib/domain/settings";
import { createClient } from "@/lib/supabase/server";

export async function saveSettings(input: unknown): Promise<{ ok: true } | { ok: false; error: string; field?: string }> {
  await requireRole("admin");
  const parsed = settingsSchema.safeParse(input);
  if (!parsed.success) {
    const i = parsed.error.issues[0];
    return { ok: false, error: i.message, field: i.path[0] as string | undefined };
  }
  const db = await createClient();
  const { error } = await db.from("settings").update({ ...parsed.data, updated_at: new Date().toISOString() }).eq("id", 1);
  if (error) return { ok: false, error: error.message };
  revalidatePath("/", "layout");
  return { ok: true };
}
