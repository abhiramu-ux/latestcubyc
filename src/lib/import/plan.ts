/** Spreadsheet upload: read cells, guess columns, and sort rows into new / already on the site / conflicts. Pure. */
import { normalizeCompany, normalizeEmail, normalizeLinkedIn, normalizePhone } from "../domain/dedupe";

export const FIELDS = {
  company: "Company",
  category: "Category",
  source: "Lead source",
  notes: "Notes",
  person: "Person",
  title: "Designation",
  level: "Level",
  phone: "Phone",
  email: "Email",
  linkedin: "LinkedIn",
} as const;
export type FieldKey = keyof typeof FIELDS;
export type ImportRecord = Partial<Record<FieldKey, string | null>> & { company: string };

export function parseCell(v: unknown, as: "text" | "money" | "date" | "phone"): string | number | null {
  if (as === "money") {
    if (typeof v === "number") return Math.round(v);
    const n = Number(String(v ?? "").replace(/[₹,\s]/g, ""));
    return Number.isFinite(n) ? Math.round(n) : 0;
  }
  if (as === "date") {
    if (typeof v === "number") return new Date(Date.UTC(1899, 11, 30) + v * 86400000).toISOString().slice(0, 10);
    if (v instanceof Date) return v.toISOString().slice(0, 10);
    const s = String(v ?? "").trim();
    return s || null;
  }
  if (as === "phone") return normalizePhone(v as string | number | null);
  if (v === null || v === undefined) return null;
  if (typeof v === "object" && "text" in (v as object)) v = (v as { text: unknown }).text; // exceljs rich/hyperlink cells
  const s = String(v).trim();
  return s || null;
}

const GUESS: [FieldKey, RegExp][] = [
  ["company", /^(company|organisation|organization|brand|firm)(\s*name)?$|company/i],
  ["linkedin", /linked\s*in/i],
  ["email", /e-?mail/i],
  ["phone", /phone|mobile|contact\s*(no|number)|cell|whatsapp/i],
  ["title", /title|designation|role|position/i],
  ["level", /level|seniority/i],
  ["category", /category|industry|sector|segment/i],
  ["source", /source/i],
  ["notes", /note|remark|comment/i],
  ["person", /^(name|contact|contact\s*person|person|poc|full\s*name|contact\s*name)$/i],
];

export function guessMapping(headers: string[]): Record<string, FieldKey | null> {
  const used = new Set<FieldKey>();
  const out: Record<string, FieldKey | null> = {};
  for (const h of headers) {
    const hit = GUESS.find(([k, re]) => !used.has(k) && re.test(h.trim()));
    out[h] = hit ? hit[0] : null;
    if (hit) used.add(hit[0]);
  }
  return out;
}

/** The first row with at least three text cells, one of which looks like a known header. */
export function findHeaderRow(grid: unknown[][]): number {
  for (let i = 0; i < Math.min(grid.length, 15); i++) {
    const cells = (grid[i] ?? []).filter((c) => typeof c === "string" && c.trim()) as string[];
    if (cells.length >= 3 && cells.some((c) => GUESS.some(([, re]) => re.test(c.trim())))) return i;
  }
  return 0;
}

export type Existing = {
  companies: { id: string; name: string; category: string | null; source: string | null }[];
  contacts: { id: string; name: string; company: string; phone?: string | null; email?: string | null; linkedin?: string | null; claimed_by: string | null }[];
};
export type Planned = {
  fresh: ImportRecord[];
  duplicate: (ImportRecord & { match: string })[];
  conflict: (ImportRecord & { reason: string })[];
  newCompanies: string[];
  fills: { id: string; patch: { category?: string; source?: string } }[];
  skipped: number;
};

export function planImport(rows: ImportRecord[], existing: Existing, opts: { claimTo: string | null; names: Map<string, string> }): Planned {
  const out: Planned = { fresh: [], duplicate: [], conflict: [], newCompanies: [], fills: [], skipped: 0 };
  const coByNorm = new Map(existing.companies.map((c) => [normalizeCompany(c.name), c]));
  const keyOf = (phone?: string | null, email?: string | null, li?: string | null) =>
    [normalizePhone(phone), normalizeEmail(email), normalizeLinkedIn(li)].filter(Boolean) as string[];
  const contactBy = new Map<string, Existing["contacts"][number]>();
  for (const c of existing.contacts) for (const k of keyOf(c.phone, c.email, c.linkedin)) contactBy.set(k, c);
  const seen = new Set<string>();
  const newCo = new Set<string>();
  const filled = new Map<string, { category?: string; source?: string }>();

  for (const r of rows) {
    const company = (r.company ?? "").trim();
    if (!company) {
      out.skipped++;
      continue;
    }
    const norm = normalizeCompany(company);
    const co = coByNorm.get(norm);
    if (co) {
      const patch = filled.get(co.id) ?? {};
      if (!co.category && r.category && !patch.category) patch.category = r.category;
      if (!co.source && r.source && !patch.source) patch.source = r.source;
      if (Object.keys(patch).length) filled.set(co.id, patch);
    }

    if (!r.person?.trim()) {
      if (co) out.duplicate.push({ ...r, match: co.name });
      else if (newCo.has(norm)) out.duplicate.push({ ...r, match: "earlier row in this file" });
      else {
        newCo.add(norm);
        out.newCompanies.push(company);
        out.fresh.push(r);
      }
      continue;
    }

    const keys = keyOf(r.phone, r.email, r.linkedin);
    if (keys.some((k) => seen.has(k))) {
      out.duplicate.push({ ...r, match: "earlier row in this file" });
      continue;
    }
    keys.forEach((k) => seen.add(k));
    const hit = keys.map((k) => contactBy.get(k)).find(Boolean);
    if (hit) {
      if (hit.claimed_by && opts.claimTo && hit.claimed_by !== opts.claimTo) {
        out.conflict.push({ ...r, reason: `claimed by ${opts.names.get(hit.claimed_by) ?? "someone else"}` });
      } else out.duplicate.push({ ...r, match: `${hit.name} · ${hit.company}` });
      continue;
    }
    if (!co && !newCo.has(norm)) {
      newCo.add(norm);
      out.newCompanies.push(company);
    }
    out.fresh.push(r);
  }
  out.fills = [...filled].map(([id, patch]) => ({ id, patch }));
  return out;
}
