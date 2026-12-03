import Link from "next/link";
import { CalendarCheck, ChevronRight, ClipboardList, Gauge, Lightbulb, LogOut, Mail, Settings2, Building2, type LucideIcon } from "lucide-react";
import { requireProfile } from "@/lib/auth";
import { signOut } from "../../login/actions";

export const metadata = { title: "More" };

type Item = { href: string; label: string; sub: string; icon: LucideIcon };
/** pages that exist today; the rest show as "Being built" instead of a dead link */
const BUILT = new Set(["/dashboard", "/report", "/companies", "/admin", "/attendance", "/templates", "/suggest"]);
const ROLE: Record<string, string> = { admin: "Admin", member: "Team", faculty: "Faculty" };

export default async function MePage() {
  const me = await requireProfile();
  const items: Item[] =
    me.role === "faculty"
      ? [
          { href: "/dashboard", label: "Dashboard", sub: "Money raised, calls and deals", icon: Gauge },
          { href: "/companies", label: "Companies", sub: "Every company and where it stands", icon: Building2 },
          { href: "/attendance", label: "Attendance", sub: "Who started work and when", icon: CalendarCheck },
          { href: "/suggest", label: "Suggest a lead", sub: "Send the team a company to call", icon: Lightbulb },
        ]
      : [
          { href: "/dashboard", label: "Dashboard", sub: "Money raised, calls and deals", icon: Gauge },
          { href: "/report", label: "Daily report", sub: "Emails, replies and meetings for today", icon: ClipboardList },
          { href: "/attendance", label: "Attendance", sub: "Your days and start times", icon: CalendarCheck },
          { href: "/templates", label: "Templates", sub: "Emails and call scripts to copy", icon: Mail },
          { href: "/suggest", label: "Suggest a lead", sub: "Send a company for someone to call", icon: Lightbulb },
        ];
  if (me.role === "admin") items.push({ href: "/admin", label: "Admin", sub: "Team, lists, targets and uploads", icon: Settings2 });

  return (
    <div className="mx-auto flex w-full max-w-[640px] flex-col gap-4 lg:mx-0">
      <section className="flex items-center gap-3 panel px-4 py-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-md bg-signal text-[15px] font-bold text-signal-ink" aria-hidden>
          {me.full_name.slice(0, 1).toUpperCase()}
        </span>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-[16px] leading-tight font-bold">{me.full_name}</h1>
          <p className="truncate text-[12.5px] text-ink-3">{me.email} · {ROLE[me.role] ?? me.role}</p>
        </div>
      </section>

      <ul className="divide-y divide-line overflow-hidden panel">
        {items.map((i) =>
          BUILT.has(i.href) ? (
            <li key={i.href}>
              <Link href={i.href} className="hoverable group flex items-center gap-3 px-4 py-3">
                <i.icon className="size-4 shrink-0 text-ink-2" aria-hidden />
                <span className="min-w-0 flex-1">
                  <span className="block text-[14px] font-medium">{i.label}</span>
                  <span className="block truncate text-[12.5px] text-ink-3">{i.sub}</span>
                </span>
                <ChevronRight className="size-4 shrink-0 text-ink-3 transition-transform duration-150 group-hover:translate-x-0.5" aria-hidden />
              </Link>
            </li>
          ) : (
            <li key={i.href} className="flex items-center gap-3 px-4 py-3 opacity-60">
              <i.icon className="size-4 shrink-0 text-ink-3" aria-hidden />
              <span className="min-w-0 flex-1">
                <span className="block text-[14px] font-medium">{i.label}</span>
                <span className="block truncate text-[12.5px] text-ink-3">{i.sub}</span>
              </span>
              <span className="shrink-0 hud rounded-[3px] border border-dashed border-line-strong px-2 text-[9.5px] leading-5 text-ink-3">Being built</span>
            </li>
          ),
        )}
      </ul>

      <form action={signOut}>
        <button className="press flex h-11 w-full items-center justify-center gap-2 panel text-[13.5px] font-medium text-bad-text hover:bg-raised">
          <LogOut className="size-4" aria-hidden />
          Sign out
        </button>
      </form>
    </div>
  );
}
