import { redirect } from "next/navigation";
import { getSessionProfile } from "@/lib/auth";
import { daysBetween, todayIST } from "@/lib/domain/ist";
import { LoginForm } from "./LoginForm";

export const metadata = { title: "Sign in" };

const BANDS = [
  { bg: "#c6ff3d", label: "SPONSORSHIP · ALL ACCESS", rot: -7, top: "7%" },
  { bg: "#ff5fae", label: "CREW · CUBYC 2027", rot: 5, top: "24%" },
  { bg: "#9d8cff", label: "4–5 FEB · YESHWANTHPUR", rot: -3, top: "41%" },
  { bg: "#45e3ff", label: "FACULTY · VIEW", rot: 6, top: "57%" },
];

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const sp = await searchParams;
  const profile = await getSessionProfile().catch(() => null);
  if (profile?.active) redirect("/");
  const removed = sp.removed === "1" || (profile && !profile.active);
  const days = Math.max(0, daysBetween(todayIST(), "2027-02-04"));

  return (
    <main className="grid min-h-dvh lg:grid-cols-[1.1fr_1fr]">
      {/* the wristbands: decorative, hidden from assistive tech */}
      <div aria-hidden className="relative hidden overflow-hidden border-r border-line lg:block">
        {BANDS.map((b) => (
          <div
            key={b.label}
            className="band absolute -left-10 flex h-14 w-[125%] items-center pl-16 shadow-[0_18px_40px_-18px_rgba(0,0,0,0.8)]"
            style={{ background: b.bg, top: b.top, transform: `rotate(${b.rot}deg)` }}
          >
            <span className="num text-[15px] font-semibold tracking-[0.22em] whitespace-nowrap text-[#10140a]">
              {(b.label + "   ·   ").repeat(5)}
            </span>
          </div>
        ))}
        <div className="absolute right-10 bottom-10 text-right">
          <p className="display num text-[88px] leading-none font-extrabold text-ink">{days}</p>
          <p className="mt-1 text-sm text-ink-2">days to CUBYC Fest 2027</p>
        </div>
      </div>

      <div className="flex items-center justify-center px-5 py-12">
        <div className="w-full max-w-[380px]">
          <div className="mb-8">
            <h1 className="text-[40px] leading-[0.95] font-extrabold">
              CUBYC<br />sponsorship desk
            </h1>
            <p className="mt-3 text-sm text-ink-2">
              One place for every call, claim and deal. CHRIST (Deemed to be University), Yeshwanthpur Campus.
            </p>
          </div>
          <LoginForm removed={!!removed} />
          <p className="mt-6 text-[13px] text-ink-3">Forgot your password? Ask your team lead to reset it.</p>
          <div className="mt-10 lg:hidden">
            <span className="band num inline-flex h-7 items-center rounded-l-md bg-navy pl-3 text-[11px] font-semibold tracking-[0.14em] text-navy-ink">
              {days} DAYS TO GO · 4–5 FEB
            </span>
          </div>
        </div>
      </div>
    </main>
  );
}
