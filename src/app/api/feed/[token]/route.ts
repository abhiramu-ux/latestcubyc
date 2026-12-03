import { NextResponse, type NextRequest } from "next/server";
import { adminClient } from "@/lib/supabase/admin";
import { toCsv } from "@/lib/export";
import { FEEDABLE, buildDataset } from "@/lib/datasets";

/** Google Sheets =IMPORTDATA() feed. The token is the only key, so a revoked or unknown one gets a plain 404. */
export async function GET(_req: NextRequest, ctx: RouteContext<"/api/feed/[token]">) {
  const { token } = await ctx.params;
  if (!/^[a-f0-9]{20,64}$/.test(token)) return new NextResponse("Not found", { status: 404 });
  const db = adminClient();
  const { data: t } = await db.from("feed_tokens").select("dataset,revoked").eq("token", token).maybeSingle();
  if (!t || t.revoked || !FEEDABLE.includes(t.dataset)) return new NextResponse("Not found", { status: 404 });
  const { columns, rows } = await buildDataset(db, t.dataset, new URLSearchParams(), null);
  return new NextResponse(toCsv(columns, rows), {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Cache-Control": "private, max-age=300" },
  });
}
