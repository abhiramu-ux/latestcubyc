import { describe, expect, it } from "vitest";
import { staleActions } from "../stale";

const S = { stale_warn_days: 7, stale_release_days: 3 };
const c = (id: string, last: string | null, warned: string | null = null, claimed = "2026-11-20T05:00:00Z") => ({
  id, claimed_by: "m1", claimed_at: claimed, last_activity_at: last, stale_warned_at: warned,
});

describe("staleActions", () => {
  it("warns when a held contact has been quiet for the warn gap", () => {
    expect(staleActions([c("a", "2026-11-26T05:00:00Z")], "2026-12-03", S)).toEqual({ warn: ["a"], release: [] });
  });
  it("does nothing before the gap", () => {
    expect(staleActions([c("a", "2026-11-28T05:00:00Z")], "2026-12-03", S)).toEqual({ warn: [], release: [] });
  });
  it("releases once the release gap has passed since the warning with no activity", () => {
    expect(staleActions([c("a", "2026-11-20T05:00:00Z", "2026-11-30T03:00:00Z")], "2026-12-03", S)).toEqual({ warn: [], release: ["a"] });
  });
  it("does neither when there was activity after the warning", () => {
    expect(staleActions([c("a", "2026-12-01T05:00:00Z", "2026-11-30T03:00:00Z")], "2026-12-03", S)).toEqual({ warn: [], release: [] });
  });
  it("counts from the claim when nothing was ever logged", () => {
    expect(staleActions([c("a", null, null, "2026-11-25T05:00:00Z")], "2026-12-03", S)).toEqual({ warn: ["a"], release: [] });
  });
  it("ignores contacts nobody holds", () => {
    expect(staleActions([{ ...c("a", "2026-10-01T05:00:00Z"), claimed_by: null }], "2026-12-03", S)).toEqual({ warn: [], release: [] });
  });
});
