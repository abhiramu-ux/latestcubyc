import { requireRole } from "@/lib/auth";
import { getLists, getPeople } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { todayIST } from "@/lib/domain/ist";
import { LogForm, type LogTarget } from "./LogForm";

export const metadata = { title: "Log a call" };

export default async function LogPage({ searchParams }: PageProps<"/log">) {
  const me = await requireRole("admin", "member");
  const sp = await searchParams;
  const contactId = typeof sp.contact === "string" ? sp.contact : null;
  const companyId = typeof sp.company === "string" ? sp.company : null;
  const kind = sp.kind === "note" ? "note" : "call";
  const db = await createClient();
  const [lists, people] = await Promise.all([getLists(), getPeople()]);

  let target: LogTarget | null = null;
  if (contactId) {
    const { data } = await db
      .from("contacts")
      .select("id,name,title,phone,claimed_by,company:companies!inner(id,name,stage,tier,quoted_cash,quoted_inkind)")
      .eq("id", contactId)
      .maybeSingle();
    if (data) {
      const d = data as unknown as { id: string; name: string; title: string | null; phone: string | null; claimed_by: string | null; company: LogTarget["company"] };
      target = { company: d.company, contact: { id: d.id, name: d.name, title: d.title, phone: d.phone, holder: d.claimed_by ? people.find((p) => p.id === d.claimed_by)?.full_name ?? null : null, mine: d.claimed_by === me.id } };
    }
  } else if (companyId) {
    const { data } = await db.from("companies").select("id,name,stage,tier,quoted_cash,quoted_inkind").eq("id", companyId).maybeSingle();
    if (data) target = { company: data as LogTarget["company"], contact: null };
  }

  const { data: att } = await db.from("attendance").select("id").eq("member_id", me.id).eq("day", todayIST()).maybeSingle();

  return (
    <div className="mx-auto max-w-[560px]">
      <h1 className="mb-4 text-[22px] font-semibold tracking-tight">{kind === "note" ? "Add a note" : "Log a call"}</h1>
      <LogForm
        target={target}
        initialKind={kind}
        outcomes={lists.outcomes}
        tiers={lists.tiers.filter((t) => t.active).map((t) => t.name)}
        reasons={lists.declineReasons}
        isAdmin={me.role === "admin"}
        startedWork={!!att}
        today={todayIST()}
      />
    </div>
  );
}
