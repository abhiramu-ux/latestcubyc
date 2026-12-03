import { mulberry32 } from "@/lib/space/galaxy";
import { cx } from "@/components/ui";

const rand = mulberry32(2027);
const STARS = Array.from({ length: 180 }, () => ({
  x: rand() * 100,
  y: rand() * 100,
  r: 0.04 + rand() * 0.11,
  o: 0.2 + rand() * 0.6,
}));

/** The still sky: the galaxy's stand-in when WebGL is off, slow, or unwanted. */
export function Starfield({ className, core = true }: { className?: string; core?: boolean }) {
  return (
    <svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" className={cx("pointer-events-none absolute inset-0 size-full", className)} aria-hidden>
      <defs>
        <radialGradient id="sf-core">
          <stop offset="0" stopColor="#f3d9a4" stopOpacity="0.38" />
          <stop offset="0.35" stopColor="#e9c27a" stopOpacity="0.12" />
          <stop offset="1" stopColor="#7fa8ff" stopOpacity="0" />
        </radialGradient>
      </defs>
      {core ? <ellipse cx="50" cy="50" rx="34" ry="16" fill="url(#sf-core)" transform="rotate(28 50 50)" /> : null}
      {STARS.map((s, i) => (
        <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#f4f1ea" opacity={s.o} />
      ))}
    </svg>
  );
}
