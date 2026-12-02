import { describe, expect, it } from "vitest";
import { bucketFollowUps } from "../followups";

const c = (id: string, next: string | null) => ({ id, next_follow_up: next });

describe("bucketFollowUps", () => {
  const today = "2026-12-02";
  const rows = [
    c("old", "2026-11-28"),
    c("yday", "2026-12-01"),
    c("now", "2026-12-02"),
    c("soon", "2026-12-05"),
    c("edge", "2026-12-09"),
    c("far", "2026-12-10"),
    c("none", null),
  ];
  const b = bucketFollowUps(rows, today);

  it("puts past dates in overdue, oldest first", () => {
    expect(b.overdue.map((x) => x.id)).toEqual(["old", "yday"]);
  });
  it("puts today's in today", () => {
    expect(b.today.map((x) => x.id)).toEqual(["now"]);
  });
  it("puts the next 7 days in upcoming", () => {
    expect(b.upcoming.map((x) => x.id)).toEqual(["soon", "edge"]);
  });
  it("leaves out contacts with no follow-up date", () => {
    const all = [...b.overdue, ...b.today, ...b.upcoming].map((x) => x.id);
    expect(all).not.toContain("none");
    expect(all).not.toContain("far");
  });
});
