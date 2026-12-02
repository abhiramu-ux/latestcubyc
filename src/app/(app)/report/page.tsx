import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { addDays, shortDay, todayIST } from "@/lib/domain/ist";
import { Card, PageHead } from "@/components/ui";
import { formatLakh } from "@/lib/domain/money";
import type { DailyReport } from "@/lib/types";
import { ReportForm } from "./ReportForm";

export const metadata = { title: "Daily report" };

export default async function ReportPage({ searchParams }: PageProps<"/report">) {
  const me = await requireRole("admin", "member");
  const sp = await searchParams;
  const today = todayIST();
  const allowed = [today, addDays(today, -1), addDays(today, -2)];
  const day = typeof sp.day === "string" && allowed.includes(sp.day) ? sp.day : today;
  const db = await createClient();
  const [{ data: report }, { count: calls }, { data: recent }] = await Promise.all([
    db.from("daily_reports").select("*").eq("member_id", me.id).eq("day", day).maybeSingle(),
    db.from("interactions").select("id", { count: "exact", head: true }).eq("member_id", me.id).eq("happened_on", day).eq("kind", "call"),
    db.from("daily_reports").select("*").eq("member_id", me.id).order("day", { ascending: false }).limit(10),
  ]);

  return (
    <div className="max-w-[720px]">
      <PageHead title="Daily report" sub="What you did today beyond the calls you logged. Faculty see the totals on the dashboard." />
      <div className="mb-4 flex gap-1.5">
        {allowed.map((d) => (
          <a
            key={d}
            href={`/report?day=${d}`}
            className={`h-9 rounded-full border px-3.5 text-sm leading-9 ${d === day ? "border-navy bg-navy font-semibold text-navy-ink" : "border-line-strong text-ink-2"}`}
          >
            {d === today ? "Today" : shortDay(d)}
          </a>
        ))}
      </div>
      <ReportForm key={day} day={day} calls={calls ?? 0} initial={(report as DailyReport) ?? null} />

      {recent?.length ? (
        <Card className="mt-6 overflow-hidden">
          <h2 className="px-4 pt-4 pb-2 text-[15px] font-semibold">Your recent reports</h2>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[480px] text-[13px]">
              <thead className="border-y border-line bg-sunken text-right text-[12px] text-ink-3">
                <tr>
                  <th className="px-4 py-1.5 text-left font-medium">Day</th>
                  <th className="px-2 font-medium">Emails</th>
                  <th className="px-2 font-medium">Follow-ups</th>
                  <th className="px-2 font-medium">Replies</th>
                  <th className="px-2 font-medium">Meetings</th>
                  <th className="px-4 font-medium">In discussion</th>
                </tr>
              </thead>
              <tbody>
                {(recent as DailyReport[]).map((r) => (
                  <tr key={r.id} className="num border-b border-line text-right last:border-0">
                    <td className="px-4 py-2 text-left font-sans">{shortDay(r.day, today)}</td>
                    <td className="px-2">{r.emails_sent}</td>
                    <td className="px-2">{r.followups_sent}</td>
                    <td className="px-2">{r.replies}</td>
                    <td className="px-2">{r.meetings}</td>
                    <td className="px-4">{formatLakh(r.discuss_cash + r.discuss_inkind)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      ) : null}
    </div>
  );
}
