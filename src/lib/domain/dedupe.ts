const SUFFIXES = new Set([
  "pvt", "private", "ltd", "limited", "llp", "inc", "co", "company", "corp", "corporation", "india",
]);

export function normalizeCompany(s: string | null | undefined): string {
  if (!s) return "";
  const words = s
    .toLowerCase()
    .replace(/\([^)]*\)\s*$/, " ")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9 ]+/g, " ")
    .split(/\s+/)
    .filter(Boolean);
  while (words.length > 1 && SUFFIXES.has(words[words.length - 1])) words.pop();
  return words.join(" ");
}

/** Last 10 digits of an Indian mobile/landline; null when it can't be a phone number. */
export function normalizePhone(s: string | number | null | undefined): string | null {
  if (s === null || s === undefined) return null;
  let str = typeof s === "number" ? String(Math.round(s)) : String(s).trim();
  if (/^\d+(\.\d+)?e\+?\d+$/i.test(str)) str = String(Math.round(Number(str)));
  const digits = str.replace(/\D/g, "");
  if (digits.length < 10) return null;
  return digits.slice(-10);
}

export function normalizeEmail(s: string | null | undefined): string | null {
  if (!s) return null;
  const e = s.trim().toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) ? e : null;
}

export function normalizeLinkedIn(s: string | null | undefined): string | null {
  if (!s) return null;
  const m = s.trim().toLowerCase().match(/linkedin\.com\/(in|company)\/([^/?#\s]+)/);
  if (m) return `${m[1]}/${decodeURIComponent(m[2])}`;
  return null;
}

export type DupCandidate =
  | { kind: "company"; name: string }
  | { kind: "contact"; name: string; phone?: string | null; email?: string | null; linkedin?: string | null };

export type Duplicate = { kind: "company" | "contact"; id: string; by: "name" | "phone" | "email" | "linkedin" };

export type DupExisting = {
  companies: { id: string; name: string }[];
  contacts: { id: string; name: string; phone?: string | null; email?: string | null; linkedin?: string | null }[];
};

export function findDuplicates(c: DupCandidate, existing: DupExisting): Duplicate[] {
  if (c.kind === "company") {
    const n = normalizeCompany(c.name);
    if (!n) return [];
    return existing.companies
      .filter((x) => normalizeCompany(x.name) === n)
      .map((x) => ({ kind: "company" as const, id: x.id, by: "name" as const }));
  }
  const phone = normalizePhone(c.phone);
  const email = normalizeEmail(c.email);
  const li = normalizeLinkedIn(c.linkedin);
  const out: Duplicate[] = [];
  for (const x of existing.contacts) {
    let by: Duplicate["by"] | null = null;
    if (phone && normalizePhone(x.phone) === phone) by = "phone";
    else if (email && normalizeEmail(x.email) === email) by = "email";
    else if (li && normalizeLinkedIn(x.linkedin) === li) by = "linkedin";
    if (by) out.push({ kind: "contact", id: x.id, by });
  }
  return out;
}
