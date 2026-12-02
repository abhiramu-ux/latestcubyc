import type { Category, Settings, Stage, Tier } from "../types";
import { stageIndex, stageKind } from "./stages";

type Co = { id: string; name: string; stage: string; tier: string | null; category: string | null };
export type Clash = { kind: "slot_full" | "category_taken"; other: string };

/** A tier slot counts as taken from "Proposal sent" onward, while the company is still in play or signed. */
function holdsSlot(c: Co, stages: Stage[]) {
  return stageKind(c.stage, stages) !== "dead" && stageIndex(c.stage, stages) >= stageIndex("Proposal sent", stages);
}

export function checkClash(company: Co, all: Co[], tiers: Tier[], categories: Category[], stages: Stage[]): Clash[] {
  const out: Clash[] = [];
  const others = all.filter((c) => c.id !== company.id);
  const tier = tiers.find((t) => t.name === company.tier);
  if (tier?.slots) {
    const holders = others.filter((c) => c.tier === tier.name && holdsSlot(c, stages));
    if (holders.length >= tier.slots) out.push({ kind: "slot_full", other: holders.map((h) => h.name).join(", ") });
  }
  const cat = categories.find((c) => c.name === company.category);
  if (cat?.exclusive) {
    const signed = others.find((c) => c.category === cat.name && stageKind(c.stage, stages) === "closed");
    if (signed) out.push({ kind: "category_taken", other: signed.name });
  }
  return out;
}

/** Returns the matching keyword or category name when the company falls under Plan pt 12, else null. */
export function checkDoNotPitch(name: string, category: string | null, keywords: string[], categories: Category[]): string | null {
  const cat = categories.find((c) => c.name === category);
  if (cat?.do_not_pitch) return cat.name;
  const n = ` ${name.toLowerCase().replace(/[^a-z0-9]+/g, " ")} `;
  for (const k of keywords) {
    const kk = ` ${k.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim()} `;
    if (kk.trim() && n.includes(kk)) return k;
  }
  return null;
}

export function needsApproval(
  c: { agreed_cash: number; agreed_inkind: number; deal_type: string },
  tier: Tier | undefined,
  settings: Pick<Settings, "min_cash_share">,
): boolean {
  if (c.deal_type === "General Partner") return false;
  const total = c.agreed_cash + c.agreed_inkind;
  if (total <= 0) return false;
  if (c.agreed_cash / total < Number(settings.min_cash_share)) return true;
  if (tier?.brochure_price && total < tier.brochure_price) return true;
  return false;
}
