import { redirect } from "next/navigation";
import { getSessionProfile } from "@/lib/auth";
import { daysBetween, todayIST } from "@/lib/domain/ist";
import { ThemeButton } from "@/components/ThemeToggle";
import { CubeMark } from "@/components/brand/CubeMark";
import { Cube3D } from "@/components/brand/Cube3D";
import { RingText } from "@/components/brand/RingText";
import { GalaxyLazy } from "@/components/space/GalaxyLazy";
import { LoginForm } from "./LoginForm";

export const metadata = { title: "Sign in" };

/** Faint orbit paths behind the cube, the fest site's solar system reduced to lines. */
function Orbits() {
  return (
    <svg viewBox="0 0 800 800" className="pointer-events-none absolute top-1/2 left-1/2 size-[150%] -translate-x-1/2 -translate-y-1/2" aria-hidden>
      <g fill="none" stroke="rgba(233,194,122,0.09)" strokeWidth="1" transform="rotate(-18 400 400)">
        <ellipse cx="400" cy="400" rx="250" ry="92" />
        <ellipse cx="400" cy="400" rx="330" ry="122" strokeDasharray="2 6" />
        <ellipse cx="400" cy="400" rx="395" ry="150" />
      </g>
      <circle cx="636" cy="318" r="3.5" fill="#7fa8ff" opacity="0.75" />
      <circle cx="148" cy="489" r="2.5" fill="#e9c27a" opacity="0.8" />
    </svg>
  );
}

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const sp = await searchParams;
  const profile = await getSessionProfile().catch(() => null);
  if (profile?.active) redirect("/");
  const removed = sp.removed === "1" || (profile && !profile.active);
  const days = Math.max(0, daysBetween(todayIST(), "2027-02-04"));

  return (
    <main className="grid min-h-dvh lg:grid-cols-[1.15fr_1fr]">
      {/* ground control: the galaxy, the cube in its ring, the countdown */}
      <section className="relative hidden overflow-hidden border-r border-rail-line bg-rail text-rail-ink lg:flex lg:flex-col">
        <GalaxyLazy speed={240} dim={0.75} />
        <Orbits />
        <div className="relative flex items-center gap-3 px-10 pt-9">
          <CubeMark size={30} />
          <span className="leading-none">
            <span className="display block text-[19px] font-bold tracking-[0.2em]">CUBYC</span>
            <span className="sign mt-1 block text-[9.5px] tracking-[0.24em] text-rail-ink-2">Fest 2027</span>
          </span>
        </div>
        <div className="relative grid min-h-0 flex-1 place-items-center">
          <div className="grid place-items-center [&>*]:[grid-area:1/1]">
            <RingText size={420} spin className="text-rail-ink/85" />
            <Cube3D size={210} tilt />
          </div>
        </div>
        <div className="relative flex items-end justify-between gap-6 px-10 pb-9">
          <p className="max-w-[34ch] text-[14px] text-rail-ink-2">
            CHRIST (Deemed to be University), Yeshwanthpur Campus. Fest on 4–5 February 2027.
          </p>
          <div className="rise chamfer ticks px-5 py-4 [--edge:var(--rail-line)] [--fill:rgba(7,9,20,0.72)]" style={{ ["--i" as string]: 4 }}>
            <p className="hud text-[10px] text-rail-ink-2">Mission · CUBYC Fest</p>
            <p className="display mt-1.5 flex items-baseline gap-2 leading-none">
              <span className="text-[22px] font-semibold text-signal">T−</span>
              <span className="num text-[60px] font-bold">{days}</span>
              <span className="hud text-[11px] text-rail-ink-2">days</span>
            </p>
            <p className="hud mt-2 text-[10.5px] text-champagne">04–05 February 2027</p>
          </div>
        </div>
      </section>

      <section className="relative flex flex-col">
        <div className="flex items-center justify-between px-5 pt-5 lg:justify-end lg:px-8">
          <span className="flex items-center gap-2.5 lg:hidden">
            <CubeMark size={30} className="text-ink" />
            <span className="display text-[17px] font-bold tracking-[0.2em]">CUBYC</span>
          </span>
          <ThemeButton />
        </div>
        <div className="flex flex-1 items-center justify-center px-5 pt-6 pb-14">
          <div className="w-full max-w-[380px]">
            <div className="mb-8">
              <h1 className="rise text-[44px] leading-[0.92] font-bold tracking-[0.02em] uppercase md:text-[54px]">
                Sponsorship<br />desk
              </h1>
              <p className="rise mt-4 text-[15px] text-ink-2" style={{ ["--i" as string]: 1 }}>
                One place for every call, claim and deal for CUBYC Fest 2027.
              </p>
            </div>
            <div className="rise" style={{ ["--i" as string]: 2 }}>
              <LoginForm removed={!!removed} />
            </div>
            <p className="rise mt-6 text-[13px] text-ink-3" style={{ ["--i" as string]: 3 }}>Forgot your password? Ask your team lead to reset it.</p>
            <div className="rise chamfer mt-10 flex items-center justify-between px-4 py-3 lg:hidden" style={{ ["--i" as string]: 4 }}>
              <p className="hud text-[10px] text-ink-2">Fest · 04–05 Feb</p>
              <p className="display flex items-baseline gap-1.5 leading-none">
                <span className="text-[14px] font-semibold text-signal-text">T−</span>
                <span className="num text-[28px] font-bold">{days}</span>
                <span className="hud text-[10px] text-ink-3">days</span>
              </p>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
