import { describe, expect, it } from "vitest";
import { startWorkFor, type AttendanceStore } from "../attendance";

function memoryStore(): AttendanceStore & { rows: { member_id: string; day: string; started_at: string }[] } {
  const rows: { member_id: string; day: string; started_at: string }[] = [];
  return {
    rows,
    async find(memberId, day) {
      return rows.find((r) => r.member_id === memberId && r.day === day) ?? null;
    },
    async insert(row) {
      if (rows.some((r) => r.member_id === row.member_id && r.day === row.day)) return { conflict: true };
      rows.push(row);
      return { conflict: false };
    },
  };
}

describe("startWorkFor", () => {
  it("records the first tap of the IST day", async () => {
    const db = memoryStore();
    const r = await startWorkFor(db, "m1", new Date("2026-12-02T04:12:00Z"));
    expect(r.day).toBe("2026-12-02");
    expect(r.startedAt).toBe("2026-12-02T04:12:00.000Z");
    expect(db.rows).toHaveLength(1);
  });

  it("keeps the first time when tapped again the same day", async () => {
    const db = memoryStore();
    await startWorkFor(db, "m1", new Date("2026-12-02T04:12:00Z"));
    const again = await startWorkFor(db, "m1", new Date("2026-12-02T09:00:00Z"));
    expect(again.startedAt).toBe("2026-12-02T04:12:00.000Z");
    expect(db.rows).toHaveLength(1);
  });

  it("treats 00:10 IST as a new day", async () => {
    const db = memoryStore();
    await startWorkFor(db, "m1", new Date("2026-12-02T04:12:00Z"));
    const next = await startWorkFor(db, "m1", new Date("2026-12-02T18:40:00Z"));
    expect(next.day).toBe("2026-12-03");
    expect(db.rows).toHaveLength(2);
  });
});
