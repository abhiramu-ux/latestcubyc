import { z } from "zod";

const money = z.preprocess((v) => (typeof v === "string" ? Number(v.replace(/[,\s₹]/g, "")) : v), z.number().int().min(0, "Amounts can't be negative."));
const int = (min: number, max: number, msg: string) => z.coerce.number().int().min(min, msg).max(max, msg);
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date.");

/** The admin "Targets and reminders" form, as the settings row stores it. */
export const settingsSchema = z
  .object({
    goal: money,
    weekly_target: money,
    weekly_min_cash: money,
    min_cash_share: z.coerce.number().min(0).max(100).transform((n) => n / 100),
    campaign_start: day,
    campaign_weeks: int(1, 52, "Campaign weeks must be between 1 and 52."),
    fest_start: day,
    fest_end: day,
    proposal_gap_days: int(1, 30, "Follow up a proposal after 1 to 30 days."),
    retry_days: int(1, 14, "Retry a missed call after 1 to 14 days."),
    stale_warn_days: int(1, 60, "Warn about a quiet contact after 1 to 60 days."),
    stale_release_days: int(1, 30, "Release a quiet contact 1 to 30 days after the warning."),
    digest_enabled: z.preprocess((v) => v === "on" || v === true || v === "true", z.boolean()),
    digest_hour: int(0, 23, "Pick an hour from 0 to 23."),
    brochure_link: z.string().trim().max(500).optional().transform((s) => s || null),
  })
  .refine((v) => v.fest_end >= v.fest_start, { message: "The fest can't end before it starts.", path: ["fest_end"] });

export type SettingsInput = z.infer<typeof settingsSchema>;
