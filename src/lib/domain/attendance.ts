import { todayIST } from "./ist";

export type AttendanceRow = { member_id: string; day: string; started_at: string };

export interface AttendanceStore {
  find(memberId: string, day: string): Promise<AttendanceRow | null>;
  insert(row: AttendanceRow): Promise<{ conflict: boolean }>;
}

/** Records the first "Start work" of the member's IST day; later taps return the first time. */
export async function startWorkFor(db: AttendanceStore, memberId: string, now: Date = new Date()) {
  const day = todayIST(now);
  const existing = await db.find(memberId, day);
  if (existing) return { day, startedAt: existing.started_at };
  const row = { member_id: memberId, day, started_at: now.toISOString() };
  const { conflict } = await db.insert(row);
  if (conflict) {
    const won = await db.find(memberId, day);
    return { day, startedAt: won?.started_at ?? row.started_at };
  }
  return { day, startedAt: row.started_at };
}
