"use client";
import { useEffect, useRef, type CSSProperties } from "react";
import { cx } from "@/components/ui";
import { COUNTER, LETTER, SEAM, TILE, TILE_SIZE } from "./glyphs";

const FACE_D = "M0 0H1V1H0Z";
// counters clipped to the face so the even-odd cut never paints outside it
const CUT = { C: "M0.34 0.33 H1 V0.74 H0.34 Z", U: "M0.36 0 H0.68 V0.7 H0.36 Z" } satisfies Record<keyof typeof COUNTER, string>;

type Piece = { key: string; delay: number; from: string };
// each piece flies in along its own face normal (translateZ) from a different side
const PIECES: Record<string, Piece> = {
  C: { key: "C", delay: 0, from: "translate3d(-40%, 10%, 320px) rotateZ(-14deg)" },
  U: { key: "U", delay: 120, from: "translate3d(40%, 10%, 320px) rotateZ(12deg)" },
  B: { key: "B", delay: 220, from: "translate3d(-30%, -20%, 260px) rotateZ(-30deg)" },
  Y: { key: "Y", delay: 320, from: "translate3d(20%, 30%, 260px) rotateZ(24deg)" },
  C2: { key: "C2", delay: 420, from: "translate3d(10%, -40%, 300px) rotateZ(40deg)" },
};

function Face({ cut, shade }: { cut: string; shade: number }) {
  return (
    <svg viewBox="0 0 1 1" className="block size-full" aria-hidden>
      <path d={`${FACE_D} ${cut}`} fill="currentColor" fillOpacity={shade} fillRule="evenodd" />
    </svg>
  );
}

function Tile({ letter }: { letter: string }) {
  return (
    <svg viewBox="0 0 1 1" className="block size-full" aria-hidden>
      <path d={`M0.03 0.03H0.97V0.97H0.03Z ${letter}`} fill="currentColor" fillRule="evenodd" />
    </svg>
  );
}

/**
 * The cube in real 3D (CSS transforms), letters crisp at any size.
 * assemble: the five letter pieces fly in and lock on, each with a short gold flash.
 * tilt: on a fine pointer, the cube leans up to 8° toward the cursor.
 */
export function Cube3D({
  size,
  assemble,
  tilt,
  onAssembled,
  className,
}: {
  size: number;
  assemble?: boolean;
  tilt?: boolean;
  onAssembled?: () => void;
  className?: string;
}) {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el || !tilt || !matchMedia("(pointer: fine)").matches || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    let x = 0;
    let y = 0;
    const move = (e: PointerEvent) => {
      x = (e.clientX / innerWidth - 0.5) * 2;
      y = (e.clientY / innerHeight - 0.5) * 2;
      if (!frame)
        frame = requestAnimationFrame(() => {
          frame = 0;
          el.style.setProperty("--tilt-y", `${(x * 8).toFixed(2)}deg`);
          el.style.setProperty("--tilt-x", `${(-y * 8).toFixed(2)}deg`);
        });
    };
    addEventListener("pointermove", move, { passive: true });
    return () => {
      removeEventListener("pointermove", move);
      cancelAnimationFrame(frame);
    };
  }, [tilt]);

  useEffect(() => {
    const el = root.current;
    if (!el || !onAssembled) return;
    if (!assemble || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      onAssembled();
      return;
    }
    const last = el.querySelector<HTMLElement>('[data-piece="C2"]');
    const done = (e: AnimationEvent) => {
      if (e.animationName === "cube-in") onAssembled();
    };
    last?.addEventListener("animationend", done);
    return () => last?.removeEventListener("animationend", done);
  }, [assemble, onAssembled]);

  const piece = (k: keyof typeof PIECES, children: React.ReactNode) => (
    <div
      data-piece={k}
      className={cx("cube-piece", assemble && "cube-assemble")}
      style={{ "--from": PIECES[k].from, "--delay": `${PIECES[k].delay}ms` } as CSSProperties}
    >
      {children}
    </div>
  );

  const pad = `${SEAM * 100}%`;
  return (
    <div ref={root} className={cx("cube3d", className)} style={{ "--s": `${size}px` } as CSSProperties} aria-hidden>
      {/* the cube is solid: a void silhouette behind it so the sky never shows through the cut letters */}
      <span aria-hidden className="cube3d-core hex" />
      <div className="cube3d-body">
        <div className="cube3d-face cube3d-left" style={{ padding: pad }}>{piece("C", <Face cut={CUT.C} shade={1} />)}</div>
        <div className="cube3d-face cube3d-right" style={{ padding: pad }}>{piece("U", <Face cut={CUT.U} shade={0.84} />)}</div>
        <div className="cube3d-face cube3d-top">
          {(["B", "Y", "C2"] as const).map((k) => {
            const t = TILE[k];
            return (
              <div
                key={k}
                className="absolute"
                style={{
                  left: `${t.x * 100}%`,
                  top: `${t.y * 100}%`,
                  width: `${TILE_SIZE * 100}%`,
                  height: `${TILE_SIZE * 100}%`,
                  transform: t.lift ? `translateZ(calc(var(--s) * ${t.lift * 0.82}))` : undefined,
                }}
              >
                {piece(k, <Tile letter={k === "C2" ? LETTER.C : LETTER[k]} />)}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
