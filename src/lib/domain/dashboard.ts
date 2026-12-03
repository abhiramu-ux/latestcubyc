import type { Profile, Settings, Stage } from "../types";
import { addDays, daysBetween } from "./ist";
import { stageKind } from "./stages";

export type DashCompany = {
  id: string;
  stage: string;
  deal_type: string;
  quoted_cash: number;
  quoted_inkind: number;
  agreed_cash: number;
  agreed_inkind: number;
  signed_on: string | null;
  cash_received: number;
  tds: number;
  paid_on: string | null;
  lead_id: string | null;
  updated_at: string;
};
type Report = { member_id: string; day: string; emails_sent: number; followups_sent: number; replies: number; meetings: number };
type Int = { member_id: string; kind: string; outcome_key: string | null; happened_on: string; created_at?: string };
type Att = { member_id: string; day: string };
type ContactLite = { claimed_by: string | null; next_follow_up: string | null };

export type WeekRow = {
  n: number; starts: string; ends: string; target: number; closed: number; cashTarget: number; cashClosed: number;
  shortfall: number; cashShortfall: number; status: "Missed" | "In progress" | "Upcoming" | "Met"; cumClosed: number; cumTarget: number;
};
export type DailyRow = {
  day: string; emails: number; followups: number; replies: number; calls: number; meetings: number; updates: number;
  dealsSigned: number; cash: number; inkind: number; closed: number; cumClosed: number; cumTarget: number; behind: number;
  generalPartnerClosed: number; paymentsReceived: number;
};
export type MemberRow = { id: string; name: string; held: number; callsWeek: number; proposals: number; closed: number; overdue: number; daysPresentWeek: number; presentToday: boolean };

export function computeDashboard(input: {
  companies: DashCompany[];
  settings: Settings;
  stages: Stage[];
  reports: Report[];
  interactions: Int[];
  attendance: Att[];
  people: Pick<Profile, "id" | "full_name" | "role" | "active">[];
  contacts: ContactLite[];
  today: string;
}) {
  const { companies, settings: s, stages, reports, interactions, attendance, people, contacts, today } = input;
  const isClosed = (c: DashCompany) => stageKind(c.stage, stages) === "closed";
  const isDead = (c: DashCompany) => stageKind(c.stage, stages) === "dead";
  const isGP = (c: DashCompany) => c.deal_type === "General Partner";
  const quoted = (c: DashCompany) => c.quoted_cash + c.quoted_inkind;
  // what a deal is worth now: the agreed amount once there is one, else the quote
  const value = (c: DashCompany) => c.agreed_cash + c.agreed_inkind || quoted(c);
  // money promised: signed deals and verbal agreements, owed until paid
  const committed = (c: DashCompany) => isClosed(c) || c.stage === "Verbally agreed";
  const V = (c: DashCompany) => (isClosed(c) ? c.agreed_cash : 0);
  const W = (c: DashCompany) => (isClosed(c) ? c.agreed_inkind : 0);
  const X = (c: DashCompany) => V(c) + W(c);
  const sum = <T,>(xs: T[], f: (x: T) => number) => xs.reduce((a, x) => a + f(x), 0);

  const sponsorship = companies.filter((c) => !isGP(c));
  const closed = sum(companies, X);
  const gpClosed = sum(companies.filter(isGP), X);
  const spClosed = sum(sponsorship, X);
  const open = companies.filter((c) => !isClosed(c) && !isDead(c));

  const byStage = stages
    .slice()
    .sort((a, b) => a.position - b.position)
    .map((st) => {
      const cs = companies.filter((c) => c.stage === st.name);
      return { stage: st.name, count: cs.length, quoted: sum(cs, value) };
    });

  // weekly closing (sponsorship only, dated by signing)
  const weeks: WeekRow[] = [];
  let cumClosed = 0;
  for (let n = 1; n <= s.campaign_weeks; n++) {
    const starts = addDays(s.campaign_start, 7 * (n - 1));
    const ends = addDays(starts, 6);
    const inWeek = sponsorship.filter((c) => isClosed(c) && c.signed_on && c.signed_on >= starts && c.signed_on <= ends);
    const wClosed = sum(inWeek, X);
    const wCash = sum(inWeek, V);
    cumClosed += wClosed;
    const met = wClosed >= s.weekly_target && wCash >= s.weekly_min_cash;
    const status: WeekRow["status"] = today > ends ? (met ? "Met" : "Missed") : today >= starts ? (met ? "Met" : "In progress") : "Upcoming";
    weeks.push({
      n, starts, ends, target: s.weekly_target, closed: wClosed, cashTarget: s.weekly_min_cash, cashClosed: wCash,
      shortfall: Math.max(0, s.weekly_target - wClosed), cashShortfall: Math.max(0, s.weekly_min_cash - wCash),
      status, cumClosed, cumTarget: s.weekly_target * n,
    });
  }

  // daily summary
  const firstDays = [
    s.campaign_start,
    ...reports.map((r) => r.day),
    ...interactions.map((i) => i.happened_on),
    ...companies.map((c) => c.signed_on).filter(Boolean) as string[],
  ].sort();
  const start = firstDays[0] < s.campaign_start ? firstDays[0] : s.campaign_start;
  const daily: DailyRow[] = [];
  let cum = 0;
  for (let d = start; d <= today; d = addDays(d, 1)) {
    const rs = reports.filter((r) => r.day === d);
    const is = interactions.filter((i) => i.happened_on === d);
    const signed = companies.filter((c) => isClosed(c) && c.signed_on === d);
    const sp = signed.filter((c) => !isGP(c));
    const dayClosed = sum(sp, X);
    cum += dayClosed;
    const cumTarget = d < s.campaign_start ? 0 : Math.min(s.campaign_weeks * s.weekly_target, (s.weekly_target * (daysBetween(s.campaign_start, d) + 1)) / 7);
    daily.push({
      day: d,
      emails: sum(rs, (r) => r.emails_sent),
      followups: sum(rs, (r) => r.followups_sent),
      replies: sum(rs, (r) => r.replies),
      calls: is.filter((i) => i.kind === "call").length,
      meetings: sum(rs, (r) => r.meetings),
      updates: is.length,
      dealsSigned: signed.length,
      cash: sum(sp, V),
      inkind: sum(sp, W),
      closed: dayClosed,
      cumClosed: cum,
      cumTarget: Math.round(cumTarget),
      behind: Math.max(0, Math.round(cumTarget) - cum),
      generalPartnerClosed: sum(signed.filter(isGP), X),
      paymentsReceived: sum(companies.filter((c) => c.paid_on === d), (c) => c.cash_received),
    });
  }

  // per member, this campaign week (or the last 7 days before the campaign)
  const weekStart = addDays(today, -6);
  const members: MemberRow[] = people
    .filter((p) => p.role !== "faculty" && p.active)
    .map((p) => ({
      id: p.id,
      name: p.full_name,
      held: contacts.filter((c) => c.claimed_by === p.id).length,
      callsWeek: interactions.filter((i) => i.member_id === p.id && i.kind === "call" && i.happened_on >= weekStart).length,
      proposals: interactions.filter((i) => i.member_id === p.id && i.outcome_key === "proposal_sent").length,
      closed: sum(companies.filter((c) => c.lead_id === p.id), X),
      overdue: contacts.filter((c) => c.claimed_by === p.id && c.next_follow_up && c.next_follow_up < today).length,
      daysPresentWeek: new Set(attendance.filter((a) => a.member_id === p.id && a.day >= weekStart).map((a) => a.day)).size,
      presentToday: attendance.some((a) => a.member_id === p.id && a.day === today),
    }));

  const latest = [...companies.map((c) => c.updated_at), ...interactions.map((i) => i.created_at ?? "")].filter(Boolean).sort().at(-1) ?? null;

  return {
    goal: s.goal,
    totalQuoted: sum(companies, quoted),
    proposalsCount: companies.filter((c) => quoted(c) > 0).length,
    closed,
    dealsSigned: companies.filter(isClosed).length,
    pending: sum(open, value),
    inPlayCount: open.filter((c) => value(c) > 0).length,
    moneyRaised: sum(companies, (c) => c.cash_received),
    tdsTotal: sum(companies, (c) => c.tds),
    paymentPending: sum(companies.filter(committed), (c) => Math.max(0, c.agreed_cash - c.cash_received - c.tds)),
    cashClosed: sum(companies, V),
    inkindClosed: sum(companies, W),
    cashShare: spClosed ? sum(sponsorship, V) / spClosed : null,
    generalPartnersClosed: gpClosed,
    progressToGoal: s.goal ? spClosed / s.goal : 0,
    daysToFest: Math.max(0, daysBetween(today, s.fest_start)),
    latestUpdateAt: latest,
    byStage,
    weeks,
    daily,
    members,
  };
}

export type Dashboard = ReturnType<typeof computeDashboard>;
