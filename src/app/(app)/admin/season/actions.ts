"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { getSettings } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { carryCompany } from "@/lib/domain/season";

const schema = z.object({
  name: z.string().trim().min(3, "Name the season, for example CUBYC 2028.").max(60),
  confirm: z.string().trim(),
  startsOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick the start date."),
});

/** Start a new season: every company carries over fresh; people move with them, unclaimed. Old calls stay with the old season. */
export async function startNewSeason(input: unknown): Promise<{ ok: true; message: string } | { ok: false; error: string }> {
  const me = await requireRole("admin");
  const p = schema.safeParse(input);
  if (!p.success) return { ok: false, error: p.error.issues[0].message };
  if (p.data.confirm !== p.data.name) return { ok: false, error: "Type the new season's name exactly to confirm." };
  const db = await createClient();
  const old = (await getSettings()).current_season_id;

  const { data: season, error: se } = await db.from("seasons").insert({ name: p.data.name, starts_on: p.data.startsOn }).select("id").single();
  if (se) return { ok: false, error: se.message.includes("duplicate") ? "A season with that name already exists." : se.message };

  const { data: companies } = await db.from("companies").select("*").eq("season_id", old).limit(20000);
  const list = companies ?? [];
  const newId = new Map<string, string>();
  for (let i = 0; i < list.length; i += 300) {
    const chunk = list.slice(i, i + 300);
    const rows = chunk.map((c) => {
      const { last_season, ...row } = carryCompany(c, season.id, me.id);
      return { ...row, notes: [`Last season: ${last_season}`, row.notes].filter(Boolean).join("\n") };
    });
    const { data, error } = await db.from("companies").insert(rows).select("id,name_norm");
    if (error) return { ok: false, error: `Stopped while copying companies: ${error.message}` };
    const byNorm = new Map((data ?? []).map((d) => [d.name_norm as string, d.id as string]));
    for (const c of chunk) newId.set(c.id, byNorm.get(c.name_norm)!);
  }
  let moved = 0;
  for (const [from, to] of newId) {
    const { data } = await db
      .from("contacts")
      .update({ company_id: to, claimed_by: null, claimed_at: null, next_follow_up: null, stale_warned_at: null })
      .eq("company_id", from)
      .select("id");
    moved += data?.length ?? 0;
  }
  await db.from("seasons").update({ is_current: false }).neq("id", season.id);
  await db.from("seasons").update({ is_current: true }).eq("id", season.id);
  await db.from("settings").update({ current_season_id: season.id }).eq("id", 1);
  revalidatePath("/", "layout");
  return { ok: true, message: `${p.data.name} has started with ${list.length} companies and ${moved} people. Set the new dates and goal in Targets and reminders.` };
}
