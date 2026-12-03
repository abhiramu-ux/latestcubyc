import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { istDateOf, shortDay, todayIST } from "@/lib/domain/ist";
import { cx } from "@/components/ui";
import { SuggestForm } from "./SuggestForm";

export const metadata = { title: "Suggest a lead" };

const STATUS: Record<string, [string, string]> = {
  open: ["Waiting", "text-warn-text"],
  accepted: ["Added to the list", "text-good-text"],
  dismissed: ["Not taken", "text-ink-3"],
};

export default async function SuggestPage() {
  const me = await requireProfile();
  const db = await createClient();
  const { data } = await db.from("lead_suggestions").select("id,company_name,person,status,created_at").eq("author_id", me.id).order("created_at", { ascending: false }).limit(30);
  const today = todayIST();
  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-[30px] leading-[1.05] font-extrabold md:text-[34px]">Suggest a lead</h1>
        <p className="mt-0.5 text-[13px] text-ink-3">Know someone at a company? Send it here. The sponsorship head adds it to the list for the team to call.</p>
      </div>
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,620px)_minmax(0,1fr)]">
        <SuggestForm />
        <section className="panel">
          <h2 className="border-b border-line px-4 py-3 sign text-[14px] tracking-[0.06em]">What you&apos;ve sent</h2>
          {data?.length ? (
            <ul className="divide-y divide-line">
              {data.map((s) => (
                <li key={s.id} className="flex items-center justify-between gap-3 px-4 py-2.5 text-[13px]">
                  <span className="min-w-0 truncate">
                    <span className="font-medium">{s.company_name}</span>
                    {s.person ? <span className="text-ink-3"> · {s.person}</span> : null}
                  </span>
                  <span className="flex shrink-0 items-center gap-3">
                    <span className={cx("text-[12px]", STATUS[s.status][1])}>{STATUS[s.status][0]}</span>
                    <span className="num text-[12px] text-ink-3">{shortDay(istDateOf(s.created_at), today)}</span>
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-4 py-5 text-[13px] text-ink-3">Your suggestions show here with what happened to each.</p>
          )}
        </section>
      </div>
    </div>
  );
}
