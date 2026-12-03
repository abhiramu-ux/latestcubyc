"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Building2, CalendarCheck, ClipboardList, Gauge, LogOut, Lightbulb, Mail, Phone, Settings2, Sun, type LucideIcon } from "lucide-react";
import type { Role } from "@/lib/types";
import { cx } from "@/components/ui";
import { ThemeButton, ThemeSwitch } from "@/components/ThemeToggle";
import { signOut } from "../login/actions";
import { SearchBox } from "./SearchBox";

type Item = { href: string; label: string; short?: string; icon: LucideIcon };

function itemsFor(role: Role): Item[] {
  if (role === "faculty")
    return [
      { href: "/dashboard", label: "Dashboard", icon: Gauge },
      { href: "/companies", label: "Companies", icon: Building2 },
      { href: "/attendance", label: "Attendance", icon: CalendarCheck },
      { href: "/suggest", label: "Suggest a lead", icon: Lightbulb },
    ];
  const base: Item[] = [
    { href: "/", label: "Today", icon: Sun },
    { href: "/companies", label: "Companies", icon: Building2 },
    { href: "/report", label: "Daily report", short: "Report", icon: ClipboardList },
    { href: "/templates", label: "Templates", icon: Mail },
    { href: "/dashboard", label: "Dashboard", icon: Gauge },
    { href: "/attendance", label: "Attendance", icon: CalendarCheck },
  ];
  if (role === "admin") base.push({ href: "/admin", label: "Admin", icon: Settings2 });
  return base;
}

function active(path: string, href: string) {
  return href === "/" ? path === "/" : path === href || path.startsWith(href + "/");
}

const ROLE_LABEL: Record<Role, string> = { admin: "Admin", member: "Team", faculty: "Faculty" };

/** The CUBYC roundel: a station ring on a short line. */
export function Roundel({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <rect x="0" y="13" width="32" height="6" rx="3" fill="var(--signal)" />
      <circle cx="16" cy="16" r="10.5" fill="var(--rail)" stroke="currentColor" strokeWidth="5" />
    </svg>
  );
}

export function Nav({ role, name, daysToFest }: { role: Role; name: string; daysToFest: number }) {
  const path = usePathname();
  const items = itemsFor(role);
  const staff = role !== "faculty";
  const home = role === "faculty" ? "/dashboard" : "/";

  return (
    <>
      {/* desktop rail: midnight enamel, the menu drawn as one line of stations */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[244px] flex-col bg-rail text-rail-ink lg:flex">
        <div className="flex h-16 items-center gap-2.5 px-5">
          <Link href={home} className="flex items-center gap-2.5 rounded-md">
            <Roundel className="size-7 text-rail-ink" />
            <span className="leading-none">
              <span className="display block text-[20px] font-extrabold tracking-[0.06em]">CUBYC</span>
              <span className="mt-0.5 block text-[11.5px] font-medium text-rail-ink-2">Sponsorship desk</span>
            </span>
          </Link>
        </div>
        <div className="px-4">
          <SearchBox tone="rail" />
        </div>
        {staff ? (
          <div className="px-4 pt-3">
            <Link href="/log" className="press sign flex h-10 items-center justify-center gap-2 rounded-lg bg-signal text-[14px] text-signal-ink shadow-1 hover:brightness-[1.06]">
              <Phone className="size-4" aria-hidden />
              Log a call
            </Link>
          </div>
        ) : null}

        <nav className="relative mt-6 px-4" aria-label="Main">
          <span aria-hidden className="absolute top-3 bottom-3 left-[27px] w-[3px] rounded-full bg-rail-line" />
          <ul className="flex flex-col">
            {items.map((i) => {
              const on = active(path, i.href);
              return (
                <li key={i.href}>
                  <Link
                    href={i.href}
                    aria-current={on ? "page" : undefined}
                    className={cx(
                      "group relative flex h-10 items-center gap-3 rounded-lg pr-2.5 pl-[30px] text-[14px] font-medium transition-colors duration-150",
                      on ? "bg-rail-2 text-rail-ink" : "text-rail-ink-2 hover:bg-rail-2/60 hover:text-rail-ink",
                    )}
                  >
                    <span
                      aria-hidden
                      className={cx(
                        "absolute left-[6px] top-1/2 -translate-y-1/2 rounded-full border-[3px] bg-rail transition-[width,height,border-color] duration-200",
                        on ? "size-[15px] border-rail-ink" : "size-[11px] border-rail-ink-2/70 group-hover:border-rail-ink",
                      )}
                      style={on ? { left: 4 } : undefined}
                    />
                    <i.icon className={cx("size-4", on ? "text-rail-ink" : "text-rail-ink-2")} aria-hidden />
                    {i.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="mt-auto flex flex-col gap-3 p-4">
          <NextStop days={daysToFest} />
          <ThemeSwitch tone="rail" />
          <div className="flex items-center justify-between gap-2 border-t border-rail-line pt-3">
            <div className="min-w-0">
              <p className="truncate text-[13.5px] font-semibold">{name}</p>
              <p className="text-[12px] text-rail-ink-2">{ROLE_LABEL[role]}</p>
            </div>
            <form action={signOut}>
              <button className="press grid size-9 place-items-center rounded-lg text-rail-ink-2 hover:bg-rail-2 hover:text-rail-ink" aria-label="Sign out" title="Sign out">
                <LogOut className="size-4" aria-hidden />
              </button>
            </form>
          </div>
        </div>
      </aside>

      {/* phone and tablet top bar */}
      <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-line bg-paper px-3 lg:hidden">
        <Link href={home} className="flex shrink-0 items-center gap-1.5 rounded-md pr-1" aria-label="CUBYC home">
          <Roundel className="size-7 text-ink [--rail:var(--paper)]" />
        </Link>
        <div className="min-w-0 flex-1">
          <SearchBox />
        </div>
        <span className="sign hidden h-8 shrink-0 items-center gap-1.5 rounded-md bg-rail px-2.5 text-[11.5px] text-rail-ink sm:inline-flex">
          <span className="num">{daysToFest}</span> days
        </span>
        <ThemeButton className="shrink-0" />
      </header>

      {/* phone and tablet tab bar */}
      <nav className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface lg:hidden" aria-label="Main">
        <div className="flex h-16 items-stretch">
          {items.slice(0, 2).map((i) => <TabLink key={i.href} item={i} on={active(path, i.href)} />)}
          {staff ? (
            <Link href="/log" className="flex flex-1 items-center justify-center" aria-label="Log a call">
              <span className="press sign flex h-11 items-center gap-1.5 rounded-full bg-signal px-4 text-[13px] text-signal-ink shadow-1">
                <Phone className="size-4" aria-hidden />
                Log
              </span>
            </Link>
          ) : null}
          {staff ? items.slice(2, 3).map((i) => <TabLink key={i.href} item={i} on={active(path, i.href)} />) : null}
          <Link
            href="/me"
            aria-current={active(path, "/me") ? "page" : undefined}
            className={cx("relative flex flex-1 flex-col items-center justify-center gap-1 text-[11.5px] font-medium", active(path, "/me") ? "text-ink" : "text-ink-3")}
          >
            {active(path, "/me") ? <TabMark /> : null}
            <Settings2 className="size-5" aria-hidden />
            More
          </Link>
        </div>
      </nav>
    </>
  );
}

function TabMark() {
  return <span aria-hidden className="absolute top-0 left-1/2 h-[3px] w-8 -translate-x-1/2 rounded-b-full bg-signal" />;
}

function TabLink({ item, on }: { item: Item; on: boolean }) {
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      aria-current={on ? "page" : undefined}
      className={cx("relative flex flex-1 flex-col items-center justify-center gap-1 text-[11.5px] font-medium", on ? "text-ink" : "text-ink-3")}
    >
      {on ? <TabMark /> : null}
      <Icon className="size-5" aria-hidden />
      {item.short ?? item.label}
    </Link>
  );
}

/** The fest countdown as a station sign: next stop, CUBYC Fest. */
function NextStop({ days }: { days: number }) {
  return (
    <div className="rounded-lg border-2 border-amber px-3 py-2.5">
      <p className="sign text-[10.5px] tracking-[0.14em] text-amber">Next stop · Fest 4–5 Feb</p>
      <p className="display mt-0.5 text-[26px] leading-none font-extrabold">
        <span className="num">{days}</span> <span className="text-[16px] font-bold text-rail-ink-2">days</span>
      </p>
    </div>
  );
}
