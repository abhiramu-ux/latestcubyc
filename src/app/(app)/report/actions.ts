"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { getSettings } from "@/lib/data";
import { addDays, todayIST } from "@/lib/domain/ist";
import { createClient } from "@/lib/supabase/server";

const n = z.coerce.number().int().min(0).max(100000).default(0);
const money = z.preprocess((v) => String(v ?? "").replace(/[^\d]/g, "") || "0", z.coerce.number().int().min(0));
const schema = z.object({
  day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  emails_sent: n, followups_sent: n, replies: n, meetings: n,
  discuss_cash: money, discuss_inkind: money,
  highlights: z.string().trim().max(2000).optional().default(""),
});

export async function saveDailyReport(input: unknown): Promise<{ ok: boolean; error?: string }> {
  const me = await requireRole("admin", "member");
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const v = parsed.data;
  const today = todayIST();
  if (v.day > today || v.day < addDays(today, -2)) return { ok: false, error: "You can fill in today or the last two days." };
  const { current_season_id } = await getSettings();
  const db = await createClient();
  const { error } = await db
    .from("daily_reports")
    .upsert({ ...v, highlights: v.highlights || null, member_id: me.id, season_id: current_season_id }, { onConflict: "member_id,day" });
  if (error) return { ok: false, error: error.message };
  revalidatePath("/report");
  revalidatePath("/dashboard");
  return { ok: true };
}
