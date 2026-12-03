import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { getSettings } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { SeasonForm } from "./SeasonForm";

export const metadata = { title: "Season" };

export default async function SeasonPage() {
  await requireRole("admin");
  const db = await createClient();
  const settings = await getSettings();
  const [{ data: seasons }, { count }] = await Promise.all([
    db.from("seasons").select("id,name,starts_on").order("created_at"),
    db.from("companies").select("id", { count: "exact", head: true }).eq("season_id", settings.current_season_id),
  ]);
  const current = seasons?.find((s) => s.id === settings.current_season_id);
  return (
    <div className="flex flex-col gap-4">
      <div>
        <Link href="/admin" className="mb-1 inline-flex items-center gap-1 text-[12.5px] text-ink-3 hover:text-ink">
          <ChevronLeft className="size-3.5" aria-hidden />Admin
        </Link>
        <h1 className="text-[30px] leading-[1.05] font-extrabold md:text-[34px]">Season</h1>
        <p className="mt-0.5 text-[13px] text-ink-3">Now running: <span className="font-medium text-ink">{current?.name}</span>, {count ?? 0} companies.</p>
      </div>
      <section className="panel">
        <header className="border-b border-line px-4 py-3">
          <h2 className="sign text-[14px] tracking-[0.06em]">Start the next season</h2>
          <p className="mt-0.5 text-[12.5px] text-ink-3">Do this once the fest is over. It can&apos;t be undone.</p>
        </header>
        <ul className="grid gap-1 border-b border-line px-4 py-3 text-[13px] text-ink-2">
          <li>Every company carries over at Not contacted, with no amounts, tier or lead. Research and notes stay, plus a line saying how last season ended.</li>
          <li>People move with their companies and are released, so anyone can claim them.</li>
          <li>Calls, reports and attendance stay with {current?.name ?? "this season"} and can still be downloaded.</li>
          <li>Companies marked Try again next year keep that mark, so you can filter for them first.</li>
        </ul>
        <SeasonForm />
      </section>
      {seasons && seasons.length > 1 ? (
        <section className="panel">
          <h2 className="border-b border-line px-4 py-3 text-[13px] font-semibold text-ink-2">All seasons</h2>
          <ul className="divide-y divide-line">
            {seasons.map((s) => (
              <li key={s.id} className="flex justify-between px-4 py-2 text-[13px]">
                <span>{s.name}</span>
                <span className="text-ink-3">{s.id === settings.current_season_id ? "Current" : s.starts_on}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
