import type { SupabaseClient } from "@supabase/supabase-js";
import {
  ATTENDANCE_COLUMNS, CALL_COLUMNS, COMPANY_COLUMNS, CONTACT_COLUMNS, REPORT_COLUMNS, companyRow, type Cell,
} from "@/lib/export";
import { istTime } from "@/lib/domain/ist";

export const DATASETS: Record<string, string> = {
  companies: "Companies", contacts: "Contacts", calls: "Calls", reports: "Daily reports", attendance: "Attendance",
};
/** contacts carry personal phone numbers, so they are never offered as a no-sign-in feed */
export const FEEDABLE = ["companies", "calls", "reports", "attendance"];

export async function buildDataset(db: SupabaseClient, dataset: string, sp: URLSearchParams, meId: string | null): Promise<{ columns: string[]; rows: Cell[][] }> {
  const { data: s } = await db.from("settings").select("current_season_id").single();
  const season = s?.current_season_id;
  const { data: people } = await db.from("profiles").select("id,full_name");
  const names = new Map((people ?? []).map((p) => [p.id as string, p.full_name as string]));
  const who = (id: string | null) => (id ? names.get(id) ?? "" : "");

  let columns: string[] = [];
  let rows: Cell[][] = [];

  if (dataset === "companies") {
    let q = db.from("companies").select("*, contacts(claimed_by)").eq("season_id", season).order("name").limit(5000);
    for (const k of ["stage", "category", "tier"] as const) if (sp.get(k)) q = q.eq(k, sp.get(k)!);
    if (sp.get("q")) q = q.ilike("name", `%${sp.get("q")}%`);
    if (sp.get("retry")) q = q.eq("retry_next_year", true);
    const { data } = await q;
    const member = sp.get("mine") ? meId : sp.get("member");
    const list = (data ?? []).filter(
      (c) => !member || c.lead_id === member || (c.contacts as { claimed_by: string | null }[]).some((x) => x.claimed_by === member),
    );
    columns = COMPANY_COLUMNS;
    rows = list.map((c) => companyRow(c, names));
  } else if (dataset === "contacts") {
    const { data } = await db
      .from("contacts")
      .select("name,title,level,phone,email,linkedin,claimed_by,next_follow_up,last_activity_at,company:companies!inner(name,season_id)")
      .eq("company.season_id", season)
      .order("name")
      .limit(10000);
    columns = CONTACT_COLUMNS;
    rows = (data ?? []).map((c) => {
      const co = c.company as unknown as { name: string };
      return [c.name, co.name, c.title, c.level, c.phone, c.email, c.linkedin, who(c.claimed_by), c.next_follow_up, c.last_activity_at?.slice(0, 10) ?? ""];
    });
  } else if (dataset === "calls") {
    const { data } = await db
      .from("interactions")
      .select("happened_on,member_id,kind,outcome_key,stage_after,follow_up_on,notes,company:companies(name),contact:contacts(name)")
      .eq("season_id", season)
      .order("created_at", { ascending: false })
      .limit(20000);
    const { data: outs } = await db.from("outcomes").select("key,label");
    const label = new Map((outs ?? []).map((o) => [o.key as string, o.label as string]));
    columns = CALL_COLUMNS;
    rows = (data ?? []).map((i) => [
      i.happened_on, who(i.member_id), (i.company as unknown as { name: string } | null)?.name ?? "",
      (i.contact as unknown as { name: string } | null)?.name ?? "", i.kind, i.outcome_key ? label.get(i.outcome_key) ?? i.outcome_key : "",
      i.stage_after, i.follow_up_on, i.notes,
    ]);
  } else if (dataset === "reports") {
    const { data } = await db.from("daily_reports").select("*").eq("season_id", season).order("day", { ascending: false }).limit(10000);
    columns = REPORT_COLUMNS;
    rows = (data ?? []).map((r) => [r.day, who(r.member_id), r.emails_sent, r.followups_sent, r.replies, r.meetings, r.discuss_cash, r.discuss_inkind, r.highlights]);
  } else {
    const { data } = await db.from("attendance").select("day,member_id,started_at").eq("season_id", season).order("day", { ascending: false }).limit(10000);
    columns = ATTENDANCE_COLUMNS;
    rows = (data ?? []).map((a) => [a.day, who(a.member_id), istTime(a.started_at)]);
  }

  return { columns, rows };
}
