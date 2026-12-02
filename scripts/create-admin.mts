/**
 * Creates the first admin login (one-time bootstrap).
 * Run: npx tsx --env-file=.env.local scripts/create-admin.ts "Full Name" email@x.in "password"
 */
import { createClient } from "@supabase/supabase-js";

const [fullName, email, password] = process.argv.slice(2);
if (!fullName || !email || !password || password.length < 8) {
  console.error('Usage: create-admin.ts "Full Name" email password(8+ chars)');
  process.exit(1);
}
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
  auth: { persistSession: false },
});

const { data, error } = await db.auth.admin.createUser({ email: email.toLowerCase(), password, email_confirm: true });
if (error) {
  console.error(error.message);
  process.exit(1);
}
const { error: pe } = await db
  .from("profiles")
  .insert({ id: data.user.id, full_name: fullName, email: email.toLowerCase(), role: "admin", role_group: "Team lead" });
if (pe) {
  console.error(pe.message);
  await db.auth.admin.deleteUser(data.user.id);
  process.exit(1);
}
console.log(`Admin created: ${fullName} <${email}>`);
