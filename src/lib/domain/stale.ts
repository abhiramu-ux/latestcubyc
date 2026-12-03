import { daysBetween, istDateOf } from "./ist";

export type StaleContact = {
  id: string;
  claimed_by: string | null;
  claimed_at: string | null;
  last_activity_at: string | null;
  stale_warned_at: string | null;
};

/**
 * A held contact quiet for `stale_warn_days` gets a warning; if still quiet
 * `stale_release_days` after that warning, it is released for anyone to claim.
 */
export function staleActions(
  contacts: StaleContact[],
  today: string,
  s: { stale_warn_days: number; stale_release_days: number },
): { warn: string[]; release: string[] } {
  const warn: string[] = [];
  const release: string[] = [];
  for (const c of contacts) {
    if (!c.claimed_by) continue;
    const last = c.last_activity_at ?? c.claimed_at;
    if (!last) continue;
    const warned = c.stale_warned_at;
    if (warned && last <= warned) {
      if (daysBetween(istDateOf(warned), today) >= s.stale_release_days) release.push(c.id);
      continue;
    }
    if (daysBetween(istDateOf(last), today) >= s.stale_warn_days) warn.push(c.id);
  }
  return { warn, release };
}
