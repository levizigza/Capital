/**
 * Community seed loop — shareable decisions and alternate lives.
 * Phase 0: Decision → Share → Reaction → Alternate Timeline → Challenge.
 * NOT chat, guilds, or creator economy. See docs/design/COMMUNITY_SEED_LOOP.md
 */

import type { MoneyOrganId } from "../moneyOrgans";
import type { FamilyWitnessReaction } from "../familyRoom";

export const COMMUNITY_SEED_STORE_KEY = "capital_community_seed_v1";

export type SpineTakeKey =
  | "cove_save_vs_spend"
  | "paycheck_protect_vs_spend"
  | "credit_borrow_vs_wait";

export type TakeOption = {
  id: string;
  label: string;
  footprint: string;
  consequence: string;
};

export type TakeDefinition = {
  takeKey: SpineTakeKey;
  prompt: string;
  /** Capital-native social question on the share artifact. */
  socialPrompt: string;
  options: TakeOption[];
};

/** Structured decision at share moment — links scar to spine Take. */
export type DecisionArtifact = {
  artifactId: string;
  scarId: string;
  scarLabel: string;
  islandId: string;
  organId: MoneyOrganId;
  takeKey: SpineTakeKey;
  chosenChoiceId: string;
  chosenLabel: string;
  chosenFootprint: string;
  alternatives: TakeOption[];
  createdAt: string;
};

export type CommunityWitnessRecord = {
  id: string;
  artifactId: string;
  scarId: string;
  takeKey: SpineTakeKey;
  witnessName: string;
  reaction: FamilyWitnessReaction;
  /** When witness picks an alternate path after reacting. */
  alternateChoiceId?: string;
  alternateLabel?: string;
  at: string;
};

export type AlternateTimelineAttempt = {
  id: string;
  artifactId: string;
  takeKey: SpineTakeKey;
  actorName: string;
  chosenChoiceId: string;
  alternateChoiceId: string;
  at: string;
};

export type TakeChallengeRecord = {
  id: string;
  artifactId: string;
  takeKey: SpineTakeKey;
  scarLabel: string;
  chosenChoiceId: string;
  authorName: string;
  at: string;
};

export type CommunitySeedStore = {
  schemaVersion: 1;
  updatedAt: string;
  artifacts: DecisionArtifact[];
  witnesses: CommunityWitnessRecord[];
  alternateAttempts: AlternateTimelineAttempt[];
  takeChallenges: TakeChallengeRecord[];
};

export type AlternateComparison = {
  chosen: TakeOption;
  alternate: TakeOption;
  headline: string;
  detail: string;
};
