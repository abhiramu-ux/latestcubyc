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
