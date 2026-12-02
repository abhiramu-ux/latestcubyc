import { describe, expect, it } from "vitest";
import { checkClash, checkDoNotPitch, needsApproval } from "../safeguards";
import type { Category, Stage, Tier } from "../../types";

const S: Stage[] = [
  "Not contacted", "Email sent", "Follow-up 1", "Follow-up 2", "Follow-up 3", "Replied", "Call or meeting scheduled",
  "Proposal sent", "Negotiation", "Verbally agreed", "Agreement signed", "Payment received", "Declined", "Cold",
].map((name, i) => ({ name, position: i + 1, kind: i >= 12 ? "dead" : i >= 10 ? "closed" : "open" }));

const tier = (name: string, price: number | null, slots: number | null, deal_type = "Sponsorship"): Tier => ({
  id: name, name, deal_type, brochure_price: price, slots, default_deliverables: [], position: 0, active: true,
});
const tiers = [tier("Title sponsor", 4000000, 1), tier("Powered by partner", 2000000, 1), tier("General partner – Media", null, null, "General Partner")];
const cat = (name: string, exclusive = false, dnp = false): Category => ({ id: name, name, exclusive, do_not_pitch: dnp, position: 0, active: true });
const cats = [cat("Mobile brand", true), cat("Other"), cat("Energy drinks", false, true)];

const co = (id: string, name: string, stage: string, tier: string | null, category: string | null = null) => ({ id, name, stage, tier, category });

describe("checkClash", () => {
  it("warns when a second company is proposed a single-slot tier", () => {
    const all = [co("1", "Rapido", "Proposal sent", "Title sponsor")];
    expect(checkClash(co("2", "Navi", "Proposal sent", "Title sponsor"), all, tiers, cats, S)).toEqual([
      { kind: "slot_full", other: "Rapido" },
    ]);
  });
  it("ignores companies that declined", () => {
    const all = [co("1", "Rapido", "Declined", "Title sponsor")];
    expect(checkClash(co("2", "Navi", "Proposal sent", "Title sponsor"), all, tiers, cats, S)).toEqual([]);
  });
  it("ignores early-stage companies holding the tier", () => {
    const all = [co("1", "Rapido", "Email sent", "Title sponsor")];
    expect(checkClash(co("2", "Navi", "Proposal sent", "Title sponsor"), all, tiers, cats, S)).toEqual([]);
  });
  it("warns when an exclusive category already has a signed sponsor", () => {
    const all = [co("1", "Samsung", "Agreement signed", "Powered by partner", "Mobile brand")];
    expect(checkClash(co("2", "Vivo", "Proposal sent", null, "Mobile brand"), all, tiers, cats, S)).toEqual([
      { kind: "category_taken", other: "Samsung" },
    ]);
  });
  it("does not compare a company with itself", () => {
    const self = co("1", "Rapido", "Proposal sent", "Title sponsor");
    expect(checkClash(self, [self], tiers, cats, S)).toEqual([]);
  });
});

describe("checkDoNotPitch", () => {
  const kw = ["red bull", "tobacco", "aerated"];
  it("matches a keyword in the company name", () => {
    expect(checkDoNotPitch("Red Bull India", null, kw, cats)).toBe("red bull");
  });
  it("matches a category flagged do-not-pitch", () => {
    expect(checkDoNotPitch("Zing", "Energy drinks", kw, cats)).toBe("Energy drinks");
  });
  it("does not match the allowed non-aerated category by keyword", () => {
    expect(checkDoNotPitch("Paper Boat", "Snacks & beverages (non-aerated, non-caffeinated)", kw, cats)).toBeNull();
  });
  it("matches whole words only", () => {
    expect(checkDoNotPitch("Tobaccoless Farms", null, ["tobacco"], cats)).toBeNull();
  });
});

describe("needsApproval", () => {
  const settings = { min_cash_share: 0.7 };
  const t = tiers[1]; // Powered by, 20L
  it("passes a deal at 70% cash and full price", () => {
    expect(needsApproval({ agreed_cash: 1400000, agreed_inkind: 600000, deal_type: "Sponsorship" }, t, settings)).toBe(false);
  });
  it("flags a deal under 70% cash", () => {
    expect(needsApproval({ agreed_cash: 1300000, agreed_inkind: 700000, deal_type: "Sponsorship" }, t, settings)).toBe(true);
  });
  it("flags a deal below brochure price", () => {
    expect(needsApproval({ agreed_cash: 1500000, agreed_inkind: 0, deal_type: "Sponsorship" }, t, settings)).toBe(true);
  });
  it("never flags general partners", () => {
    expect(needsApproval({ agreed_cash: 0, agreed_inkind: 500000, deal_type: "General Partner" }, tiers[2], settings)).toBe(false);
  });
  it("does not flag before anything is agreed", () => {
    expect(needsApproval({ agreed_cash: 0, agreed_inkind: 0, deal_type: "Sponsorship" }, t, settings)).toBe(false);
  });
});
