"use server";
import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { FEEDABLE } from "@/lib/datasets";
import { createClient } from "@/lib/supabase/server";

export async function createFeed(dataset: string): Promise<{ ok: boolean; error?: string }> {
  await requireRole("admin");
  if (!FEEDABLE.includes(dataset)) return { ok: false, error: "That list can't be a feed." };
  const db = await createClient();
  const { error } = await db.from("feed_tokens").insert({ dataset });
  if (error) return { ok: false, error: error.message };
  revalidatePath("/admin/feeds");
  return { ok: true };
}

export async function revokeFeed(id: string): Promise<{ ok: boolean; error?: string }> {
  await requireRole("admin");
  const db = await createClient();
  const { error } = await db.from("feed_tokens").update({ revoked: true }).eq("id", id);
  if (error) return { ok: false, error: error.message };
  revalidatePath("/admin/feeds");
  return { ok: true };
}
