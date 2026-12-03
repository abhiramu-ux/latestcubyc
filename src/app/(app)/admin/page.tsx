import Link from "next/link";
import {
  BadgeCheck, CalendarClock, Download, ChevronRight, FileSpreadsheet, ListChecks, Mail, Sheet, Lightbulb, Target, Users, type LucideIcon,
} from "lucide-react";
import { requireRole } from "@/lib/auth";
import { getPeople, getSettings } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { formatLakh } from "@/lib/domain/money";

export const metadata = { title: "Admin" };

type Row = { href: string; icon: LucideIcon; title: string; sub: string; count?: number };
/** admin pages that exist today; the rest show as "Being built" instead of a dead link */
const BUILT = new Set(["/admin/team", "/admin/settings", "/admin/downloads", "/admin/lists", "/admin/templates", "/admin/suggestions", "/admin/approvals", "/admin/import", "/admin/feeds", "/admin/season"]);

export default async function AdminHome() {
  await requireRole("admin");
  const db = await createClient();
  const [appr, sugg, people, settings, companies] = await Promise.all([
    db.from("companies").select("id", { count: "exact", head: true }).eq("approval", "needed"),
    db.from("lead_suggestions").select("id", { count: "exact", head: true }).eq("status", "open"),
    getPeople(),
    getSettings(),
    db.from("companies").select("id", { count: "exact", head: true }),
  ]);
  const active = people.filter((p) => p.active);
  const groups: [string, Row[]][] = [
    [
      "People and decisions",
      [
        { href: "/admin/team", icon: Users, title: "Team", sub: "Add people, create logins, reset passwords, remove access" },
        { href: "/admin/approvals", icon: BadgeCheck, title: "Approvals", sub: "Deals below brochure price or under the cash rule", count: appr.count ?? 0 },
        { href: "/admin/suggestions", icon: Lightbulb, title: "Lead suggestions", sub: "Leads sent in by faculty and the team", count: sugg.count ?? 0 },
      ],
    ],
    [
      "Data in and out",
      [
        { href: "/admin/import", icon: FileSpreadsheet, title: "Upload a spreadsheet", sub: "Add companies and contacts from .xlsx or .csv" },
        { href: "/admin/downloads", icon: Download, title: "Downloads", sub: "Companies, contacts, calls, reports and attendance as Excel or CSV" },
        { href: "/admin/feeds", icon: Sheet, title: "Google Sheets feeds", sub: "Live links for IMPORTDATA" },
        { href: "/admin/templates", icon: Mail, title: "Templates", sub: "Emails and call scripts the team copies from" },
      ],
    ],
    [
      "How the season runs",
      [
        { href: "/admin/settings", icon: Target, title: "Targets and reminders", sub: "Goal, weekly targets, fest dates, follow-up gaps, morning email" },
        { href: "/admin/lists", icon: ListChecks, title: "Lists", sub: "Stages, categories, tiers and prices, outcomes, decline reasons" },
        { href: "/admin/season", icon: CalendarClock, title: "Season", sub: "Start CUBYC 2028 when this fest is over" },
      ],
    ],
  ];
  const facts: [string, string][] = [
    ["People with access", String(active.length)],
    ["Companies", String(companies.count ?? 0)],
    ["Season goal", formatLakh(settings.goal)],
    ["Weekly target", formatLakh(settings.weekly_target)],
  ];

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-[30px] leading-[1.05] font-extrabold md:text-[34px]">Admin</h1>
        <p className="mt-0.5 text-[13px] text-ink-3">Changes here apply to everyone straight away.</p>
      </div>

      <dl className="grid grid-cols-2 overflow-hidden rounded-lg border border-line bg-line md:grid-cols-4 [&>div]:bg-surface" style={{ gap: 1 }}>
        {facts.map(([k, v]) => (
          <div key={k} className="px-4 py-3">
            <dt className="text-[12px] text-ink-3">{k}</dt>
            <dd className="display num mt-0.5 text-[20px] leading-tight font-bold">{v}</dd>
          </div>
        ))}
      </dl>

      <div className="grid items-start gap-4 lg:grid-cols-3">
        {groups.map(([title, rows]) => (
          <section key={title} className="panel">
            <h2 className="border-b border-line px-4 py-3 text-[13px] font-semibold text-ink-2">{title}</h2>
            <ul className="divide-y divide-line">
              {rows.map((r) => (
                <li key={r.href}>
                  {BUILT.has(r.href) ? (
                  <Link href={r.href} className="hoverable group flex items-center gap-3 px-4 py-3">
                    <span className="grid size-8 shrink-0 place-items-center rounded-md border border-line bg-sunken text-ink-2">
                      <r.icon className="size-4" aria-hidden />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2 text-[13.5px] font-medium">
                        {r.title}
                        {r.count ? <span className="num rounded-[3px] bg-warn px-1.5 text-[11px] leading-[18px] font-bold text-signal-ink">{r.count}</span> : null}
                      </span>
                      <span className="mt-0.5 block text-[12.5px] leading-snug text-ink-3">{r.sub}</span>
                    </span>
                    <ChevronRight className="size-4 shrink-0 text-ink-3 transition-transform duration-150 group-hover:translate-x-0.5" aria-hidden />
                  </Link>
                  ) : (
                    <div className="flex items-center gap-3 px-4 py-3 opacity-60">
                      <span className="grid size-8 shrink-0 place-items-center rounded-md border border-line bg-sunken text-ink-3">
                        <r.icon className="size-4" aria-hidden />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="text-[13.5px] font-medium">{r.title}</span>
                        <span className="mt-0.5 block text-[12.5px] leading-snug text-ink-3">{r.sub}</span>
                      </span>
                      <span className="shrink-0 hud rounded-[3px] border border-dashed border-line-strong px-2 text-[9.5px] leading-5 text-ink-3">Being built</span>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
          </div>
  );
}
