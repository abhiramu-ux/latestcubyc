/** The orbit: stage groups as rings around the ₹1 crore core, closer means closer to paid. */

export type StageGroup = "out" | "reply" | "deal" | "won" | "lost" | "cold";

const GROUP: Record<string, StageGroup> = {
  "Not contacted": "out",
  "Email sent": "out",
  "Follow-up 1": "out",
  "Follow-up 2": "out",
  "Follow-up 3": "out",
  Replied: "reply",
  "Call or meeting scheduled": "reply",
  "Proposal sent": "deal",
  Negotiation: "deal",
  "Verbally agreed": "won",
  "Agreement signed": "won",
  "Payment received": "won",
  Declined: "lost",
  Cold: "cold",
};

export function orbitFor(stage: string): StageGroup {
  return GROUP[stage] ?? "out";
}

export const STAGE_HUE: Record<StageGroup, string> = {
  out: "var(--stage-out)",
  reply: "var(--stage-reply)",
  deal: "var(--stage-deal)",
  won: "var(--stage-won)",
  lost: "var(--stage-lost)",
  cold: "var(--stage-out)",
};

/** FNV-1a over the id, mapped to one turn: a company keeps its place on the ring between visits. */
export function angleFor(id: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return (h / 0x100000000) * Math.PI * 2;
}

const RINGS: StageGroup[] = ["out", "reply", "deal", "won"];

export type OrbitDot = { id: string; x: number; y: number; r: number; group: StageGroup };

export function layoutOrbit(
  companies: { id: string; stage: string; amount: number }[],
  size: number,
): { rings: { group: StageGroup; r: number }[]; dots: OrbitDot[] } {
  const c = size / 2;
  const outer = 0.46 * size;
  const inner = 0.16 * size;
  const step = (outer - inner) / (RINGS.length - 1);
  const rings = RINGS.map((group, i) => ({ group, r: outer - i * step }));
  const radius = new Map(rings.map((r) => [r.group, r.r]));
  const dots: OrbitDot[] = [];
  for (const co of companies) {
    const group = orbitFor(co.stage);
    const rr = radius.get(group);
    if (rr === undefined) continue;
    const a = angleFor(co.id);
    dots.push({ id: co.id, group, x: c + Math.cos(a) * rr, y: c + Math.sin(a) * rr, r: 2.5 + Math.min(4, Math.max(0, co.amount) / 5_00_000) });
  }
  return { rings, dots };
}
