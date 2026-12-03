import { z } from "zod";
import type { Role } from "../types";

export const ROLE_GROUPS = ["List builder", "Outreach", "Caller", "Closer", "Team lead"] as const;

export const newMemberSchema = z.object({
  fullName: z.string().trim().min(2, "Enter their name"),
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  phone: z.string().trim().optional().default(""),
  role: z.enum(["admin", "member", "faculty"]),
  roleGroup: z.string().trim().optional().default(""),
  password: z.string().min(8, "At least 8 characters"),
});

export const editMemberSchema = newMemberSchema.omit({ password: true });

export function assertCanRemove(people: { id: string; role: Role; active: boolean }[], id: string) {
  const target = people.find((p) => p.id === id);
  if (!target) throw new Error("Person not found");
  if (target.role === "admin") {
    const others = people.filter((p) => p.role === "admin" && p.active && p.id !== id);
    if (others.length === 0) throw new Error("At least one admin must remain");
  }
}

/** Cryptographically random number in [0, 1), from the Web Crypto API (browser and Node). */
function secureRandom(): number {
  const a = new Uint32Array(1);
  globalThis.crypto.getRandomValues(a);
  return a[0] / 2 ** 32;
}

const WORDS = [
  "mango", "river", "stage", "lotus", "metro", "chai", "spark", "tiger", "orbit", "maple",
  "comet", "delta", "ember", "falcon", "garnet", "harbor", "indigo", "jasmine", "kite", "lunar",
  "monsoon", "nectar", "onyx", "pepper", "quartz", "rocket", "saffron", "tundra", "velvet", "willow",
];
const ALNUM = "abcdefghjkmnpqrstuvwxyz23456789"; // no look-alikes (i, l, o, 0, 1)

/** Readable starting password like "cubyc-7431-mango-k9q4", drawn from a cryptographic random source. */
export function suggestPassword(rand: () => number = secureRandom): string {
  const pick = (s: string | readonly string[]) => s[Math.floor(rand() * s.length)];
  const tail = Array.from({ length: 4 }, () => pick(ALNUM)).join("");
  return `cubyc-${1000 + Math.floor(rand() * 9000)}-${pick(WORDS)}-${tail}`;
}

export type BulkRow = { fullName: string; email: string; phone: string };

/**
 * Reads a pasted list of people, one per line: name, email, phone (phone optional).
 * Commas or tabs separate the parts, so rows copied from Excel or Google Sheets work as they are.
 * A header row (one that has no email in it) is skipped.
 */
export function parseBulk(text: string): { rows: BulkRow[]; errors: string[] } {
  const rows: BulkRow[] = [];
  const errors: string[] = [];
  const seen = new Set<string>();
  text.split(/\r?\n/).forEach((line, i) => {
    if (!line.trim()) return;
    const parts = line.split(/\t|,/).map((s) => s.trim());
    const at = parts.findIndex((s) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s));
    if (at === -1) {
      if (rows.length || errors.length || !/name|email/i.test(line)) errors.push(`Line ${i + 1}: no email found`);
      return;
    }
    const email = parts[at].toLowerCase();
    const fullName = parts.slice(0, at).join(" ").trim();
    const phone = parts.slice(at + 1).join(" ").trim();
    if (fullName.length < 2) return void errors.push(`Line ${i + 1}: no name before the email`);
    if (seen.has(email)) return void errors.push(`Line ${i + 1}: ${email} is listed twice`);
    seen.add(email);
    rows.push({ fullName, email, phone });
  });
  return { rows, errors };
}
