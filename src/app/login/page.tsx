import { redirect } from "next/navigation";
import { getSessionProfile } from "@/lib/auth";
import { daysBetween, todayIST } from "@/lib/domain/ist";
import { ThemeButton } from "@/components/ThemeToggle";
import { CubeMark } from "@/components/brand/CubeMark";
import { LoginForm } from "./LoginForm";
import { LineDiagram } from "./LineDiagram";

export const metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const sp = await searchParams;
  const profile = await getSessionProfile().catch(() => null);
  if (profile?.active) redirect("/");
  const removed = sp.removed === "1" || (profile && !profile.active);
  const days = Math.max(0, daysBetween(todayIST(), "2027-02-04"));

  return (
    <main className="grid min-h-dvh lg:grid-cols-[1.15fr_1fr]">
      {/* the network: every deal rides one line to the fest */}
      <section
        className="relative hidden overflow-hidden border-r border-rail-line bg-rail text-rail-ink lg:flex lg:flex-col"
        style={{ backgroundImage: "linear-gradient(var(--rail-line) 1px, transparent 1px), linear-gradient(90deg, var(--rail-line) 1px, transparent 1px)", backgroundSize: "64px 64px", backgroundPosition: "-1px -1px" }}
      >
        <div className="flex items-center gap-2.5 px-10 pt-9">
          <CubeMark size={32} className="text-rail-ink" />
          <span className="display text-[22px] font-extrabold tracking-[0.06em]">CUBYC</span>
        </div>
        <div className="relative min-h-0 flex-1">
          <LineDiagram />
        </div>
        <div className="flex items-end justify-between gap-6 px-10 pb-9">
          <p className="max-w-[34ch] text-[14px] text-rail-ink-2">
            CHRIST (Deemed to be University), Yeshwanthpur Campus. Fest on 4–5 February 2027.
          </p>
          <div className="rise rounded-xl border-2 border-amber px-4 py-3 text-right" style={{ ["--i" as string]: 6 }}>
            <p className="sign text-[11px] tracking-[0.16em] text-amber">Next stop · CUBYC Fest</p>
            <p className="display mt-0.5 text-[56px] leading-none font-extrabold">
              <span className="num">{days}</span> <span className="text-[22px] font-bold text-rail-ink-2">days</span>
            </p>
          </div>
        </div>
      </section>

      <section className="relative flex flex-col bg-paper">
        <div className="flex items-center justify-between px-5 pt-5 lg:justify-end lg:px-8">
          <span className="flex items-center gap-2 lg:hidden">
            <CubeMark size={28} className="text-ink" />
            <span className="display text-[18px] font-extrabold tracking-[0.06em]">CUBYC</span>
          </span>
          <ThemeButton />
        </div>
        <div className="flex flex-1 items-center justify-center px-5 pt-6 pb-14">
          <div className="w-full max-w-[380px]">
            <div className="mb-8">
              <h1 className="rise text-[44px] leading-[0.95] font-extrabold md:text-[52px]">
                Sponsorship<br />desk
              </h1>
              <p className="rise mt-3 text-[15px] text-ink-2" style={{ ["--i" as string]: 1 }}>
                One place for every call, claim and deal for CUBYC Fest 2027.
              </p>
            </div>
            <div className="rise" style={{ ["--i" as string]: 2 }}>
              <LoginForm removed={!!removed} />
            </div>
            <p className="rise mt-6 text-[13px] text-ink-3" style={{ ["--i" as string]: 3 }}>Forgot your password? Ask your team lead to reset it.</p>
            <div className="rise mt-10 flex items-center gap-3 lg:hidden" style={{ ["--i" as string]: 4 }}>
              <span aria-hidden className="flex items-center">
                <span className="station" style={{ ["--st" as string]: "var(--signal)" }} />
                <span className="h-[4px] w-10 bg-signal" />
                <span className="station" data-fill="" style={{ ["--st" as string]: "var(--amber)" }} />
              </span>
              <p className="sign text-[12px] text-ink-2">
                Next stop · Fest in <span className="num text-ink">{days}</span> days
              </p>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
