/** Ranking for type-ahead suggestions: what the typed letters start, then a word they start, then anywhere. */

const fold = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ").trim();

/** 0 = name starts with it, 1 = a later word starts with it, 2 = contains it, -1 = no match. */
export function matchRank(name: string, q: string): number {
  const n = fold(name);
  const t = fold(q);
  if (!t) return -1;
  if (n.startsWith(t)) return 0;
  if (n.split(/[\s\-&.,/()]+/).some((w) => w.startsWith(t))) return 1;
  // also ignore spaces and punctuation, so "redbull" finds "Red Bull"
  const squash = (s: string) => s.replace(/[^a-z0-9]/g, "");
  if (squash(n).startsWith(squash(t)) && squash(t)) return 1;
  return n.includes(t) ? 2 : -1;
}

/** The best matches for q, best first; ties go to the shorter name, then alphabetical. */
export function rankByName<T>(items: T[], q: string, name: (x: T) => string, limit = 8): T[] {
  const scored: { x: T; r: number; n: string }[] = [];
  for (const x of items) {
    const r = matchRank(name(x), q);
    if (r >= 0) scored.push({ x, r, n: name(x) });
  }
  scored.sort((a, b) => a.r - b.r || a.n.length - b.n.length || a.n.localeCompare(b.n));
  return scored.slice(0, limit).map((s) => s.x);
}

/** Moves the highlighted row with the arrow keys, wrapping at both ends; -1 means none. */
export function moveHighlight(current: number, count: number, dir: 1 | -1): number {
  if (count === 0) return -1;
  if (current < 0) return dir === 1 ? 0 : count - 1;
  return (current + dir + count) % count;
}
