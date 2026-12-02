/**
 * Signs in as each role against the real Supabase project and checks what RLS allows.
 * Run: npx tsx --env-file=.env.local scripts/verify-rls.ts
 * Creates throwaway users and a throwaway company, then deletes them.
 */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const service = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const admin = createClient(url, service, { auth: { persistSession: false } });
const PW = "Verify-RLS-" + Math.random().toString(36).slice(2, 10);
const tag = Date.now().toString(36);

let failures = 0;
function check(name: string, ok: boolean, detail?: unknown) {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : "  " + JSON.stringify(detail)}`);
  if (!ok) failures++;
}

async function makeUser(role: "admin" | "member" | "faculty", label: string) {
  const email = `rls-${label}-${tag}@example.test`;
  const { data, error } = await admin.auth.admin.createUser({ email, password: PW, email_confirm: true });
  if (error) throw error;
  const id = data.user.id;
  const { error: pe } = await admin.from("profiles").insert({ id, email, full_name: `RLS ${label}`, role });
  if (pe) throw pe;
  const client = createClient(url, anon, { auth: { persistSession: false } });
  const { error: se } = await client.auth.signInWithPassword({ email, password: PW });
  if (se) throw se;
  return { id, client };
}

async function main() {
  const users: string[] = [];
  let companyId: string | null = null;
  try {
    const A = await makeUser("member", "a");
    const B = await makeUser("member", "b");
    const F = await makeUser("faculty", "f");
    users.push(A.id, B.id, F.id);

    const { data: s } = await admin.from("settings").select("current_season_id").single();
    const season = s!.current_season_id as string;

    const { data: co, error: ce } = await A.client
      .from("companies")
      .insert({ season_id: season, name: `RLS Test ${tag}`, name_norm: `rls test ${tag}`, created_by: A.id })
      .select("id")
      .single();
    check("member can add a company", !ce, ce);
    companyId = co!.id;

    const { data: ct } = await A.client
      .from("contacts")
      .insert({ company_id: companyId, name: "Test Person" })
      .select("id")
      .single();
    const contactId = ct!.id as string;

    // race: A and B claim at the same moment
    const [ra, rb] = await Promise.all([
      A.client.rpc("claim_contact", { p_contact: contactId }),
      B.client.rpc("claim_contact", { p_contact: contactId }),
    ]);
    const wins = [ra.data, rb.data].filter((d) => d?.ok === true).length;
    check("two simultaneous claims give exactly one winner", wins === 1, [ra, rb]);
    const loser = ra.data?.ok ? rb.data : ra.data;
    check("loser is told who holds it", typeof loser?.holder === "string", loser);
    const holder = ra.data?.ok ? A : B;
    const other = ra.data?.ok ? B : A;

    const call = await other.client.from("interactions").insert({
      season_id: season, company_id: companyId, contact_id: contactId, member_id: other.id,
      kind: "call", happened_on: "2026-12-02",
    });
    check("non-holder cannot log a call on someone else's contact", !!call.error, call);

    const note = await other.client.from("interactions").insert({
      season_id: season, company_id: companyId, contact_id: contactId, member_id: other.id,
      kind: "note", notes: "sat in", happened_on: "2026-12-02",
    });
    check("non-holder can add a note", !note.error, note.error);

    const own = await holder.client.from("interactions").insert({
      season_id: season, company_id: companyId, contact_id: contactId, member_id: holder.id,
      kind: "call", outcome_key: "spoke", happened_on: "2026-12-02",
    });
    check("holder can log a call", !own.error, own.error);

    const fac = await F.client.from("companies").update({ stage: "Declined" }).eq("id", companyId).select();
    check("faculty cannot change a company", (fac.data ?? []).length === 0, fac);

    const facRead = await F.client.from("companies").select("id").eq("id", companyId);
    check("faculty can read companies", (facRead.data ?? []).length === 1, facRead);

    const set = await A.client.from("settings").update({ goal: 1 }).eq("id", 1).select();
    check("member cannot change settings", (set.data ?? []).length === 0, set);

    const role = await A.client.from("profiles").update({ role: "admin" }).eq("id", A.id);
    check("member cannot promote themselves", !!role.error, role);

    const audit = await F.client.from("audit_log").select("id").limit(1);
    check("faculty can read the audit log", !audit.error, audit.error);
  } finally {
    if (companyId) await admin.from("companies").delete().eq("id", companyId);
    for (const id of users) {
      await admin.from("interactions").delete().eq("member_id", id);
      await admin.from("profiles").delete().eq("id", id);
      await admin.auth.admin.deleteUser(id);
    }
  }
  console.log(failures ? `\n${failures} check(s) failed` : "\nall RLS checks passed");
  process.exit(failures ? 1 : 0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

export type { SupabaseClient };
