import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

export type DirCompany = { id: string; name: string; stage: string };
export type DirContact = { id: string; name: string; title: string | null; phone: string | null; email: string | null; holderName: string | null };

/**
 * Type-ahead data for the call log, read once and filtered in the browser so suggestions are instant.
 *   GET /api/directory               → every company this season (id, name, stage)
 *   GET /api/directory?company=<id>  → that company's people, with who holds each
 */
export async function GET(req: NextRequest) {
  const db = await createClient();
  const { data: auth } = await db.auth.getClaims();
  if (!auth?.claims?.sub) return NextResponse.json({ error: "Sign in" }, { status: 401 });
  const headers = { "Cache-Control": "private, no-store" };

  const companyId = req.nextUrl.searchParams.get("company");
  if (companyId) {
    const [{ data: rows }, { data: people }] = await Promise.all([
      db.from("contacts").select("id,name,title,phone,email,claimed_by").eq("company_id", companyId).order("name").limit(200),
      db.from("profiles").select("id,full_name"),
    ]);
    const nameOf = new Map((people ?? []).map((p) => [p.id as string, p.full_name as string]));
    const contacts: DirContact[] = (rows ?? []).map((c) => ({
      id: c.id, name: c.name, title: c.title, phone: c.phone, email: c.email,
      holderName: c.claimed_by ? nameOf.get(c.claimed_by) ?? "Someone" : null,
    }));
    return NextResponse.json({ contacts }, { headers });
  }

  const { data: s } = await db.from("settings").select("current_season_id").single();
  const companies: DirCompany[] = [];
  // Supabase returns at most 1000 rows a request, so page through
  for (let from = 0; from < 20000; from += 1000) {
    const { data, error } = await db
      .from("companies")
      .select("id,name,stage")
      .eq("season_id", s?.current_season_id)
      .order("name")
      .range(from, from + 999);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    companies.push(...((data ?? []) as DirCompany[]));
    if (!data || data.length < 1000) break;
  }
  return NextResponse.json({ companies }, { headers });
}
