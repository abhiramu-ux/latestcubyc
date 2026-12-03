import { cx } from "./ui";

/** Nine line colours; each member keeps one for the season, like their own metro line. */
export const BAND_COLORS = ["#d42a21", "#1f4fd8", "#18924a", "#e3a008", "#0d8a8a", "#b23c86", "#e0641b", "#4a5878", "#6f8a12"];
const DARK_TEXT = new Set(["#e3a008"]);

export function bandColorFor(id: string | null | undefined, people: { id: string; created_at?: string }[]): string {
  if (!id) return "#8b95ae";
  const ordered = [...people].sort((a, b) => (a.created_at ?? "").localeCompare(b.created_at ?? "") || a.id.localeCompare(b.id));
  const i = ordered.findIndex((p) => p.id === id);
  return BAND_COLORS[(i < 0 ? 0 : i) % BAND_COLORS.length];
}

function initials(name: string) {
  const p = name.trim().split(/\s+/);
  return ((p[0]?.[0] ?? "") + (p.length > 1 ? p[p.length - 1][0] : "")).toUpperCase();
}

/** A member's nameplate: their line colour with initials, then their first name. */
export function MemberBand({ name, color, you, className }: { name: string; color: string; you?: boolean; className?: string }) {
  return (
    <span className={cx("inline-flex h-[22px] items-center gap-1.5 whitespace-nowrap text-[12.5px] font-semibold text-ink", className)} title={name}>
      <span
        aria-hidden
        className="grid size-[22px] place-items-center rounded-md text-[10.5px] font-bold tracking-[0.02em]"
        style={{ background: color, color: DARK_TEXT.has(color) ? "#0b1430" : "#fff" }}
      >
        {initials(name)}
      </span>
      {you ? "You" : name.split(" ")[0]}
    </span>
  );
}
