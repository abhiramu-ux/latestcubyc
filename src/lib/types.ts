export type Role = "admin" | "member" | "faculty";

export type Profile = {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  role: Role;
  role_group: string | null;
  active: boolean;
  digest_opt_in: boolean;
};

export type Settings = {
  current_season_id: string;
  goal: number;
  weekly_target: number;
  weekly_min_cash: number;
  min_cash_share: number;
  campaign_start: string;
  campaign_weeks: number;
  fest_start: string;
  fest_end: string;
  pipeline_min: number;
  pipeline_max: number;
  proposal_gap_days: number;
  retry_days: number;
  stale_warn_days: number;
  stale_release_days: number;
  digest_hour: number;
  digest_enabled: boolean;
  brochure_link: string | null;
};

export type StageKind = "open" | "closed" | "dead";
export type Stage = { name: string; position: number; kind: StageKind };

export type ReminderRule = "none" | "next_day" | "proposal_gap" | "pick_date" | "optional_date";
export type Outcome = {
  key: string;
  label: string;
  target_stage: string | null;
  reminder: ReminderRule;
  needs_amount: boolean;
  needs_reason: boolean;
  position: number;
  active?: boolean;
};

export type Tier = {
  id: string;
  name: string;
  deal_type: string;
  brochure_price: number | null;
  slots: number | null;
  default_deliverables: string[];
  position: number;
  active: boolean;
};

export type Category = {
  id: string;
  name: string;
  exclusive: boolean;
  do_not_pitch: boolean;
  position: number;
  active: boolean;
};

export type Company = {
  id: string;
  season_id: string;
  name: string;
  name_norm: string;
  category: string | null;
  deal_type: string;
  tier: string | null;
  stage: string;
  lead_id: string | null;
  source: string | null;
  quoted_cash: number;
  quoted_inkind: number;
  agreed_cash: number;
  agreed_inkind: number;
  signed_on: string | null;
  invoice_on: string | null;
  cash_received: number;
  tds: number;
  paid_on: string | null;
  decline_reason: string | null;
  retry_next_year: boolean;
  approval: "none" | "needed" | "approved";
  research: Record<string, unknown>;
  notes: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
};

export type Contact = {
  id: string;
  company_id: string;
  name: string;
  title: string | null;
  level: string | null;
  linkedin: string | null;
  email: string | null;
  phone: string | null;
  claimed_by: string | null;
  claimed_at: string | null;
  next_follow_up: string | null;
  last_activity_at: string | null;
  stale_warned_at: string | null;
  created_at: string;
};

export type InteractionKind = "call" | "email" | "whatsapp" | "meeting" | "note";
export type Interaction = {
  id: string;
  season_id: string;
  company_id: string;
  contact_id: string | null;
  member_id: string;
  kind: InteractionKind;
  outcome_key: string | null;
  notes: string | null;
  stage_after: string | null;
  follow_up_on: string | null;
  happened_on: string;
  edited_at: string | null;
  created_at: string;
};

export type DailyReport = {
  id: string;
  member_id: string;
  day: string;
  emails_sent: number;
  followups_sent: number;
  replies: number;
  meetings: number;
  discuss_cash: number;
  discuss_inkind: number;
  highlights: string | null;
};
