import { describe, expect, it } from "vitest";
import { settingsSchema } from "../settings";

const ok = {
  goal: "10000000", weekly_target: "1000000", weekly_min_cash: "700000", min_cash_share: "70",
  campaign_start: "2026-11-16", campaign_weeks: "10", fest_start: "2027-02-04", fest_end: "2027-02-05",
  proposal_gap_days: "3", retry_days: "1", stale_warn_days: "7", stale_release_days: "3",
  digest_enabled: "on", digest_hour: "8", brochure_link: "",
};

describe("settingsSchema", () => {
  it("turns the form into numbers, a 0-1 cash share and a boolean", () => {
    const r = settingsSchema.parse(ok);
    expect(r.goal).toBe(10000000);
    expect(r.min_cash_share).toBe(0.7);
    expect(r.digest_enabled).toBe(true);
    expect(r.brochure_link).toBeNull();
  });
  it("reads an unticked box as off", () => {
    const { digest_enabled, ...rest } = ok;
    void digest_enabled;
    expect(settingsSchema.parse(rest).digest_enabled).toBe(false);
  });
  it("accepts amounts typed with commas", () => {
    expect(settingsSchema.parse({ ...ok, goal: "1,00,00,000" }).goal).toBe(10000000);
  });
  it("refuses a fest that ends before it starts", () => {
    const r = settingsSchema.safeParse({ ...ok, fest_end: "2027-02-03" });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0].message).toBe("The fest can't end before it starts.");
  });
  it("needs at least one day between a proposal and its follow-up", () => {
    expect(settingsSchema.safeParse({ ...ok, proposal_gap_days: "0" }).success).toBe(false);
  });
  it("keeps the morning email hour on the clock", () => {
    expect(settingsSchema.safeParse({ ...ok, digest_hour: "25" }).success).toBe(false);
  });
});
