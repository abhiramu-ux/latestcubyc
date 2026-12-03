import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "./supabase/server";
import type { Profile, Role } from "./types";

export const getSessionProfile = cache(async (): Promise<Profile | null> => {
  const supabase = await createClient();
  // getClaims verifies the JWT locally (cached signing keys) instead of a round-trip to Supabase Auth
  const { data } = await supabase.auth.getClaims();
  const id = data?.claims?.sub;
  if (!id) return null;
  const { data: profile } = await supabase.from("profiles").select("*").eq("id", id).maybeSingle();
  return (profile as Profile) ?? null;
});

export async function requireProfile(): Promise<Profile> {
  const p = await getSessionProfile();
  if (!p) redirect("/login");
  if (!p.active) redirect("/login?removed=1");
  return p;
}

export async function requireRole(...roles: Role[]): Promise<Profile> {
  const p = await requireProfile();
  if (!roles.includes(p.role)) redirect("/");
  return p;
}

export const isStaff = (p: Pick<Profile, "role">) => p.role === "admin" || p.role === "member";
