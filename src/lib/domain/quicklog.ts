/**
 * One call, one form: decide whether the company and the person already exist
 * or are created by this log. Pure; the server action does the lookups and writes.
 */
export type QuickInput = {
  companyId?: string | null;
  companyName: string;
  contactId?: string | null;
  personName: string;
  phone?: string | null;
  email?: string | null;
};
export type QuickExisting = {
  /** companies this season whose normalised name equals the typed one */
  companies: { id: string; name: string }[];
  /** contacts this season whose phone or email matches the typed one */
  contacts: { id: string; name: string; company_id: string }[];
};
export type QuickPlan =
  | {
      ok: true;
      company: { id: string } | { create: string };
      contact: { id: string } | { create: { name: string; phone: string | null; email: string | null } };
      reused: ("company" | "contact")[];
    }
  | { ok: false; field: "company" | "person"; error: string };

export function planQuickLog(input: QuickInput, existing: QuickExisting): QuickPlan {
  if (input.companyId && input.contactId) {
    return { ok: true, company: { id: input.companyId }, contact: { id: input.contactId }, reused: [] };
  }
  const companyName = input.companyName.trim();
  if (!input.companyId && !companyName) return { ok: false, field: "company", error: "Type the company you called." };

  const match = existing.contacts[0];
  if (!input.contactId && match) {
    return { ok: true, company: { id: match.company_id }, contact: { id: match.id }, reused: ["contact"] };
  }

  const personName = input.personName.trim();
  if (!input.contactId && !personName) return { ok: false, field: "person", error: "Type who you spoke to (or Reception)." };

  const reused: ("company" | "contact")[] = [];
  let company: { id: string } | { create: string };
  if (input.companyId) company = { id: input.companyId };
  else if (existing.companies[0]) {
    company = { id: existing.companies[0].id };
    reused.push("company");
  } else company = { create: companyName };

  const contact = input.contactId
    ? { id: input.contactId }
    : { create: { name: personName, phone: input.phone?.trim() || null, email: input.email?.trim() || null } };
  return { ok: true, company, contact, reused };
}
