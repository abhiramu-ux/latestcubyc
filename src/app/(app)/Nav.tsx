"use client";
import Link from "next/link";
import { useId } from "react";
import { usePathname } from "next/navigation";
import { Building2, CalendarCheck, ClipboardList, Gauge, LogOut, Lightbulb, Mail, Phone, Settings2, Sun, type LucideIcon } from "lucide-react";
import type { Role } from "@/lib/types";
import { cx } from "@/components/ui";
import { ThemeButton, ThemeSwitch } from "@/components/ThemeToggle";
import { signOut } from "../login/actions";
import { CubeMark } from "@/components/brand/CubeMark";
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

export function Nav({ role, name, daysToFest }: { role: Role; name: string; daysToFest: number }) {
  const path = usePathname();
  const items = itemsFor(role);
  const staff = role !== "faculty";
  const home = role === "faculty" ? "/dashboard" : "/";

  return (
    <>
      {/* desktop console rail: void in both themes, a gold hairline at its edge */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[244px] flex-col border-r border-rail-line bg-rail text-rail-ink lg:flex">
        <div className="flex h-[68px] items-center px-5">
          <Link prefetch href={home} className="flex items-center gap-3 rounded-[3px]">
            <span data-nav-mark className="text-rail-ink">
              <CubeMark size={32} />
            </span>
            <span className="leading-none">
              <span className="display block text-[19px] font-bold tracking-[0.2em]">CUBYC</span>
              <span className="sign mt-1 block text-[9.5px] tracking-[0.24em] text-rail-ink-2">Sponsorship desk</span>
            </span>
          </Link>
        </div>
        <div className="px-4">
          <SearchBox tone="rail" />
        </div>
        {staff ? (
          <div className="px-4 pt-3">
            <Link prefetch
              href="/log"
              className="press chamfer-sm display flex h-10 items-center justify-center gap-2 text-[13px] font-bold tracking-[0.12em] text-signal-ink uppercase [--edge:var(--signal)] [--fill:var(--signal)] hover:[--edge:var(--champagne)] hover:[--fill:var(--champagne)]"
            >
              <Phone className="size-4" aria-hidden />
              Log a call
            </Link>
          </div>
        ) : null}

        <nav className="mt-6 px-3" aria-label="Main">
          <ul className="flex flex-col gap-0.5">
            {items.map((i) => {
              const on = active(path, i.href);
              return (
                <li key={i.href}>
                  <Link prefetch
                    href={i.href}
                    aria-current={on ? "page" : undefined}
                    className={cx(
                      "group relative flex h-10 items-center gap-3 rounded-[3px] pr-2.5 pl-7 text-[14px] font-medium transition-colors duration-150",
                      on ? "bg-rail-2 text-rail-ink" : "text-rail-ink-2 hover:bg-rail-2/60 hover:text-rail-ink",
                    )}
                  >
                    <span
                      aria-hidden
                      className={cx(
                        "hex absolute left-2.5 top-1/2 h-[9px] w-[8px] -translate-y-1/2 transition-[background-color,transform] duration-200",
                        on ? "scale-100 bg-signal" : "scale-75 bg-rail-line group-hover:bg-rail-ink-2",
                      )}
                    />
                    <i.icon className={cx("size-4", on ? "text-signal" : "text-rail-ink-2 group-hover:text-rail-ink")} aria-hidden />
                    {i.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="mt-auto flex flex-col gap-3 p-4">
          <Countdown days={daysToFest} />
          <ThemeSwitch tone="rail" />
          <div className="flex items-center justify-between gap-2 border-t border-rail-line pt-3">
            <div className="min-w-0">
              <p className="truncate text-[13.5px] font-semibold">{name}</p>
              <p className="sign text-[10px] tracking-[0.2em] text-rail-ink-2">{ROLE_LABEL[role]}</p>
            </div>
            <form action={signOut}>
              <button className="press grid size-9 place-items-center rounded-[3px] text-rail-ink-2 hover:bg-rail-2 hover:text-rail-ink" aria-label="Sign out" title="Sign out">
                <LogOut className="size-4" aria-hidden />
              </button>
            </form>
          </div>
        </div>
      </aside>

      {/* phone and tablet top bar */}
      <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-line bg-paper/95 px-3 lg:hidden">
        <Link prefetch href={home} className="flex shrink-0 items-center gap-1.5 rounded-[3px] pr-1 text-ink" aria-label="CUBYC home">
          <CubeMark size={28} />
        </Link>
        <div className="min-w-0 flex-1">
          <SearchBox />
        </div>
        <span className="hud hidden h-8 shrink-0 items-center gap-1.5 rounded-[3px] border border-line-strong px-2.5 text-[10.5px] text-ink-2 sm:inline-flex">
          T−<span className="num text-ink">{daysToFest}</span> days
        </span>
        <ThemeButton className="shrink-0" />
      </header>

      {/* phone and tablet tab bar, the Log key raised as the cube's hexagon */}
      <nav className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface lg:hidden" aria-label="Main">
        <div className="flex h-16 items-stretch">
          {items.slice(0, 2).map((i) => <TabLink key={i.href} item={i} on={active(path, i.href)} />)}
          {staff ? (
            <Link prefetch href="/log" className="relative flex flex-1 items-start justify-center" aria-label="Log a call">
              <span className="press hex -mt-4 grid h-[62px] w-[54px] place-items-center bg-signal text-signal-ink" style={{ filter: "drop-shadow(0 6px 14px rgba(233, 194, 122, 0.28))" }}>
                <span className="flex flex-col items-center gap-0.5">
                  <Phone className="size-[18px]" aria-hidden />
                  <span className="display text-[10px] font-bold tracking-[0.14em] uppercase">Log</span>
                </span>
              </span>
            </Link>
          ) : null}
          {staff ? items.slice(2, 3).map((i) => <TabLink key={i.href} item={i} on={active(path, i.href)} />) : null}
          <Link prefetch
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
  return <span aria-hidden className="absolute top-0 left-1/2 h-[2px] w-8 -translate-x-1/2 bg-signal" />;
}

function TabLink({ item, on }: { item: Item; on: boolean }) {
  const Icon = item.icon;
  return (
    <Link prefetch
      href={item.href}
      aria-current={on ? "page" : undefined}
      className={cx("relative flex flex-1 flex-col items-center justify-center gap-1 text-[11.5px] font-medium", on ? "text-ink" : "text-ink-3")}
    >
      {on ? <TabMark /> : null}
      <Icon className={cx("size-5", on && "text-signal-text")} aria-hidden />
      {item.short ?? item.label}
    </Link>
  );
}

/** The moon on the fest site's countdown: phase follows the days left, full on fest day. */
function Moon({ days, className }: { days: number; className?: string }) {
  const id = useId().replace(/:/g, "");
  const phase = (days % 30) / 30; // 0 = full on fest day, 0.5 = new moon
  // the shadow disc slides off the moon as the fest nears: centred = dark, 15+ units away = full
  const shift = (phase < 0.5 ? 1 : -1) * 15 * Math.abs(0.5 - phase) * 2;
  return (
    <svg viewBox="0 0 16 16" className={className} aria-hidden>
      <defs>
        <mask id={`moon${id}`}>
          <rect width="16" height="16" fill="#fff" />
          <circle cx={8 + shift} cy="8" r="7" fill="#000" />
        </mask>
      </defs>
      <circle cx="8" cy="8" r="7" fill="var(--rail-line)" />
      <circle cx="8" cy="8" r="7" fill="var(--champagne)" mask={`url(#moon${id})`} />
    </svg>
  );
}

/** The fest countdown as a console readout. */
function Countdown({ days }: { days: number }) {
  return (
    <div className="chamfer ticks px-3.5 py-3 [--edge:var(--rail-line)] [--fill:var(--rail)]">
      <div className="flex items-center justify-between gap-2">
        <p className="hud text-[10px] text-rail-ink-2">Fest · 04–05 Feb</p>
        <Moon days={days} className="size-4" />
      </div>
      <p className="display mt-1 flex items-baseline gap-1.5 leading-none">
        <span className="text-[15px] font-semibold text-signal">T−</span>
        <span className="num text-[34px] font-bold">{days}</span>
        <span className="hud text-[10px] text-rail-ink-2">days</span>
      </p>
    </div>
  );
}
