import { describe, expect, it } from "vitest";
import { carryCompany } from "../season";

const old = {
  id: "c1", name: "Rapido", name_norm: "rapido", category: "Mobility", deal_type: "Sponsorship", tier: "Title sponsor",
  stage: "Declined", lead_id: "m1", source: "Cold call", quoted_cash: 500000, agreed_cash: 0, research: "Big on campus",
  notes: "Call Priya", decline_reason: "Budget spent", retry_next_year: true,
};

describe("carryCompany", () => {
  it("starts the company fresh in the new season but keeps what was learned", () => {
    const n = carryCompany(old, "s2", "admin1");
    expect(n).toMatchObject({
      season_id: "s2", name: "Rapido", name_norm: "rapido", category: "Mobility", stage: "Not contacted",
      lead_id: null, research: "Big on campus", notes: "Call Priya", retry_next_year: true, created_by: "admin1",
    });
    expect(n).not.toHaveProperty("quoted_cash");
    expect(n).not.toHaveProperty("id");
  });
  it("records last season's ending in the notes", () => {
    expect(carryCompany(old, "s2", "a").last_season).toBe("Declined (Budget spent)");
  });
});
