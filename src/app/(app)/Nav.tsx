"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Role } from "@/lib/types";
import { cx } from "@/components/ui";
import { signOut } from "../login/actions";
import { SearchBox } from "./SearchBox";

type Item = { href: string; label: string };

function itemsFor(role: Role): Item[] {
  if (role === "faculty")
    return [
      { href: "/dashboard", label: "Dashboard" },
      { href: "/companies", label: "Companies" },
      { href: "/attendance", label: "Attendance" },
      { href: "/suggest", label: "Suggest a lead" },
    ];
  const base: Item[] = [
    { href: "/", label: "Today" },
    { href: "/companies", label: "Companies" },
    { href: "/report", label: "Report" },
    { href: "/dashboard", label: "Dashboard" },
  ];
  if (role === "admin") base.push({ href: "/admin", label: "Admin" });
  return base;
}

function active(path: string, href: string) {
  return href === "/" ? path === "/" : path === href || path.startsWith(href + "/");
}

export function Nav({ role, name, daysToFest }: { role: Role; name: string; daysToFest: number }) {
  const path = usePathname();
  const items = itemsFor(role);
  const staff = role !== "faculty";
  return (
    <>
      <header className="sticky top-0 z-30 border-b border-line bg-paper/85 backdrop-blur-md">
        <BandStrip days={daysToFest} />
        <div className="mx-auto flex h-14 max-w-[1200px] items-center gap-4 px-4 md:px-6">
          <Link href={role === "faculty" ? "/dashboard" : "/"} className="flex shrink-0 items-baseline gap-2">
            <span className="display text-[17px] font-extrabold tracking-tight">CUBYC</span>
            <span className="hidden text-[13px] text-ink-3 sm:inline">Sponsorship</span>
          </Link>
          <nav className="hidden items-center gap-0.5 md:flex">
            {items.map((i) => (
              <Link
                key={i.href}
                href={i.href}
                className={cx(
                  "rounded-md px-2.5 py-1.5 text-sm transition-colors",
                  active(path, i.href) ? "bg-raised font-medium text-ink shadow-[inset_0_0_0_1px_var(--line-strong)]" : "text-ink-2 hover:text-ink",
                )}
              >
                {i.label}
              </Link>
            ))}
          </nav>
          <div className="ml-auto flex min-w-0 flex-1 items-center justify-end gap-2 md:max-w-[340px]">
            <SearchBox />
          </div>
          {staff ? (
            <Link
              href="/log"
              className="hidden h-9 shrink-0 items-center rounded-lg bg-navy px-3.5 text-sm font-semibold text-navy-ink shadow-[0_6px_18px_-8px_rgba(198,255,61,0.55)] hover:brightness-105 md:inline-flex"
            >
              Log a call
            </Link>
          ) : null}
          <form action={signOut} className="hidden md:block">
            <button className="text-[13px] text-ink-3 hover:text-ink" title={`Signed in as ${name}`}>
              Sign out
            </button>
          </form>
        </div>
      </header>

      {/* mobile tab bar */}
      <nav className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 backdrop-blur-md md:hidden">
        <div className="flex h-16 items-stretch">
          {items.slice(0, staff ? 2 : 3).map((i) => (
            <TabLink key={i.href} item={i} on={active(path, i.href)} />
          ))}
          {staff ? (
            <Link href="/log" className="flex flex-1 items-center justify-center">
              <span className="rounded-full bg-navy px-5 py-2 text-sm font-bold text-navy-ink shadow-[0_6px_18px_-6px_rgba(198,255,61,0.6)]">Log</span>
            </Link>
          ) : null}
          {items.slice(staff ? 2 : 3, staff ? 3 : 3).map((i) => (
            <TabLink key={i.href} item={i} on={active(path, i.href)} />
          ))}
          <Link href="/me" className={cx("flex flex-1 flex-col items-center justify-center text-[12px]", active(path, "/me") ? "font-semibold text-ink" : "text-ink-3")}>
            More
          </Link>
        </div>
      </nav>
    </>
  );
}

function TabLink({ item, on }: { item: Item; on: boolean }) {
  return (
    <Link
      href={item.href}
      className={cx("flex flex-1 flex-col items-center justify-center text-[12px]", on ? "font-semibold text-ink" : "text-ink-3")}
    >
      <span className={cx("mb-1 h-0.5 w-5 rounded-full", on ? "bg-navy" : "bg-transparent")} />
      {item.label}
    </Link>
  );
}

/** The printed wristband strip: fest name and countdown, repeated like a Tyvek band. */
function BandStrip({ days }: { days: number }) {
  const unit = `CUBYC FEST 2027  ·  4–5 FEB  ·  ${days} DAYS TO GO  ·  CHRIST UNIVERSITY YESHWANTHPUR  ·  `;
  const text = unit.repeat(6);
  return (
    <div className="h-6 overflow-hidden bg-navy text-navy-ink select-none" aria-label={`${days} days to CUBYC Fest`}>
      <div className="band-run flex w-max whitespace-pre">
        <span className="num text-[11px] leading-6 font-semibold tracking-[0.12em]">{text}</span>
        <span className="num text-[11px] leading-6 font-semibold tracking-[0.12em]" aria-hidden>{text}</span>
      </div>
    </div>
  );
}
