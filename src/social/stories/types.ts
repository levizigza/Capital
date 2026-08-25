/**
 * Shareable Run Story Cards — compact narrative objects after meaningful economic beats.
 * Data-driven templates fill these fields; UI reads the card only.
 */

import type { MoneyOrganId } from "@/islands/moneyOrgans";

export const RUN_STORY_KINDS = [
  "paid_off_business_loan",
  "lost_job",
  "bought_first_home",
  "business_failed",
  "survived_unexpected_expense",
  "chose_renting_over_buying",
  "recovered_from_bankruptcy",
  "rejected_risky_investment",
  "grew_company",
  "helped_character_financially",
] as const;

export type RunStoryKind = (typeof RUN_STORY_KINDS)[number];

export type RunStoryEconomicValue = {
  key: string;
  label: string;
  value: number | string;
  unit?: string;
};

export type RunStoryCharacter = {
  id: string;
  name: string;
  role: "player" | "npc" | "rival" | "companion" | "witness" | "system";
};

/** Spoiler-safe copy — teaser hides outcome until the card is opened. */
export type RunStoryPresentation = {
  headline: string;
  teaser: string;
  revealTitle: string;
  kidLine: string;
};

export type RunStoryShareMeta = {
  title: string;
  description: string;
  textBlurb: string;
  organId?: MoneyOrganId;
};

export type RunStoryCard = {
  id: string;
  templateId: string;
  kind: RunStoryKind;
  runId: string;
  decisionId: string;
  event: string;
  context: string;
  playerDecision: string;
  immediateConsequence: string;
  longTermConsequence?: string;
  affectedCharacters: RunStoryCharacter[];
  economicValues: RunStoryEconomicValue[];
  presentation: RunStoryPresentation;
  share: RunStoryShareMeta;
  createdAt: string;
  openedAt?: string;
  sharedAt?: string;
  socialRunId?: string;
  socialDecisionId?: string;
};

export type RunStoryStoreV1 = {
  schemaVersion: 1;
  updatedAt: string;
  cards: RunStoryCard[];
  /** Dedupe keys — templateId + trigger fingerprint */
  generatedKeys: string[];
};

export const RUN_STORY_STORE_KEY = "capital_run_stories_v1";
export const RUN_STORY_STORE_SCHEMA_VERSION = 1 as const;
export const MAX_RUN_STORY_CARDS = 40;
