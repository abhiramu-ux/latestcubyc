"use server";
import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { adminClient } from "@/lib/supabase/admin";
import { z } from "zod";
import { assertCanRemove, editMemberSchema, newMemberSchema, suggestPassword } from "@/lib/domain/team";
import type { Role } from "@/lib/types";

export type Cred = { fullName: string; email: string; password: string; phone?: string; role?: string };
export type TeamResult = { ok: true; message?: string; password?: string; cred?: Cred } | { ok: false; error: string };

function fail(e: unknown): TeamResult {
  return { ok: false, error: e instanceof Error ? e.message : String(e) };
}

/** Finds the sign-in that already holds this email, whether or not it still has a profile. */
async function authIdByEmail(db: ReturnType<typeof adminClient>, email: string): Promise<string | null> {
  for (let page = 1; page <= 20; page++) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) return null;
    const hit = data.users.find((u) => u.email?.toLowerCase() === email);
    if (hit) return hit.id;
    if (data.users.length < 1000) return null;
  }
  return null;
}

/**
 * The email already has a sign-in. If that person was removed (or their profile was deleted by hand),
 * bring the same login back with the new name, details and password, so a mistake can simply be redone.
 * Someone still active is never overwritten.
 */
async function reuseLogin(db: ReturnType<typeof adminClient>, v: z.infer<typeof newMemberSchema>): Promise<string | null> {
  const { data: prof } = await db.from("profiles").select("id,active").eq("email", v.email).maybeSingle();
  if (prof?.active) return "Someone with this email already has a login. Use Edit or Reset password on their row instead.";
  const id = prof?.id ?? (await authIdByEmail(db, v.email));
  if (!id) return "This email is already registered, but its login couldn't be found. Check Supabase → Authentication → Users.";
  const { error: ae } = await db.auth.admin.updateUserById(id, { password: v.password, ban_duration: "none", email_confirm: true });
  if (ae) return ae.message;
  const { error: pe } = await db.from("profiles").upsert({
    id, full_name: v.fullName, email: v.email, phone: v.phone || null, role: v.role, role_group: v.roleGroup || null, active: true,
  });
  return pe ? pe.message : null;
}

/** Creates the sign-in and the profile; undoes the sign-in if the profile can't be saved. */
async function createOne(v: z.infer<typeof newMemberSchema>): Promise<string | null> {
  const db = adminClient();
  const { data, error } = await db.auth.admin.createUser({ email: v.email, password: v.password, email_confirm: true });
  if (error) {
    const taken = error.code === "email_exists" || /already/i.test(error.message);
    return taken ? reuseLogin(db, v) : error.message;
  }
  const { error: pe } = await db.from("profiles").insert({
    id: data.user.id, full_name: v.fullName, email: v.email, phone: v.phone || null, role: v.role, role_group: v.roleGroup || null,
  });
  if (pe) {
    await db.auth.admin.deleteUser(data.user.id);
    return pe.message;
  }
  return null;
}

export async function createMember(input: unknown): Promise<TeamResult> {
  await requireRole("admin");
  const parsed = newMemberSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const v = parsed.data;
  const err = await createOne(v);
  if (err) return { ok: false, error: err };
  revalidatePath("/admin/team");
  return { ok: true, message: `${v.fullName} can now sign in.`, password: v.password, cred: { fullName: v.fullName, email: v.email, password: v.password, phone: v.phone, role: v.role } };
}

export type BulkResult = {
  created: { fullName: string; email: string; phone: string; role: string; password: string }[];
  failed: { fullName: string; email: string; error: string }[];
};

/** Creates many logins at once, each with its own generated password, and returns them to hand out. */
export async function createMembers(rows: unknown, role: unknown, roleGroup: unknown): Promise<BulkResult | { error: string }> {
  await requireRole("admin");
  const list = z.array(z.object({ fullName: z.string(), email: z.string(), phone: z.string() })).max(200).safeParse(rows);
  if (!list.success) return { error: "That list couldn't be read. Up to 200 people at a time." };
  const out: BulkResult = { created: [], failed: [] };
  // a few at a time: quick, without flooding Supabase Auth
  const queue = [...list.data];
  const worker = async () => {
    for (let r = queue.shift(); r; r = queue.shift()) {
      const parsed = newMemberSchema.safeParse({ ...r, role, roleGroup, password: suggestPassword() });
      if (!parsed.success) {
        out.failed.push({ fullName: r.fullName, email: r.email, error: parsed.error.issues[0].message });
        continue;
      }
      const v = parsed.data;
      const err = await createOne(v);
      if (err) out.failed.push({ fullName: v.fullName, email: v.email, error: err });
      else out.created.push({ fullName: v.fullName, email: v.email, phone: v.phone, role: v.role, password: v.password });
    }
  };
  await Promise.all(Array.from({ length: 4 }, worker));
  const order = new Map(list.data.map((r, i) => [r.email.trim().toLowerCase(), i]));
  out.created.sort((a, b) => (order.get(a.email) ?? 0) - (order.get(b.email) ?? 0));
  if (out.created.length) revalidatePath("/admin/team");
  return out;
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
  const db = adminClient();
  const { error } = await db.auth.admin.updateUserById(id, { password });
  if (error) return fail(error);
  const { data: p } = await db.from("profiles").select("full_name,email,phone,role").eq("id", id).maybeSingle();
  const cred = p ? { fullName: p.full_name as string, email: p.email as string, password, phone: (p.phone as string) ?? "", role: p.role as string } : undefined;
  return { ok: true, message: "Password changed. Share it with them privately.", password, cred };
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
