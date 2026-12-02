"use server";
import { revalidatePath } from "next/cache";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export async function addComment(companyId: string, body: string) {
  const me = await requireProfile();
  const text = body.trim();
  if (!text) return;
  const db = await createClient();
  const { error } = await db.from("comments").insert({ company_id: companyId, author_id: me.id, body: text.slice(0, 2000) });
  if (error) throw new Error(error.message);
  revalidatePath(`/companies/${companyId}`);
}
