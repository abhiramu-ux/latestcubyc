import { describe, expect, it } from "vitest";
import { addDays, daysBetween, istDateOf, todayIST } from "../ist";

describe("IST dates", () => {
  it("counts 23:50 IST as the same IST day", () => {
    expect(todayIST(new Date("2026-12-02T18:20:00Z"))).toBe("2026-12-02");
  });
  it("rolls to the next IST day just after midnight IST", () => {
    expect(todayIST(new Date("2026-12-02T18:31:00Z"))).toBe("2026-12-03");
  });
  it("converts a timestamp string to its IST date", () => {
    expect(istDateOf("2026-11-30T20:00:00Z")).toBe("2026-12-01");
  });
  it("adds days across a year boundary", () => {
    expect(addDays("2026-12-30", 3)).toBe("2027-01-02");
  });
  it("counts days between two dates", () => {
    expect(daysBetween("2026-12-02", "2027-02-04")).toBe(64);
    expect(daysBetween("2026-12-05", "2026-12-02")).toBe(-3);
  });
});
