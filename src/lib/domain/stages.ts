import type { Outcome, Stage } from "../types";

export function stageIndex(name: string, stages: Stage[]): number {
  return stages.find((s) => s.name === name)?.position ?? -1;
}

export function stageKind(name: string, stages: Stage[]) {
  return stages.find((s) => s.name === name)?.kind ?? "open";
}

/**
 * The company's stage after a logged outcome. Automatic moves only go forward.
 * A decline always applies, except over a signed deal. Getting back revives a dead company.
 */
export function applyOutcome(current: string, outcome: Outcome, stages: Stage[]): string {
  const target = outcome.target_stage;
  if (!target || target === current) return current;
  const cur = stageKind(current, stages);
  const tgt = stageKind(target, stages);
  if (tgt === "dead") return cur === "closed" ? current : target;
  if (cur === "dead") return target;
  return stageIndex(target, stages) > stageIndex(current, stages) ? target : current;
}
