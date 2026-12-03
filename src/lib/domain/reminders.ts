import type { Outcome, Settings } from "../types";
import { addDays } from "./ist";

export function nextFollowUp(
  outcome: Outcome,
  day: string,
  settings: Pick<Settings, "proposal_gap_days" | "retry_days">,
  pickedDate?: string | null,
): string | null {
  switch (outcome.reminder) {
    case "none":
      return null;
    case "next_day":
      return addDays(day, settings.retry_days);
    case "proposal_gap":
      return pickedDate || addDays(day, settings.proposal_gap_days);
    case "pick_date":
      return pickedDate || addDays(day, settings.retry_days);
    case "optional_date":
      return pickedDate || null;
  }
}

/**
 * The reminder actually saved for a call: the member's own choice when they made one
 * ("none" clears it; a past date is ignored), otherwise the outcome's automatic rule.
 */
export function followUpFor(
  outcome: Outcome,
  day: string,
  settings: Pick<Settings, "proposal_gap_days" | "retry_days">,
  pickedDate: string | null,
  chosen: string | null,
): string | null {
  if (chosen === "none") return null;
  if (chosen && /^\d{4}-\d{2}-\d{2}$/.test(chosen) && chosen >= day) return chosen;
  return nextFollowUp(outcome, day, settings, pickedDate);
}
