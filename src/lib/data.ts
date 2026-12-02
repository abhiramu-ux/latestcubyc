import "server-only";
import { cache } from "react";
import { createClient } from "./supabase/server";
import type { Category, Outcome, Profile, Settings, Stage, Tier } from "./types";

export const getSettings = cache(async (): Promise<Settings> => {
  const db = await createClient();
  const { data, error } = await db.from("settings").select("*").eq("id", 1).single();
  if (error) throw error;
  return data as Settings;
});

export const getLists = cache(async () => {
  const db = await createClient();
  const [stages, outcomes, tiers, categories, dealTypes, reasons, sources, keywords] = await Promise.all([
    db.from("stages").select("name,position,kind").order("position"),
    db.from("outcomes").select("*").eq("active", true).order("position"),
    db.from("tiers").select("*").order("position"),
    db.from("categories").select("*").order("position"),
    db.from("deal_types").select("name").eq("active", true).order("position"),
    db.from("decline_reasons").select("name").eq("active", true).order("position"),
    db.from("lead_sources").select("name").eq("active", true).order("position"),
    db.from("do_not_pitch_keywords").select("keyword"),
  ]);
  return {
    stages: (stages.data ?? []) as Stage[],
    outcomes: (outcomes.data ?? []) as Outcome[],
    tiers: (tiers.data ?? []) as Tier[],
    categories: (categories.data ?? []) as Category[],
    dealTypes: (dealTypes.data ?? []).map((r) => r.name as string),
    declineReasons: (reasons.data ?? []).map((r) => r.name as string),
    leadSources: (sources.data ?? []).map((r) => r.name as string),
    keywords: (keywords.data ?? []).map((r) => r.keyword as string),
  };
});

export const getPeople = cache(async (): Promise<Profile[]> => {
  const db = await createClient();
  const { data } = await db.from("profiles").select("*").order("full_name");
  return (data ?? []) as Profile[];
});
