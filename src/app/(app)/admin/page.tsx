import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Card, PageHead } from "@/components/ui";

export const metadata = { title: "Admin" };

export default async function AdminHome() {
  await requireRole("admin");
  const db = await createClient();
  const [appr, sugg] = await Promise.all([
    db.from("companies").select("id", { count: "exact", head: true }).eq("approval", "needed"),
    db.from("lead_suggestions").select("id", { count: "exact", head: true }).eq("status", "open"),
  ]);
  const sections: [string, string, string, number?][] = [
    ["/admin/team", "Team", "Add people, create logins, reset passwords, remove access"],
    ["/admin/approvals", "Approvals", "Deals below brochure price or under the cash rule", appr.count ?? 0],
    ["/admin/suggestions", "Lead suggestions", "Leads sent in by faculty and the team", sugg.count ?? 0],
    ["/admin/import", "Upload a spreadsheet", "Add companies and contacts from .xlsx or .csv"],
    ["/admin/settings", "Targets and reminders", "Goal, weekly targets, fest dates, follow-up gaps, morning email"],
    ["/admin/lists", "Lists", "Stages, categories, tiers and prices, outcomes, decline reasons, do-not-pitch"],
    ["/admin/templates", "Templates", "Email templates and call scripts the team copies from"],
    ["/admin/feeds", "Google Sheets feeds", "Live links for IMPORTDATA"],
    ["/admin/season", "Season", "Start CUBYC 2028 when this fest is over"],
  ];
  return (
    <div>
      <PageHead title="Admin" sub="Changes here apply to everyone straight away." />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {sections.map(([href, title, sub, n]) => (
          <Link key={href} href={href}>
            <Card className="hoverable h-full p-4 transition-colors">
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="font-semibold">{title}</h2>
                {n ? <span className="num rounded bg-warn-soft px-1.5 text-[12px] font-semibold text-warn">{n}</span> : null}
              </div>
              <p className="mt-1 text-[13px] text-ink-3">{sub}</p>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
