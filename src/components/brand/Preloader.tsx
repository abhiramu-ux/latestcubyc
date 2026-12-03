"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { BOOT_KEY } from "@/lib/space/boot";
import { GalaxyLazy } from "@/components/space/GalaxyLazy";
import { Cube3D } from "./Cube3D";
import { RingText } from "./RingText";

type Phase = "pre" | "run" | "leave" | "done";

const TOTAL = 2000; // ms, the whole sequence
const COLLAPSE_AT = 300;
const COLLAPSE_FOR = 800;
const RING_AT = 900;
const LEAVE_AT = 1700;

/**
 * The boot sequence, once per browser session (and again after signing in): the fest galaxy collapses,
 * the cube assembles from its five letters, the ring writes itself around it, a mission readout counts
 * down, then the cube flies to its place in the menu and the overlay irises open.
 * The page renders underneath the whole time; any tap or key skips it.
 */
export function Preloader({ days }: { days: number }) {
  const [phase, setPhase] = useState<Phase>("pre");
  const [ring, setRing] = useState(false);
  const [cube, setCube] = useState(false);
  const collapse = useRef(0);
  const root = useRef<HTMLDivElement>(null);
  const cubeBox = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLSpanElement>(null);
  const count = useRef<HTMLSpanElement>(null);
  const timers = useRef<number[]>([]);
  const [reduced, setReduced] = useState(false);

  const finish = useCallback((fast: boolean) => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    try {
      sessionStorage.setItem(BOOT_KEY, "1");
    } catch {
      /* storage blocked: it simply plays again next load */
    }
    setPhase("leave");
    const t = window.setTimeout(() => {
      document.documentElement.removeAttribute("data-boot");
      setPhase("done");
    }, fast ? 200 : 360);
    timers.current.push(t);
  }, []);

  useEffect(() => {
    if (!document.documentElement.hasAttribute("data-boot")) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- the boot flag lives on <html>, set before paint
      setPhase("done");
      return;
    }
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    setReduced(still);
    setPhase("run");
    if (still) {
      setCube(true);
      setRing(true);
      timers.current.push(window.setTimeout(() => finish(true), 400));
      return;
    }
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const t = now - start;
      const c = Math.min(1, Math.max(0, (t - COLLAPSE_AT) / COLLAPSE_FOR));
      collapse.current = c < 0.5 ? 2 * c * c : 1 - Math.pow(-2 * c + 2, 2) / 2;
      const j = Math.min(1, t / LEAVE_AT);
      if (bar.current) bar.current.style.transform = `scaleX(${j})`;
      if (count.current) count.current.textContent = String(Math.round(days * Math.min(1, t / 1200)));
      if (t < TOTAL) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    timers.current.push(
      window.setTimeout(() => setCube(true), COLLAPSE_AT),
      window.setTimeout(() => setRing(true), RING_AT),
      window.setTimeout(() => {
        flyToMark(cubeBox.current);
        finish(false);
      }, LEAVE_AT),
    );
    const skip = () => finish(true);
    addEventListener("pointerdown", skip, { once: true });
    addEventListener("keydown", skip, { once: true });
    const pending = timers.current;
    return () => {
      cancelAnimationFrame(frame);
      pending.forEach(clearTimeout);
      removeEventListener("pointerdown", skip);
      removeEventListener("keydown", skip);
    };
  }, [days, finish]);

  if (phase === "done") return null;

  return (
    <div ref={root} className="preloader" data-phase={phase} aria-hidden={phase !== "run"}>
      <span role="status" className="sr-only">Loading CUBYC</span>
      {phase !== "pre" && !reduced ? <GalaxyLazy speed={14} collapseRef={collapse} /> : null}

      {/* the reticle the cube lands in */}
      <svg viewBox="0 0 200 200" className="preloader-reticle" aria-hidden>
        <circle cx="100" cy="100" r="92" />
        <path d="M100 2v14M100 184v14M2 100h14M184 100h14" />
      </svg>

      <div className="preloader-stage">
        <div className="preloader-ring">{ring ? <RingText size={340} write spin className="text-[#f4f1ea]" /> : null}</div>
        <div ref={cubeBox} className="preloader-cube">
          {cube ? <Cube3D size={190} assemble={!reduced} /> : null}
        </div>
      </div>

      <div className="preloader-readout chamfer ticks">
        <p className="hud text-[10px] text-[#aaa492]">Mission · CUBYC Fest 2027</p>
        <p className="display mt-1 flex items-baseline gap-1.5 leading-none text-[#f4f1ea]">
          <span className="text-[15px] font-semibold text-[#e9c27a]">T−</span>
          <span ref={count} className="num text-[34px] font-bold">{reduced ? days : 0}</span>
          <span className="hud text-[10px] text-[#aaa492]">days</span>
        </p>
        <div className="mt-2.5 flex items-center gap-2">
          <span className="hud text-[9px] text-[#aaa492]">Journey</span>
          <span className="relative h-[3px] flex-1 overflow-hidden bg-[rgba(233,194,122,0.16)]">
            <span ref={bar} className="absolute inset-0 origin-left bg-[#e9c27a]" style={{ transform: "scaleX(0)" }} />
          </span>
        </div>
      </div>

      <button type="button" className="preloader-skip hud" onClick={() => finish(true)} tabIndex={phase === "run" ? 0 : -1}>
        Skip
      </button>
    </div>
  );
}

/** Sends the assembled cube to the menu's mark (desktop), so the brand lands where it lives. */
function flyToMark(box: HTMLElement | null) {
  const mark = document.querySelector<HTMLElement>("[data-nav-mark]");
  if (!box || !mark || !mark.offsetParent || typeof box.animate !== "function") return;
  const a = box.getBoundingClientRect();
  const b = mark.getBoundingClientRect();
  const dx = b.left + b.width / 2 - (a.left + a.width / 2);
  const dy = b.top + b.height / 2 - (a.top + a.height / 2);
  const s = Math.max(0.1, (b.width * 1.4) / a.width);
  box.animate(
    [{ transform: "none", opacity: 1 }, { transform: `translate(${dx}px, ${dy}px) scale(${s})`, opacity: 0.2 }],
    { duration: 360, easing: "cubic-bezier(0.7, 0, 0.2, 1)", fill: "forwards" },
  );
}
