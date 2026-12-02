"use server";
import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { adminClient } from "@/lib/supabase/admin";
import { assertCanRemove, editMemberSchema, newMemberSchema } from "@/lib/domain/team";
import type { Role } from "@/lib/types";

export type TeamResult = { ok: true; message?: string; password?: string } | { ok: false; error: string };

function fail(e: unknown): TeamResult {
  return { ok: false, error: e instanceof Error ? e.message : String(e) };
}

export async function createMember(input: unknown): Promise<TeamResult> {
  await requireRole("admin");
  const parsed = newMemberSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const v = parsed.data;
  const db = adminClient();
  const { data, error } = await db.auth.admin.createUser({ email: v.email, password: v.password, email_confirm: true });
  if (error) return { ok: false, error: error.message.includes("already") ? "Someone with this email already exists." : error.message };
  const { error: pe } = await db.from("profiles").insert({
    id: data.user.id, full_name: v.fullName, email: v.email, phone: v.phone || null, role: v.role, role_group: v.roleGroup || null,
  });
  if (pe) {
    await db.auth.admin.deleteUser(data.user.id);
    return fail(pe);
  }
  revalidatePath("/admin/team");
  return { ok: true, message: `${v.fullName} can now sign in.`, password: v.password };
}

export async function updateMember(id: string, input: unknown): Promise<TeamResult> {
  await requireRole("admin");
  const parsed = editMemberSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const v = parsed.data;
  const db = adminClient();
  const { data: people } = await db.from("profiles").select("id,role,active");
  const current = people?.find((p) => p.id === id);
  if (current?.role === "admin" && v.role !== "admin") {
    try { assertCanRemove(people as { id: string; role: Role; active: boolean }[], id); } catch (e) { return fail(e); }
  }
  const { error: ae } = await db.auth.admin.updateUserById(id, { email: v.email });
  if (ae) return fail(ae);
  const { error } = await db.from("profiles").update({
    full_name: v.fullName, email: v.email, phone: v.phone || null, role: v.role, role_group: v.roleGroup || null,
  }).eq("id", id);
  if (error) return fail(error);
  revalidatePath("/admin/team");
  return { ok: true, message: "Saved." };
}

export async function resetPassword(id: string, password: string): Promise<TeamResult> {
  await requireRole("admin");
  if (password.length < 8) return { ok: false, error: "At least 8 characters" };
  const { error } = await adminClient().auth.admin.updateUserById(id, { password });
  if (error) return fail(error);
  return { ok: true, message: "Password changed. Share it with them privately.", password };
}

export async function removeMember(id: string, reassignTo: string | null): Promise<TeamResult> {
  const me = await requireRole("admin");
  if (id === me.id) return { ok: false, error: "You can't remove yourself." };
  const db = adminClient();
  const { data: people } = await db.from("profiles").select("id,role,active");
  try { assertCanRemove((people ?? []) as { id: string; role: Role; active: boolean }[], id); } catch (e) { return fail(e); }

  const { error: be } = await db.auth.admin.updateUserById(id, { ban_duration: "876000h" });
  if (be) return fail(be);
  await db.from("profiles").update({ active: false }).eq("id", id);

  const { data: held } = await db.from("contacts").select("id").eq("claimed_by", id);
  const n = held?.length ?? 0;
  if (n) {
    await db
      .from("contacts")
      .update(reassignTo ? { claimed_by: reassignTo, claimed_at: new Date().toISOString(), stale_warned_at: null } : { claimed_by: null, claimed_at: null })
      .eq("claimed_by", id);
  }
  await db.from("companies").update({ lead_id: reassignTo }).eq("lead_id", id);
  revalidatePath("/admin/team");
  return { ok: true, message: n ? `Removed. ${n} contact${n > 1 ? "s" : ""} ${reassignTo ? "handed over" : "released to the pool"}.` : "Removed." };
}

export async function restoreMember(id: string): Promise<TeamResult> {
  await requireRole("admin");
  const db = adminClient();
  const { error } = await db.auth.admin.updateUserById(id, { ban_duration: "none" });
  if (error) return fail(error);
  await db.from("profiles").update({ active: true }).eq("id", id);
  revalidatePath("/admin/team");
  return { ok: true, message: "Restored. They can sign in again." };
}
