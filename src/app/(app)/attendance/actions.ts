"use server";
import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { getSettings } from "@/lib/data";
import { startWorkFor } from "@/lib/domain/attendance";
import { createClient } from "@/lib/supabase/server";

export async function startWork(): Promise<{ startedAt: string }> {
  const me = await requireRole("admin", "member");
  const db = await createClient();
  const settings = await getSettings();
  const r = await startWorkFor({
    async find(memberId, day) {
      const { data } = await db.from("attendance").select("member_id,day,started_at").eq("member_id", memberId).eq("day", day).maybeSingle();
      return data;
    },
    async insert(row) {
      const { error } = await db.from("attendance").insert({ ...row, season_id: settings.current_season_id });
      if (error && error.code !== "23505") throw new Error(error.message);
      return { conflict: !!error };
    },
  }, me.id);
  revalidatePath("/");
  return { startedAt: r.startedAt };
}
