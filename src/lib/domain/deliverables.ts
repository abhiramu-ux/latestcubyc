export function deliverablesToSeed(existingCount: number, defaults: string[], companyId: string) {
  if (existingCount > 0) return [];
  return defaults.map((item) => ({ company_id: companyId, item }));
}
