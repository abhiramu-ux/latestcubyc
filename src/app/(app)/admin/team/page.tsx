import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { PageHead } from "@/components/ui";
import { todayIST } from "@/lib/domain/ist";
import { TeamTable } from "./TeamTable";
import type { Profile } from "@/lib/types";

export const metadata = { title: "Team" };

export default async function TeamPage() {
  const me = await requireRole("admin");
  const db = await createClient();
  const [{ data: people }, { data: claims }, { data: att }] = await Promise.all([
    db.from("profiles").select("*").order("active", { ascending: false }).order("full_name"),
    db.from("contacts").select("claimed_by").not("claimed_by", "is", null),
    db.from("attendance").select("member_id,day").order("day", { ascending: false }).limit(500),
  ]);
  const held: Record<string, number> = {};
  for (const c of claims ?? []) held[c.claimed_by] = (held[c.claimed_by] ?? 0) + 1;
  const lastDay: Record<string, string> = {};
  for (const a of att ?? []) if (!lastDay[a.member_id]) lastDay[a.member_id] = a.day;

  return (
    <div>
      <PageHead title="Team" sub="Add people, create their logins, reset passwords, remove or restore access." />
      <TeamTable people={(people ?? []) as Profile[]} held={held} lastDay={lastDay} today={todayIST()} meId={me.id} />
    </div>
  );
}
