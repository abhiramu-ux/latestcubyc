import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { toCsv, toXlsx } from "@/lib/export";
import { DATASETS as TITLES, buildDataset } from "@/lib/datasets";
import { todayIST } from "@/lib/domain/ist";

export async function GET(req: NextRequest, ctx: RouteContext<"/api/export/[dataset]">) {
  const { dataset } = await ctx.params;
  if (!TITLES[dataset]) return NextResponse.json({ error: "Unknown export" }, { status: 404 });
  const db = await createClient();
  const { data: auth } = await db.auth.getUser();
  if (!auth.user) return NextResponse.json({ error: "Sign in first" }, { status: 401 });
  const { data: me } = await db.from("profiles").select("id,active").eq("id", auth.user.id).single();
  if (!me?.active) return NextResponse.json({ error: "No access" }, { status: 403 });

  const sp = req.nextUrl.searchParams;
  const { columns, rows } = await buildDataset(db, dataset, sp, me.id);

  const file = `CUBYC ${TITLES[dataset]} ${todayIST()}`;
  if (sp.get("format") === "csv") {
    return new NextResponse("\uFEFF" + toCsv(columns, rows), {
      headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${file}.csv"` },
    });
  }
  const buf = await toXlsx(TITLES[dataset], columns, rows);
  return new NextResponse(buf, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${file}.xlsx"`,
    },
  });
}
