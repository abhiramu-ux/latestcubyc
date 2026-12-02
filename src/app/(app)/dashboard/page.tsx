import Link from "next/link";
import { requireProfile } from "@/lib/auth";
import { getLists, getPeople, getSettings } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { computeDashboard, type DashCompany } from "@/lib/domain/dashboard";
import { istDateOf, istTime, shortDay, todayIST } from "@/lib/domain/ist";
import { formatINR, formatLakh } from "@/lib/domain/money";
import { Card, cx } from "@/components/ui";
import { ExportMenu } from "@/components/ExportMenu";
import { LiveFeed } from "./LiveFeed";

export const metadata = { title: "Dashboard" };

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
  const d = computeDashboard({
    companies: (companies.data ?? []) as DashCompany[],
    settings,
    stages: lists.stages,
    reports: reports.data ?? [],
    interactions: interactions.data ?? [],
    attendance: attendance.data ?? [],
    people,
    contacts: (contacts.data ?? []) as { claimed_by: string | null; next_follow_up: string | null }[],
    today,
  });
  const maxStage = Math.max(1, ...d.byStage.map((s) => s.count));
  const currentWeek = d.weeks.find((w) => today >= w.starts && today <= w.ends);
  const pipelineTarget = settings.weekly_target * Number(settings.pipeline_min);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[26px] leading-tight font-bold">Sponsorship progress</h1>
          <p className="text-[13px] text-ink-3">
            {d.latestUpdateAt ? `Latest update ${shortDay(istDateOf(d.latestUpdateAt), today)}, ${istTime(d.latestUpdateAt)}` : "No updates logged yet"}
          </p>
        </div>
        <ExportMenu dataset="weekly" />
      </div>

      {/* headline */}
      <Card className="p-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[13px] text-ink-3">Closed against the {formatLakh(d.goal)} goal</p>
            <p className="display num mt-1 text-[44px] leading-none font-extrabold">{formatINR(d.closed - d.generalPartnersClosed)}</p>
          </div>
          <div className="text-right">
            <p className="num text-[22px] font-semibold">{d.daysToFest}</p>
            <p className="text-[13px] text-ink-3">days to the fest</p>
          </div>
        </div>
        <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-sunken" role="img" aria-label={`${Math.round(d.progressToGoal * 100)}% of goal`}>
          <div className="h-full rounded-full bg-navy" style={{ width: `${Math.min(100, d.progressToGoal * 100)}%` }} />
        </div>
        <p className="mt-1.5 text-[13px] text-ink-3"><span className="num">{(d.progressToGoal * 100).toFixed(1)}%</span> of goal · sponsorship deals only, general partners counted separately</p>
      </Card>

      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-line bg-line md:grid-cols-4 lg:grid-cols-6">
        <Tile label="Total quoted" value={d.totalQuoted} sub={`Proposals to ${d.proposalsCount} companies`} />
        <Tile label="Closed (signed)" value={d.closed} sub={`${d.dealsSigned} deals, cash + in-kind`} />
        <Tile label="Pending pipeline" value={d.pending} sub={`${d.inPlayCount} companies in play`} warn={d.pending < pipelineTarget} warnText={`below ${formatLakh(pipelineTarget)} (3× weekly)`} />
        <Tile label="Money raised" value={d.moneyRaised} sub={`TDS so far ${formatINR(d.tdsTotal)}`} />
        <Tile label="Payment pending" value={d.paymentPending} sub="Agreed cash not yet received" />
        <Tile label="Cash closed" value={d.cashClosed} sub={d.cashShare === null ? "Cash share –" : `Cash share ${Math.round(d.cashShare * 100)}% (min 70%)`} warn={d.cashShare !== null && d.cashShare < Number(settings.min_cash_share)} />
        <Tile label="In-kind closed" value={d.inkindClosed} sub="Food, prizes, stay (max 30%)" />
        <Tile label="General partners" value={d.generalPartnersClosed} sub="Tracked separately" />
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
        <Card>
          <div className="px-4 pt-4 pb-2">
            <h2 className="text-[15px] font-semibold">Pipeline by stage</h2>
            <p className="text-[13px] text-ink-3">Where every company stands</p>
          </div>
          <table className="w-full text-sm">
            <tbody>
              {d.byStage.map((s) => (
                <tr key={s.stage} className="group border-t border-line">
                  <td className="w-[42%] py-1.5 pl-4 text-[13px]">
                    <Link href={`/companies?stage=${encodeURIComponent(s.stage)}`} className="hover:underline">{s.stage}</Link>
                  </td>
                  <td className="py-1.5 pr-2">
                    <div className="flex items-center gap-2" title={`${s.stage}: ${s.count} companies, ${formatINR(s.quoted)} quoted`}>
                      <div className="h-3 rounded-r-[4px] bg-navy/80 group-hover:bg-navy" style={{ width: `${(s.count / maxStage) * 100}%`, minWidth: s.count ? 3 : 0 }} />
                      <span className="num text-[12px] text-ink-2">{s.count}</span>
                    </div>
                  </td>
                  <td className="num py-1.5 pr-4 text-right text-[12px] text-ink-3">{s.quoted ? formatLakh(s.quoted) : ""}</td>
                </tr>
              ))}
              <tr className="border-t border-line-strong font-medium">
                <td className="py-2 pl-4 text-[13px]">Total</td>
                <td className="num py-2 text-[12px]">{d.byStage.reduce((a, s) => a + s.count, 0)}</td>
                <td className="num py-2 pr-4 text-right text-[12px]">{formatLakh(d.totalQuoted)}</td>
              </tr>
            </tbody>
          </table>
        </Card>

        <Card className="overflow-hidden">
          <div className="px-4 pt-4 pb-2">
            <h2 className="text-[15px] font-semibold">Weekly closing: target vs actual</h2>
            <p className="text-[13px] text-ink-3">
              {formatLakh(settings.weekly_target)} a week, of which {formatLakh(settings.weekly_min_cash)} cash. Sponsorship deals only, dated by signing.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-[13px]">
              <thead className="border-y border-line bg-sunken text-left text-[12px] text-ink-3">
                <tr>
                  <th className="px-4 py-1.5 font-medium">Week</th>
                  <th className="px-2 py-1.5 font-medium">Closed vs target</th>
                  <th className="px-2 py-1.5 text-right font-medium">Cash</th>
                  <th className="px-2 py-1.5 text-right font-medium">Cumulative</th>
                  <th className="px-4 py-1.5 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {d.weeks.map((w) => (
                  <tr key={w.n} className={cx("border-b border-line last:border-0", w === currentWeek && "bg-gold-soft/50")}>
                    <td className="px-4 py-2 whitespace-nowrap">
                      <span className="font-medium">Week {w.n}</span>
                      <span className="block text-[11px] text-ink-3">{shortDay(w.starts)}–{shortDay(w.ends)}</span>
                    </td>
                    <td className="px-2 py-2">
                      <div className="relative h-3 w-full max-w-[200px] rounded-[3px] bg-sunken" title={`Closed ${formatINR(w.closed)} of ${formatINR(w.target)}`}>
                        <div className="absolute inset-y-0 left-0 rounded-[3px] bg-navy" style={{ width: `${Math.min(100, (w.closed / w.target) * 100)}%` }} />
                      </div>
                      <span className="num text-[11px] text-ink-3">{formatLakh(w.closed)} / {formatLakh(w.target)}</span>
                    </td>
                    <td className="num px-2 py-2 text-right">{formatLakh(w.cashClosed)}</td>
                    <td className="num px-2 py-2 text-right text-ink-2">{formatLakh(w.cumClosed)}<span className="text-ink-3"> / {formatLakh(w.cumTarget)}</span></td>
                    <td className="px-4 py-2"><WeekStatus s={w.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <Card className="overflow-hidden">
          <div className="flex items-end justify-between px-4 pt-4 pb-2">
            <div>
              <h2 className="text-[15px] font-semibold">Team this week</h2>
              <p className="text-[13px] text-ink-3">Last 7 days</p>
            </div>
            <Link href="/attendance" className="text-[13px] text-navy underline">Attendance</Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-[13px]">
              <thead className="border-y border-line bg-sunken text-left text-[12px] text-ink-3">
                <tr>
                  <th className="px-4 py-1.5 font-medium">Member</th>
                  <th className="px-2 py-1.5 text-right font-medium">Contacts</th>
                  <th className="px-2 py-1.5 text-right font-medium">Calls</th>
                  <th className="px-2 py-1.5 text-right font-medium">Proposals</th>
                  <th className="px-2 py-1.5 text-right font-medium">Closed</th>
                  <th className="px-2 py-1.5 text-right font-medium">Overdue</th>
                  <th className="px-4 py-1.5 text-right font-medium">Days in</th>
                </tr>
              </thead>
              <tbody>
                {d.members.map((m) => (
                  <tr key={m.id} className="border-b border-line last:border-0">
                    <td className="px-4 py-2">
                      <span className={cx("mr-2 inline-block size-1.5 rounded-full align-middle", m.presentToday ? "bg-good" : "bg-line-strong")} title={m.presentToday ? "Started work today" : "Not started today"} />
                      {m.name}
                    </td>
                    <td className="num px-2 py-2 text-right">{m.held}</td>
                    <td className="num px-2 py-2 text-right">{m.callsWeek}</td>
                    <td className="num px-2 py-2 text-right">{m.proposals}</td>
                    <td className="num px-2 py-2 text-right">{m.closed ? formatLakh(m.closed) : "–"}</td>
                    <td className={cx("num px-2 py-2 text-right", m.overdue ? "font-medium text-bad" : "")}>{m.overdue}</td>
                    <td className="num px-4 py-2 text-right">{m.daysPresentWeek}/7</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
        <LiveFeed />
      </div>

      <Card className="overflow-hidden">
        <details>
          <summary className="flex cursor-pointer items-center justify-between px-4 py-3">
            <span className="text-[15px] font-semibold">Daily summary</span>
            <span className="text-[13px] text-ink-3">{d.daily.length} days</span>
          </summary>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-[12px]">
              <thead className="border-y border-line bg-sunken text-right text-ink-3">
                <tr>
                  <th className="px-4 py-1.5 text-left font-medium">Date</th>
                  {["Emails", "Follow-ups", "Replies", "Calls", "Meetings", "Updates", "Signed", "Closed", "Cumulative", "Target", "Behind", "Payments"].map((h) => (
                    <th key={h} className="px-2 py-1.5 font-medium">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[...d.daily].reverse().map((r) => (
                  <tr key={r.day} className={cx("num border-b border-line text-right last:border-0", r.day === today && "bg-gold-soft/50")}>
                    <td className="px-4 py-1.5 text-left font-sans">{shortDay(r.day, today)}</td>
                    <td className="px-2">{r.emails}</td>
                    <td className="px-2">{r.followups}</td>
                    <td className="px-2">{r.replies}</td>
                    <td className="px-2">{r.calls}</td>
                    <td className="px-2">{r.meetings}</td>
                    <td className="px-2">{r.updates}</td>
                    <td className="px-2">{r.dealsSigned}</td>
                    <td className="px-2">{r.closed ? formatLakh(r.closed) : ""}</td>
                    <td className="px-2">{formatLakh(r.cumClosed)}</td>
                    <td className="px-2 text-ink-3">{formatLakh(r.cumTarget)}</td>
                    <td className={cx("px-2", r.behind ? "text-bad" : "")}>{r.behind ? formatLakh(r.behind) : ""}</td>
                    <td className="px-2">{r.paymentsReceived ? formatLakh(r.paymentsReceived) : ""}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      </Card>
    </div>
  );
}

function Tile({ label, value, sub, warn, warnText }: { label: string; value: number; sub: string; warn?: boolean; warnText?: string }) {
  return (
    <div className="bg-surface px-4 py-3">
      <p className="text-[12px] text-ink-3">{label}</p>
      <p className="num mt-0.5 text-[18px] font-medium">{formatINR(value)}</p>
      <p className={cx("text-[12px]", warn ? "text-warn" : "text-ink-3")}>{warn && warnText ? warnText : sub}</p>
    </div>
  );
}

function WeekStatus({ s }: { s: "Missed" | "In progress" | "Upcoming" | "Met" }) {
  const map = { Met: "text-good", Missed: "text-bad", "In progress": "text-ink font-medium", Upcoming: "text-ink-3" } as const;
  const mark = { Met: "✓ ", Missed: "✕ ", "In progress": "● ", Upcoming: "" } as const;
  return <span className={cx("whitespace-nowrap", map[s])}>{mark[s]}{s}</span>;
}
