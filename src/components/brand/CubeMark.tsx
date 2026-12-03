import { useId } from "react";
import { COUNTER, FACE_MATRIX, LETTER, LETTER_TURN, SEAM, TILE, TILE_SIZE } from "./glyphs";

/**
 * The CUBYC cube mark. One colour (currentColor) with faces cut through to whatever is behind,
 * so it sits on void, paper or gold alike.
 * full:  C on the left face, U on the right, B · Y tiles on the lid and the C tile lifted off it.
 * small: the cube with its C, for nav, tab bar and favicon sizes.
 */
export function CubeMark({ size = 28, detail, className }: { size?: number; detail?: "full" | "small"; className?: string }) {
  const id = useId().replace(/:/g, "");
  const full = (detail ?? (size >= 48 ? "full" : "small")) === "full";
  const s0 = SEAM;
  const s1 = 1 - 2 * SEAM;
  return (
    <svg viewBox="-1.08 -1.22 2.16 2.3" width={size} height={size} className={className} aria-hidden focusable="false">
      <defs>
        <mask id={`m${id}`} maskUnits="userSpaceOnUse" x="-1.1" y="-1.3" width="2.2" height="2.4">
          <g transform={FACE_MATRIX.left}>
            <rect x={s0} y={s0} width={s1} height={s1} fill="#fff" />
            <path d={COUNTER.C} fill="#000" />
          </g>
          <g transform={FACE_MATRIX.right}>
            <rect x={s0} y={s0} width={s1} height={s1} fill="#d6d6d6" />
            {full ? <path d={COUNTER.U} fill="#000" /> : null}
          </g>
          {full ? (
            (["B", "Y", "C2"] as const).map((k) => {
              const t = TILE[k];
              const letter = k === "C2" ? LETTER.C : LETTER[k];
              return (
                <g key={k} transform={`translate(0 ${-t.lift})`}>
                  <g transform={FACE_MATRIX.top}>
                    <g transform={`translate(${t.x} ${t.y}) scale(${TILE_SIZE})`}>
                      <rect x="0.03" y="0.03" width="0.94" height="0.94" fill="#fff" />
                      <path d={letter} transform={LETTER_TURN} fill="#000" fillRule="evenodd" />
                    </g>
                  </g>
                </g>
              );
            })
          ) : (
            <g transform={FACE_MATRIX.top}>
              <rect x={s0} y={s0} width={s1} height={s1} fill="#8c8c8c" />
            </g>
          )}
        </mask>
      </defs>
      <rect x="-1.1" y="-1.3" width="2.2" height="2.4" fill="currentColor" mask={`url(#m${id})`} />
    </svg>
  );
}
