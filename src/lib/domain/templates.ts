export type TemplateVars = Partial<Record<
  "contact_first_name" | "company" | "member_name" | "member_phone" | "tier" | "quote" | "brochure_link",
  string | null
>>;

/** Fill {placeholders}; unknown or empty ones stay as {x} so the sender sees what is missing. */
export function fillTemplate(body: string, vars: TemplateVars): string {
  return body.replace(/\{(\w+)\}/g, (m, k: string) => {
    const v = (vars as Record<string, string | null | undefined>)[k];
    return v ? v : m;
  });
}

export const PLACEHOLDERS = ["contact_first_name", "company", "member_name", "member_phone", "tier", "quote", "brochure_link"] as const;

export function firstName(full: string): string {
  const parts = full.trim().split(/\s+/).filter((p) => !/^(mr|mrs|ms|dr|prof|shri|smt)\.?$/i.test(p));
  return parts[0] ?? "";
}
