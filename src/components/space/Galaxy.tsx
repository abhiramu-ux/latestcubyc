"use client";
import { useEffect, useRef, useState, type RefObject } from "react";
import { cx } from "@/components/ui";
import { PARTICLES, pickTier, type Tier } from "@/lib/space/tier";
import { startGalaxy } from "./galaxy-gl";
import { Starfield } from "./Starfield";

/**
 * The fest's galaxy, spinning. Load it with next/dynamic (ssr: false) so work screens never ship it.
 * speed: seconds per turn. dim: 0..1 brightness. collapseRef: 0..1, pulls the stars into the core.
 * Falls back to the still Starfield without WebGL, with reduced motion, or with data saver on.
 */
export function Galaxy({
  speed = 120,
  dim = 1,
  collapseRef,
  className,
}: {
  speed?: number;
  dim?: number;
  collapseRef?: RefObject<number>;
  className?: string;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [tier, setTier] = useState<Tier | null>(null);

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    const env = {
      webgl: true,
      reducedMotion: matchMedia("(prefers-reduced-motion: reduce)").matches,
      saveData: !!conn?.saveData,
      width: innerWidth,
      cores: navigator.hardwareConcurrency,
    };
    let t = pickTier(env);
    const handle =
      t === "static"
        ? null
        : startGalaxy(el, {
            count: PARTICLES[t],
            speed,
            dim,
            collapse: collapseRef ? () => collapseRef.current ?? 0 : undefined,
            onFail: () => setTier("static"),
          });
    if (!handle) t = "static";
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the device check can only run in the browser
    setTier(t);
    if (!handle) return;

    let visible = !document.hidden;
    let onScreen = true;
    const sync = () => handle.pause(!(visible && onScreen));
    const onVis = () => { visible = !document.hidden; sync(); };
    document.addEventListener("visibilitychange", onVis);
    const io = new IntersectionObserver(([e]) => { onScreen = e.intersectionRatio > 0.01; sync(); }, { threshold: [0, 0.01, 0.1] });
    io.observe(el);
    const ro = new ResizeObserver(() => handle.resize());
    ro.observe(el);
    return () => {
      document.removeEventListener("visibilitychange", onVis);
      io.disconnect();
      ro.disconnect();
      handle.stop();
    };
  }, [speed, dim, collapseRef]);

  return (
    <div data-tier={tier ?? "pending"} className={cx("pointer-events-none absolute inset-0 overflow-hidden", className)} aria-hidden>
      {tier === "static" ? <Starfield /> : null}
      {/* a soft haze behind the core: one gradient, no per-frame cost */}
      {tier && tier !== "static" ? (
        <div
          className="absolute inset-0"
          style={{ opacity: dim, background: "radial-gradient(ellipse 34% 16% at 50% 50%, rgba(243,217,164,0.16), rgba(180,140,255,0.06) 55%, transparent 75%)", transform: "rotate(28deg) scale(1.2)" }}
        />
      ) : null}
      <canvas
        ref={canvas}
        className={cx("absolute inset-0 size-full transition-opacity duration-700", tier && tier !== "static" ? "opacity-100" : "opacity-0")}
      />
    </div>
  );
}
