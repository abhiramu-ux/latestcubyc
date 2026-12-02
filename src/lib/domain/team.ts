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

/** Readable starting password like "cubyc-7431-mango". */
export function suggestPassword(rand: () => number = Math.random): string {
  const words = ["mango", "river", "stage", "lotus", "metro", "chai", "spark", "tiger", "orbit", "maple"];
  return `cubyc-${1000 + Math.floor(rand() * 9000)}-${words[Math.floor(rand() * words.length)]}`;
}
