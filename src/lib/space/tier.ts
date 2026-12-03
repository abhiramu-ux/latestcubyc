/** How much galaxy a device gets. "static" means no WebGL at all: the still starfield. */
export type Tier = "high" | "low" | "static";

export const PARTICLES: Record<Tier, number> = { high: 6000, low: 2500, static: 0 };

export function pickTier(env: { webgl: boolean; reducedMotion: boolean; saveData: boolean; width: number; cores?: number }): Tier {
  if (!env.webgl || env.reducedMotion || env.saveData) return "static";
  if (env.width < 768 || (env.cores ?? 8) <= 4) return "low";
  return "high";
}
