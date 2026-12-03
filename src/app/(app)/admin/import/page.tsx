import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { getPeople } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { istDateOf, istTime, shortDay, todayIST } from "@/lib/domain/ist";
import { ImportWizard, UndoButton } from "./ImportWizard";

export const metadata = { title: "Upload a spreadsheet" };

export default async function ImportPage() {
  const me = await requireRole("admin");
  const db = await createClient();
  const [{ data: batches }, people] = await Promise.all([
    db.from("import_batches").select("id,file_name,counts,undone_at,created_at,actor_id").order("created_at", { ascending: false }).limit(20),
    getPeople(),
  ]);
  const staff = people.filter((p) => p.role !== "faculty" && p.active).map((p) => ({ id: p.id, name: p.full_name }));
  const name = new Map(people.map((p) => [p.id, p.full_name]));
  const today = todayIST();
  return (
    <div className="flex flex-col gap-4">
      <div>
        <Link href="/admin" className="mb-1 inline-flex items-center gap-1 text-[12.5px] text-ink-3 hover:text-ink">
          <ChevronLeft className="size-3.5" aria-hidden />Admin
        </Link>
        <h1 className="text-[30px] leading-[1.05] font-extrabold md:text-[34px]">Upload a spreadsheet</h1>
        <p className="mt-0.5 text-[13px] text-ink-3">Add companies and people from an .xlsx or .csv. Nothing is saved until you check the preview and press Import.</p>
      </div>
      <ImportWizard staff={staff} meId={me.id} />
      {batches?.length ? (
        <section className="panel">
          <h2 className="border-b border-line px-4 py-3 sign text-[14px] tracking-[0.06em]">Past uploads</h2>
          <ul className="divide-y divide-line">
            {batches.map((b) => {
              const c = b.counts as { companies?: number; contacts?: number; duplicates?: number };
              const fresh = within24h(b.created_at);
              return (
                <li key={b.id} className="flex flex-wrap items-center gap-3 px-4 py-2.5 text-[13px]">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{b.file_name}</span>
                    <span className="block text-[12px] text-ink-3">
                      {shortDay(istDateOf(b.created_at), today)}, {istTime(b.created_at)} · {name.get(b.actor_id ?? "") ?? ""} · {c.companies ?? 0} companies, {c.contacts ?? 0} people
                    </span>
                  </span>
                  {b.undone_at ? <span className="text-[12px] text-ink-3">Undone</span> : fresh ? <UndoButton id={b.id} /> : null}
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}
    </div>
  );
}

function within24h(ts: string) {
  return Date.now() - Date.parse(ts) < 24 * 3600 * 1000;
}
