import { describe, expect, it } from "vitest";
import { computeDashboard, type DashCompany } from "../dashboard";
import type { Settings, Stage } from "../../types";

const S: Stage[] = [
  "Not contacted", "Email sent", "Follow-up 1", "Follow-up 2", "Follow-up 3", "Replied", "Call or meeting scheduled",
  "Proposal sent", "Negotiation", "Verbally agreed", "Agreement signed", "Payment received", "Declined", "Cold",
].map((name, i) => ({ name, position: i + 1, kind: i >= 12 ? "dead" : i >= 10 ? "closed" : "open" }));

const settings = {
  goal: 10000000, weekly_target: 1000000, weekly_min_cash: 700000, min_cash_share: 0.7,
  campaign_start: "2026-11-16", campaign_weeks: 10, fest_start: "2027-02-04", fest_end: "2027-02-05",
} as Settings;

const base: Omit<DashCompany, "id" | "stage" | "quoted_cash"> = {
  deal_type: "Sponsorship", quoted_inkind: 0, agreed_cash: 0, agreed_inkind: 0, signed_on: null,
  cash_received: 0, tds: 0, paid_on: null, lead_id: null, updated_at: "2026-11-14T10:00:00Z",
};
const co = (id: string, stage: string, quoted = 0, extra: Partial<DashCompany> = {}): DashCompany => ({ ...base, id, stage, quoted_cash: quoted, ...extra });

// mirrors the live tracker on 2 Dec 2026: 49 email sent, 2 FU1, 1 meeting, 7 proposals (19L), 1 negotiation, 6 declined (7L), 1 cold
const tracker: DashCompany[] = [
  ...Array.from({ length: 49 }, (_, i) => co(`e${i}`, "Email sent")),
  co("f1", "Follow-up 1"), co("f2", "Follow-up 1"),
  co("m1", "Call or meeting scheduled"),
  co("p1", "Proposal sent", 1200000), co("p2", "Proposal sent", 700000),
  ...Array.from({ length: 5 }, (_, i) => co(`p${i + 3}`, "Proposal sent")),
  co("n1", "Negotiation"),
  co("d1", "Declined", 700000), ...Array.from({ length: 5 }, (_, i) => co(`d${i + 2}`, "Declined")),
  co("c1", "Cold"),
];

describe("computeDashboard on the current tracker", () => {
  const d = computeDashboard({ companies: tracker, settings, stages: S, reports: [], interactions: [], attendance: [], people: [], contacts: [], today: "2026-12-02" });
  it("totals quoted across all companies including declined", () => {
    expect(d.totalQuoted).toBe(2600000);
    expect(d.proposalsCount).toBe(3);
  });
  it("counts pending only for companies still in play", () => {
    expect(d.pending).toBe(1900000);
    expect(d.inPlayCount).toBe(2);
  });
  it("breaks the pipeline down by stage", () => {
    expect(d.byStage.find((s) => s.stage === "Proposal sent")).toEqual({ stage: "Proposal sent", count: 7, quoted: 1900000 });
    expect(d.byStage.find((s) => s.stage === "Declined")).toEqual({ stage: "Declined", count: 6, quoted: 700000 });
    expect(d.byStage.reduce((a, s) => a + s.count, 0)).toBe(67);
  });
  it("counts days to the fest", () => {
    expect(d.daysToFest).toBe(64);
  });
  it("marks past weeks missed and the current week in progress", () => {
    expect(d.weeks[0]).toMatchObject({ n: 1, starts: "2026-11-16", ends: "2026-11-22", target: 1000000, cashTarget: 700000, status: "Missed" });
    expect(d.weeks[2].status).toBe("In progress");
    expect(d.weeks[3].status).toBe("Upcoming");
    expect(d.weeks[9].cumTarget).toBe(10000000);
  });
});

describe("closed deals", () => {
  const companies = [
    co("a", "Agreement signed", 2000000, { agreed_cash: 1400000, agreed_inkind: 600000, signed_on: "2026-11-25", cash_received: 700000, tds: 14000 }),
    co("g", "Payment received", 0, { deal_type: "General Partner", agreed_inkind: 300000, signed_on: "2026-11-26" }),
    co("v", "Verbally agreed", 500000, { agreed_cash: 500000 }),
  ];
  const d = computeDashboard({ companies, settings, stages: S, reports: [], interactions: [], attendance: [], people: [], contacts: [], today: "2026-12-02" });
  it("counts only signed or paid deals as closed, at agreed amounts", () => {
    expect(d.closed).toBe(2300000);
    expect(d.dealsSigned).toBe(2);
    expect(d.cashClosed).toBe(1400000);
    expect(d.inkindClosed).toBe(900000);
  });
  it("works out payment pending as agreed cash (signed or verbal) minus received minus TDS", () => {
    expect(d.moneyRaised).toBe(700000);
    expect(d.tdsTotal).toBe(14000);
    expect(d.paymentPending).toBe(686000 + 500000);
  });
  it("keeps general partners out of progress and the weekly numbers", () => {
    expect(d.generalPartnersClosed).toBe(300000);
    expect(d.progressToGoal).toBeCloseTo(0.2);
    expect(d.cashShare).toBeCloseTo(0.7);
    expect(d.weeks[1]).toMatchObject({ n: 2, closed: 2000000, cashClosed: 1400000, status: "Met" });
  });
  it("dates closed deals by the signing date in the daily summary", () => {
    expect(d.daily.find((r) => r.day === "2026-11-25")?.closed).toBe(2000000);
    expect(d.daily.find((r) => r.day === "2026-11-26")?.generalPartnerClosed).toBe(300000);
  });
});

describe("verbally agreed with only an agreed amount", () => {
  // like South Indian Bank: agreed 7L on a call, nothing quoted, not signed yet
  const companies = [
    co("sib", "Verbally agreed", 0, { agreed_cash: 700000 }),
    co("n", "Negotiation", 400000),
    co("s", "Agreement signed", 0, { agreed_cash: 300000, signed_on: "2026-11-25" }),
  ];
  const d = computeDashboard({ companies, settings, stages: S, reports: [], interactions: [], attendance: [], people: [], contacts: [], today: "2026-12-02" });
  it("counts the agreed amount in the pipeline", () => {
    expect(d.pending).toBe(1100000);
    expect(d.inPlayCount).toBe(2);
    expect(d.byStage.find((s) => s.stage === "Verbally agreed")).toEqual({ stage: "Verbally agreed", count: 1, quoted: 700000 });
  });
  it("counts verbally agreed and signed cash not yet received as payment pending", () => {
    expect(d.paymentPending).toBe(1000000);
  });
  it("still does not count a verbal agreement as closed", () => {
    expect(d.closed).toBe(300000);
    expect(d.dealsSigned).toBe(1);
  });
});
