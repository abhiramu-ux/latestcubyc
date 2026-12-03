import { requireProfile } from "@/lib/auth";
import { getLists, getPeople, getSettings } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { computeDashboard, type DashCompany } from "@/lib/domain/dashboard";
import { istDateOf, istTime, shortDay, todayIST } from "@/lib/domain/ist";
import { MissionDashboard, type DealCard } from "@/components/dashboard/MissionDashboard";
import { LiveFeed } from "./LiveFeed";

export const metadata = { title: "Dashboard" };

const LANE_STAGES = ["Proposal sent", "Negotiation", "Verbally agreed", "Agreement signed"];

export default async function DashboardPage() {
  await requireProfile();
  const db = await createClient();
  const [settings, lists, people] = await Promise.all([getSettings(), getLists(), getPeople()]);
  const season = settings.current_season_id;
  const [companies, reports, interactions, attendance, contacts] = await Promise.all([
    db.from("companies").select("id,name,stage,deal_type,quoted_cash,quoted_inkind,agreed_cash,agreed_inkind,signed_on,cash_received,tds,paid_on,lead_id,updated_at").eq("season_id", season).limit(5000),
    db.from("daily_reports").select("member_id,day,emails_sent,followups_sent,replies,meetings").eq("season_id", season).limit(5000),
    db.from("interactions").select("member_id,kind,outcome_key,happened_on,created_at").eq("season_id", season).limit(20000),
    db.from("attendance").select("member_id,day").eq("season_id", season).limit(5000),
    db.from("contacts").select("claimed_by,next_follow_up,company:companies!inner(season_id)").eq("company.season_id", season).limit(20000),
  ]);
  const today = todayIST();
  const rows = (companies.data ?? []) as (DashCompany & { name: string })[];
  const d = computeDashboard({
    companies: rows,
    settings,
    stages: lists.stages,
    reports: reports.data ?? [],
    interactions: interactions.data ?? [],
    attendance: attendance.data ?? [],
    people,
    contacts: (contacts.data ?? []) as { claimed_by: string | null; next_follow_up: string | null }[],
    today,
  });

  const nameOf = new Map(people.map((p) => [p.id, p.full_name]));
  const deals: DealCard[] = rows
    .filter((c) => LANE_STAGES.includes(c.stage))
    .map((c) => {
      const agreed = (c.agreed_cash ?? 0) + (c.agreed_inkind ?? 0);
      const quoted = (c.quoted_cash ?? 0) + (c.quoted_inkind ?? 0);
      return { id: c.id, name: c.name, stage: c.stage, amount: agreed || quoted, lead: c.lead_id ? nameOf.get(c.lead_id) ?? null : null, updated_at: c.updated_at };
    })
    .sort((a, b) => b.amount - a.amount);

  const stageCounts: Record<string, number> = {};
  for (const c of rows) stageCounts[c.stage] = (stageCounts[c.stage] ?? 0) + 1;

  const latestText = d.latestUpdateAt
    ? `Latest update ${shortDay(istDateOf(d.latestUpdateAt), today)}, ${istTime(d.latestUpdateAt)}`
    : "No updates logged yet";

  return (
    <MissionDashboard
      data={d}
      orbit={rows.map((c) => ({ id: c.id, name: c.name, stage: c.stage, amount: (c.agreed_cash ?? 0) + (c.agreed_inkind ?? 0) || (c.quoted_cash ?? 0) + (c.quoted_inkind ?? 0) }))}
      deals={deals}
      stageCounts={stageCounts}
      today={today}
      latestText={latestText}
      weeklyTarget={settings.weekly_target}
      weeklyMinCash={settings.weekly_min_cash}
      pipelineTarget={settings.weekly_target * Number(settings.pipeline_min)}
      minCashShare={Number(settings.min_cash_share)}
      feed={<LiveFeed />}
    />
  );
}
