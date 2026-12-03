type OldCompany = {
  name: string; name_norm: string; category: string | null; deal_type: string | null; tier: string | null; stage: string;
  source: string | null; research: string | null; notes: string | null; decline_reason: string | null; retry_next_year: boolean;
};

/** The row a company becomes in a new season: same name and research, fresh stage, no amounts, no lead. */
export function carryCompany(c: OldCompany, seasonId: string, actorId: string) {
  return {
    season_id: seasonId,
    name: c.name,
    name_norm: c.name_norm,
    category: c.category,
    deal_type: c.deal_type ?? "Sponsorship",
    tier: null,
    stage: "Not contacted",
    lead_id: null,
    source: c.source,
    research: c.research,
    notes: c.notes,
    retry_next_year: c.retry_next_year,
    created_by: actorId,
    last_season: c.decline_reason ? `${c.stage} (${c.decline_reason})` : c.stage,
  };
}
