"use server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function signIn(_: { error: string | null }, form: FormData): Promise<{ error: string | null }> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  const db = await createClient();
  const { data, error } = await db.auth.signInWithPassword({ email, password });
  if (error || !data.user) return { error: "That email and password don't match." };
  const { data: p } = await db.from("profiles").select("active").eq("id", data.user.id).maybeSingle();
  if (!p || !p.active) {
    await db.auth.signOut();
    return { error: "Your access has been removed. Contact the team lead." };
  }
  redirect("/");
}

export async function signOut() {
  const db = await createClient();
  await db.auth.signOut();
  redirect("/login");
}
