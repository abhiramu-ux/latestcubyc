"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import Papa from "papaparse";
import { requireRole } from "@/lib/auth";
import { getPeople, getSettings } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { normalizeCompany, normalizeEmail, normalizeLinkedIn, normalizePhone } from "@/lib/domain/dedupe";
import { findHeaderRow, parseCell, planImport, type Existing, type ImportRecord, type Planned } from "@/lib/import/plan";

export type Sheet = { sheet: string; headers: string[]; rows: Record<string, string | number | null>[] };
const MAX_ROWS = 5000;

function toSheet(name: string, grid: unknown[][]): Sheet {
  const h = findHeaderRow(grid);
  const raw = (grid[h] ?? []).map((c, i) => String(parseCell(c, "text") ?? `Column ${i + 1}`));
  const headers = raw.map((x, i) => (raw.indexOf(x) === i ? x : `${x} (${i + 1})`));
  const rows = grid
    .slice(h + 1)
    .filter((r) => r.some((c) => c !== null && c !== undefined && String(c).trim() !== ""))
    .slice(0, MAX_ROWS)
    .map((r) => Object.fromEntries(headers.map((k, i) => [k, typeof r[i] === "number" ? (r[i] as number) : (parseCell(r[i], "text") as string | null)])));
  return { sheet: name, headers, rows };
}

/** Read an uploaded .xlsx or .csv into sheets of rows. */
export async function readSpreadsheet(fd: FormData): Promise<{ ok: true; sheets: Sheet[] } | { ok: false; error: string }> {
  await requireRole("admin");
  const file = fd.get("file");
  if (!(file instanceof File) || !file.size) return { ok: false, error: "Choose a file first." };
  if (file.size > 8 * 1024 * 1024) return { ok: false, error: "That file is over 8 MB. Split it into smaller files." };
  const name = file.name.toLowerCase();
  try {
    if (name.endsWith(".csv")) {
      const text = await file.text();
      const grid = Papa.parse<string[]>(text.replace(/^\uFEFF/, ""), { skipEmptyLines: false }).data;
      return { ok: true, sheets: [toSheet(file.name, grid)] };
    }
    if (!name.endsWith(".xlsx")) return { ok: false, error: "Upload an .xlsx or .csv file. Save older .xls files as .xlsx first." };
    const ExcelJS = (await import("exceljs")).default;
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(await file.arrayBuffer());
    const sheets: Sheet[] = [];
    wb.eachSheet((ws) => {
      const grid: unknown[][] = [];
      ws.eachRow({ includeEmpty: true }, (row, n) => {
        const vals = (row.values as unknown[]).slice(1).map((v) => {
          if (v && typeof v === "object") {
            const o = v as { result?: unknown; text?: unknown; richText?: { text: string }[]; hyperlink?: string };
            if (o.richText) return o.richText.map((t) => t.text).join("");
            if (o.text !== undefined) return o.text;
            if (o.result !== undefined) return o.result;
            if (v instanceof Date) return v.toISOString().slice(0, 10);
          }
          return v;
        });
        grid[n - 1] = vals;
      });
      for (let i = 0; i < grid.length; i++) grid[i] ??= [];
      const s = toSheet(ws.name, grid);
      if (s.rows.length) sheets.push(s);
    });
    if (!sheets.length) return { ok: false, error: "No rows found in that file." };
    return { ok: true, sheets };
  } catch {
    return { ok: false, error: "Could not read that file. Open it in Excel, save as .xlsx, and try again." };
  }
}

const recordSchema = z.array(z.record(z.string(), z.string().nullable().optional())).max(MAX_ROWS);

async function existingFor(db: Awaited<ReturnType<typeof createClient>>, season: string): Promise<Existing> {
  const [co, ct] = await Promise.all([
    db.from("companies").select("id,name,category,source").eq("season_id", season).limit(20000),
    db.from("contacts").select("id,name,phone,email,linkedin,claimed_by,company:companies!inner(name,season_id)").eq("company.season_id", season).limit(50000),
  ]);
  return {
    companies: co.data ?? [],
    contacts: (ct.data ?? []).map((c) => ({ ...c, company: (c.company as unknown as { name: string }).name })),
  };
}

export async function previewImport(records: unknown, claimTo: string | null): Promise<{ ok: true; plan: Planned } | { ok: false; error: string }> {
  await requireRole("admin");
  const rows = recordSchema.safeParse(records);
  if (!rows.success) return { ok: false, error: "Those rows could not be read." };
  const db = await createClient();
  const [settings, people] = await Promise.all([getSettings(), getPeople()]);
  const plan = planImport(rows.data as ImportRecord[], await existingFor(db, settings.current_season_id), {
    claimTo,
    names: new Map(people.map((p) => [p.id, p.full_name])),
  });
  return { ok: true, plan };
}

export async function commitImport(records: unknown, claimTo: string | null, fileName: string): Promise<{ ok: true; message: string } | { ok: false; error: string }> {
  const me = await requireRole("admin");
  const pr = await previewImport(records, claimTo);
  if (!pr.ok) return pr;
  const { plan } = pr;
  const db = await createClient();
  const settings = await getSettings();
  const season = settings.current_season_id;
  const { data: batch, error: be } = await db
    .from("import_batches")
    .insert({ actor_id: me.id, file_name: fileName.slice(0, 200), counts: {} })
    .select("id")
    .single();
  if (be) return { ok: false, error: be.message };

  // companies first, then people under them
  const insertedCo = plan.newCompanies.length
    ? (await db
        .from("companies")
        .insert(
          plan.newCompanies.map((name) => {
            const first = plan.fresh.find((r) => normalizeCompany(r.company) === normalizeCompany(name));
            return {
              season_id: season, name, name_norm: normalizeCompany(name), deal_type: "Sponsorship",
              category: first?.category || null, source: first?.source || "Research list", notes: first?.notes || null,
              created_by: me.id, import_batch_id: batch.id,
            };
          }),
        )
        .select("id,name_norm")).data ?? []
    : [];
  const { data: allCo } = await db.from("companies").select("id,name_norm").eq("season_id", season).limit(20000);
  const coId = new Map([...(allCo ?? []), ...insertedCo].map((c) => [c.name_norm as string, c.id as string]));

  const people = plan.fresh.filter((r) => r.person?.trim());
  const now = new Date().toISOString();
  let contacts = 0;
  for (let i = 0; i < people.length; i += 500) {
    const chunk = people.slice(i, i + 500).map((r) => ({
      company_id: coId.get(normalizeCompany(r.company))!, name: r.person!.trim(), title: r.title || null, level: r.level || null,
      phone: r.phone || null, phone_norm: normalizePhone(r.phone), email: r.email || null, email_norm: normalizeEmail(r.email),
      linkedin: r.linkedin || null, linkedin_norm: normalizeLinkedIn(r.linkedin),
      claimed_by: claimTo, claimed_at: claimTo ? now : null, created_by: me.id, import_batch_id: batch.id,
    }));
    const { error, count } = await db.from("contacts").insert(chunk, { count: "exact" });
    if (error) return { ok: false, error: `Stopped after ${contacts} people: ${error.message}` };
    contacts += count ?? chunk.length;
  }
  for (const f of plan.fills) await db.from("companies").update(f.patch).eq("id", f.id);

  const counts = { companies: insertedCo.length, contacts, filled: plan.fills.length, duplicates: plan.duplicate.length, conflicts: plan.conflict.length };
  await db.from("import_batches").update({ counts }).eq("id", batch.id);
  revalidatePath("/admin/import");
  revalidatePath("/companies");
  return { ok: true, message: `Added ${counts.companies} ${counts.companies === 1 ? "company" : "companies"} and ${counts.contacts} ${counts.contacts === 1 ? "person" : "people"}.${counts.duplicates ? ` ${counts.duplicates} already on the site, left as they were.` : ""}` };
}

/** Remove what a batch added, within 24 hours, leaving anything someone has already logged a call on. */
export async function undoImport(batchId: string): Promise<{ ok: true; message: string } | { ok: false; error: string }> {
  await requireRole("admin");
  const db = await createClient();
  const { data: b } = await db.from("import_batches").select("created_at,undone_at").eq("id", batchId).single();
  if (!b || b.undone_at) return { ok: false, error: "Already undone." };
  if (Date.now() - new Date(b.created_at).getTime() > 24 * 3600 * 1000) return { ok: false, error: "Uploads can be undone for 24 hours only." };
  const { data: cts } = await db.from("contacts").select("id").eq("import_batch_id", batchId);
  const { data: used } = await db.from("interactions").select("contact_id,company_id").in("contact_id", (cts ?? []).map((c) => c.id));
  const keepContacts = new Set((used ?? []).map((u) => u.contact_id));
  const removable = (cts ?? []).map((c) => c.id).filter((id) => !keepContacts.has(id));
  if (removable.length) await db.from("contacts").delete().in("id", removable);
  const { data: cos } = await db.from("companies").select("id, contacts(id), interactions(id)").eq("import_batch_id", batchId);
  const emptyCos = (cos ?? []).filter((c) => !(c.contacts as unknown[]).length && !(c.interactions as unknown[]).length).map((c) => c.id);
  if (emptyCos.length) await db.from("companies").delete().in("id", emptyCos);
  await db.from("import_batches").update({ undone_at: new Date().toISOString() }).eq("id", batchId);
  revalidatePath("/admin/import");
  revalidatePath("/companies");
  const kept = keepContacts.size;
  return { ok: true, message: `Removed ${removable.length} people and ${emptyCos.length} companies.${kept ? ` Kept ${kept} that already have calls logged.` : ""}` };
}
