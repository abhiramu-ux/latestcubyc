import { addDays } from "./ist";

export function bucketFollowUps<T extends { next_follow_up: string | null }>(rows: T[], today: string) {
  const horizon = addDays(today, 7);
  const dated = rows.filter((r) => r.next_follow_up).sort((a, b) => a.next_follow_up!.localeCompare(b.next_follow_up!));
  return {
    overdue: dated.filter((r) => r.next_follow_up! < today),
    today: dated.filter((r) => r.next_follow_up === today),
    upcoming: dated.filter((r) => r.next_follow_up! > today && r.next_follow_up! <= horizon),
  };
}
