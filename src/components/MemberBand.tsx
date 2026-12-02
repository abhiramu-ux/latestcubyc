import { cx } from "./ui";

/** Ten Tyvek colours; each member keeps one for the season. */
export const BAND_COLORS = ["#c6ff3d", "#ff5fae", "#9d8cff", "#45e3ff", "#ffb547", "#3ee08f", "#ff8a5c", "#f6e05e", "#7aa2ff", "#e879f9"];

export function bandColorFor(id: string | null | undefined, people: { id: string; created_at?: string }[]): string {
  if (!id) return "#3d3566";
  const ordered = [...people].sort((a, b) => (a.created_at ?? "").localeCompare(b.created_at ?? "") || a.id.localeCompare(b.id));
  const i = ordered.findIndex((p) => p.id === id);
  return BAND_COLORS[(i < 0 ? 0 : i) % BAND_COLORS.length];
}

/** A member's wristband: their colour, their first name. */
export function MemberBand({ name, color, you, className }: { name: string; color: string; you?: boolean; className?: string }) {
  return (
    <span
      className={cx("band inline-flex h-[22px] items-center rounded-l-[5px] pl-2 text-[11px] font-semibold tracking-[0.05em] whitespace-nowrap text-[#10140a] uppercase", className)}
      style={{ background: color }}
      title={name}
    >
      {you ? "You" : name.split(" ")[0]}
    </span>
  );
}
