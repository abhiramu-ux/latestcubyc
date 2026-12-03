import { describe, expect, it } from "vitest";
import { applyOutcome, stageIndex } from "../stages";
import { followUpFor, nextFollowUp } from "../reminders";
import type { Outcome, Settings, Stage } from "../../types";

const S: Stage[] = [
  "Not contacted", "Email sent", "Follow-up 1", "Follow-up 2", "Follow-up 3", "Replied", "Call or meeting scheduled",
  "Proposal sent", "Negotiation", "Verbally agreed", "Agreement signed", "Payment received", "Declined", "Cold",
].map((name, i) => ({ name, position: i + 1, kind: i >= 12 ? "dead" : i >= 10 ? "closed" : "open" }));

const o = (key: string, target: string | null, reminder: Outcome["reminder"]): Outcome => ({
  key, label: key, target_stage: target, reminder, needs_amount: false, needs_reason: false, position: 0,
});
const callBack = o("call_back", "Call or meeting scheduled", "pick_date");
const proposalSent = o("proposal_sent", "Proposal sent", "proposal_gap");
const declined = o("declined", "Declined", "none");
const interested = o("interested", "Replied", "optional_date");
const notPicked = o("not_picked", null, "not_picked" as never);
notPicked.reminder = "next_day";
const verbal = o("verbal", "Verbally agreed", "none");
const spoke = o("spoke", null, "optional_date");

const settings = { proposal_gap_days: 3, retry_days: 1 } as Settings;

describe("stageIndex", () => {
  it("returns the stage's position", () => {
    expect(stageIndex("Proposal sent", S)).toBe(8);
    expect(stageIndex("Nope", S)).toBe(-1);
  });
});

describe("applyOutcome (forward only)", () => {
  it("never moves a company backward", () => {
    expect(applyOutcome("Negotiation", callBack, S)).toBe("Negotiation");
  });
  it("moves forward", () => {
    expect(applyOutcome("Email sent", proposalSent, S)).toBe("Proposal sent");
  });
  it("always applies a decline", () => {
    expect(applyOutcome("Negotiation", declined, S)).toBe("Declined");
  });
  it("revives a dead company when they get back", () => {
    expect(applyOutcome("Cold", interested, S)).toBe("Replied");
  });
  it("keeps the stage when the outcome has no target", () => {
    expect(applyOutcome("Proposal sent", spoke, S)).toBe("Proposal sent");
  });
  it("does not undo a signed deal with a decline from another contact", () => {
    expect(applyOutcome("Agreement signed", declined, S)).toBe("Agreement signed");
  });
});

describe("nextFollowUp", () => {
  it("retries a missed call the next day", () => {
    expect(nextFollowUp(notPicked, "2026-12-02", settings)).toBe("2026-12-03");
  });
  it("follows up a proposal after the gap", () => {
    expect(nextFollowUp(proposalSent, "2026-12-02", settings)).toBe("2026-12-05");
  });
  it("uses the picked date for a call-back", () => {
    expect(nextFollowUp(callBack, "2026-12-02", settings, "2026-12-09")).toBe("2026-12-09");
  });
  it("falls back to the next day when a call-back has no date", () => {
    expect(nextFollowUp(callBack, "2026-12-02", settings)).toBe("2026-12-03");
  });
  it("has no reminder after a verbal yes", () => {
    expect(nextFollowUp(verbal, "2026-12-02", settings)).toBeNull();
  });
  it("uses an optional date only when given", () => {
    expect(nextFollowUp(spoke, "2026-12-02", settings)).toBeNull();
    expect(nextFollowUp(spoke, "2026-12-02", settings, "2026-12-04")).toBe("2026-12-04");
  });
});

describe("followUpFor (the team's own choice on each call)", () => {
  it("keeps the automatic date when nothing is chosen", () => {
    expect(followUpFor(proposalSent, "2026-12-02", settings, null, null)).toBe("2026-12-05");
  });
  it("uses the chosen date over the automatic one", () => {
    expect(followUpFor(notPicked, "2026-12-02", settings, null, "2026-12-07")).toBe("2026-12-07");
  });
  it("sets a reminder even after an outcome that has none, when asked", () => {
    expect(followUpFor(verbal, "2026-12-02", settings, null, "2026-12-10")).toBe("2026-12-10");
  });
  it("clears the reminder on No follow-up", () => {
    expect(followUpFor(proposalSent, "2026-12-02", settings, null, "none")).toBeNull();
  });
  it("ignores a date in the past", () => {
    expect(followUpFor(proposalSent, "2026-12-02", settings, null, "2026-11-30")).toBe("2026-12-05");
  });
});
