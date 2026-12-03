import { useId } from "react";
import { cx } from "@/components/ui";

export const RING = "CREATE, CELEBRATE AND CATALYSE  |  CHRIST UNIVERSITY YESHWANTHPUR CAMPUS  |  ";

/** The logo's ring of words, set on a circle. `spin` turns it once every 90 seconds. */
export function RingText({ size, spin, write, className }: { size: number; spin?: boolean; write?: boolean; className?: string }) {
  const id = useId().replace(/:/g, "");
  const r = 44;
  const circumference = 2 * Math.PI * r;
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className={cx("pointer-events-none", className)} aria-hidden focusable="false">
      <defs>
        <path id={`r${id}`} d={`M50 ${50 - r} a${r} ${r} 0 1 1 -0.01 0`} />
      </defs>
      <g className={cx(spin && "ring-spin", write && "ring-write")}>
        <text fill="currentColor" style={{ fontFamily: "var(--font-display)", fontWeight: 600, fontSize: 4.6 }}>
          <textPath href={`#r${id}`} textLength={circumference * 0.985} lengthAdjust="spacing">
            {RING}
          </textPath>
        </text>
      </g>
    </svg>
  );
}
