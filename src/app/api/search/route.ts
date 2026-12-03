import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { normalizePhone } from "@/lib/domain/dedupe";

export type SearchHit = {
  companyId: string;
  companyName: string;
  stage: string;
  contactId?: string;
  contactName?: string;
  title?: string | null;
  holderName?: string | null;
  lastNote?: string | null;
  lastAt?: string | null;
};

export async function GET(req: NextRequest) {
  const q = (req.nextUrl.searchParams.get("q") ?? "").trim();
  if (q.length < 2) return NextResponse.json({ hits: [] });
  const db = await createClient();
  const { data: auth } = await db.auth.getClaims();
  if (!auth?.claims?.sub) return NextResponse.json({ hits: [] }, { status: 401 });

  const { data: s } = await db.from("settings").select("current_season_id").single();
  const season = s?.current_season_id;
  const like = `%${q.replace(/[%_,()]/g, " ")}%`;
  const phone = normalizePhone(q);
  const ors = [`name.ilike.${like}`, `email.ilike.${like}`, `linkedin.ilike.${like}`];
  if (phone) ors.push(`phone_norm.eq.${phone}`);
  else if (/^\d{4,}$/.test(q)) ors.push(`phone_norm.ilike.%${q}%`);

  const [companies, contacts, people] = await Promise.all([
    db.from("companies").select("id,name,stage").eq("season_id", season).ilike("name", like).limit(8),
    db
      .from("contacts")
      .select("id,name,title,claimed_by,last_activity_at,company:companies!inner(id,name,stage,season_id)")
      .eq("company.season_id", season)
      .or(ors.join(","))
      .limit(12),
    db.from("profiles").select("id,full_name"),
  ]);
  const nameOf = new Map((people.data ?? []).map((p) => [p.id, p.full_name as string]));

  const contactRows = (contacts.data ?? []) as unknown as {
    id: string; name: string; title: string | null; claimed_by: string | null; last_activity_at: string | null;
    company: { id: string; name: string; stage: string };
  }[];
  const ids = contactRows.map((c) => c.id);
  const last = new Map<string, { notes: string | null; created_at: string }>();
  if (ids.length) {
    const { data: ints } = await db
      .from("interactions")
      .select("contact_id,notes,outcome_key,created_at")
      .in("contact_id", ids)
      .order("created_at", { ascending: false })
      .limit(60);
    for (const i of ints ?? []) {
      if (!last.has(i.contact_id)) last.set(i.contact_id, { notes: i.notes ?? i.outcome_key, created_at: i.created_at });
    }
  }

  const hits: SearchHit[] = [
    ...contactRows.map((c) => ({
      companyId: c.company.id,
      companyName: c.company.name,
      stage: c.company.stage,
      contactId: c.id,
      contactName: c.name,
      title: c.title,
      holderName: c.claimed_by ? nameOf.get(c.claimed_by) ?? "Someone" : null,
      lastNote: last.get(c.id)?.notes ?? null,
      lastAt: last.get(c.id)?.created_at ?? null,
    })),
    ...(companies.data ?? [])
      .filter((co) => !contactRows.some((c) => c.company.id === co.id))
      .map((co) => ({ companyId: co.id, companyName: co.name, stage: co.stage })),
  ];
  return NextResponse.json({ hits: hits.slice(0, 20) });
}
