export type IslandId = string;
export type AreaId = string;
export type NpcId = string;
export type ItemId = string;
export type QuestId = string;
export type MinigameId = string;

export type DialogueNodeId = string;

/** A text field that supports per-profile variants. Plain string = same for all profiles. */
export type ProfileText = string | { explorer?: string; apprentice?: string; strategist?: string };

/** A numeric field that supports per-profile variants. Plain number = same for all profiles. */
export type ProfileNumber = number | { explorer?: number; apprentice?: number; strategist?: number };

export type AnalyticsEventName =
  | "session_started"
  | "session_ended"
  | "screen_enter"
  | "screen_exit"
  | "tutorial_started"
  | "tutorial_completed"
  | "tutorial_step"
  | "ftue_step_started"
  | "ftue_step_completed"
  | "ftue_step_retry"
  | "ftue_abandoned"
  | "ftue_skipped"
  | "ftue_completed"
  | "core_loop_first_success"
  | "quest_started"
  | "quest_completed"
  | "quest_failed_attempt"
  | "minigame_started"
  | "minigame_completed"
  | "minigame_retry"
  | "fail_reason"
  | "dialogue_started"
  | "dialogue_choice"
  | "item_collected"
  | "area_entered"
  | "island_entered"
  | "islands_exit"
  | "difficulty_changed"
  | "settings_changed"
  | "character_saved"
  | "onboarding_completed"
  | "hint_escalated"
  | "harbor_purchase"
  /** Signature spine beats — misunderstanding / fun dropoff instrumentation */
  | "core_loop_beat"
  | "concept_transfer"
  | "soft_beat_armed"
  | "take_foreshadow"
  | "player_onboarding_mode"
  /** Privacy-conscious FTUE telemetry — see docs/ftue/FTUE_TELEMETRY.md */
  | "ftue_started"
  | "first_control_received"
  | "first_meaningful_action"
  | "decision_presented"
  | "decision_committed"
  | "consequence_displayed"
  | "concept_introduced"
  | "concept_practiced"
  | "hint_offered"
  | "hint_requested"
  | "hint_used"
  | "failure_occurred"
  | "retry_started"
  | "retry_successful"
  | "transfer_started"
  | "transfer_success"
  | "transfer_failure"
  | "guidance_reduced"
  | "autonomy_unlocked"
  | "tutorial_skipped"
  /** Emergent story candidate — validated only with human recall (ANECDOTE_SYSTEM.md) */
  | "anecdote_emerged"
  | "tutorial_replayed"
  | "freeplay_entered"
  | "return_session"
  | "scenario_builder_started"
  | "scenario_builder_step"
  | "scenario_builder_playtest"
  | "scenario_builder_completed"
  | "scenario_validation_run"
  | "scenario_submitted_for_review"
  | "scenario_published_manual"
  | "scenario_rejected"
  | "scenario_archived"
  | "commons_impression"
  | "commons_open"
  | "commons_play_start"
  | "commons_play_complete"
  | "commons_replay"
  | "commons_remix"
  | "commons_save"
  | "commons_share"
  | "commons_reaction"
  /** Educational Satisfaction — docs/design/EDUCATIONAL_SATISFACTION.md */
  | "decision_comprehension_confirmed"
  | "causal_link_acknowledged"
  | "alternate_strategy_attempted"
  | "strategy_variant_selected"
  | "decision_changed"
  | "decision_time"
  | "voluntary_scenario_return"
  | "reasoning_explained"
  | "strategy_improvement_discovered";

export type AnalyticsEvent = {
  id: string;
  ts: string;
  name: AnalyticsEventName;
  payload?: Record<string, unknown>;
};

export type DialogueChoice = {
  id: string;
  text: ProfileText;
  nextNodeId?: DialogueNodeId;
  effects?: DialogueEffect[];
  requiresItems?: ItemId[];
};

export type DialogueNode = {
  id: DialogueNodeId;
  speaker: string;
  text: ProfileText;
  choices?: DialogueChoice[];
  end?: boolean;
};

export type DialogueGraph = {
  id: string;
  startNodeId: DialogueNodeId;
  nodes: DialogueNode[];
};

export type DialogueEffect =
  | { type: "startQuest"; questId: QuestId }
  | { type: "completeQuest"; questId: QuestId }
  | { type: "giveItem"; itemId: ItemId }
  | { type: "startMinigame"; minigameId: MinigameId }
  | {
      type: "setIrreversible";
      /** Stable key — once set, cannot be overwritten */
      key: string;
      choiceId: string;
      label: string;
    }
  | {
      type: "addScar";
      id: string;
      label: string;
      kind?: import("./worldMemory").HarborScarKind;
      /** saver | spender | risk — bumps Voyager stance */
      stance?: import("./worldMemory").StanceAxis;
      stanceDelta?: number;
    };

export type IslandItem = {
  id: ItemId;
  name: string;
  description: string;
  icon: string;
  location: { areaId: AreaId };
  tagline?: string;
  homage?: string;
};

export type IslandNpc = {
  id: NpcId;
  name: string;
  icon: string;
  areaId: AreaId;
  dialogueGraphId: string;
  /** Optional money-culture wink shown under the name */
  tagline?: string;
  /** Money Mascot body id from the world cast */
  mascotId?: string;
};

export type QuestObjective =
  | { type: "talkToNpc"; npcId: NpcId }
  | { type: "collectItem"; itemId: ItemId }
  | { type: "completeMinigame"; minigameId: MinigameId; scoreThreshold?: ProfileNumber };

/** Main = Story Circle / campaign spine. Side = optional open-world digression. */
export type QuestTrack = "main" | "side";

export type IslandQuest = {
  id: QuestId;
  title: ProfileText;
  description: ProfileText;
  hint?: ProfileText;
  /** Defaults to "main" when omitted (chapter Story Circle). */
  track?: QuestTrack;
  objectives: QuestObjective[];
  rewards?: { coins?: number; xp?: number; items?: ItemId[] };
};

export type IslandArea = {
  id: AreaId;
  name: string;
  description: string;
  icon: string;
  connections?: AreaId[];
  requiredItems?: ItemId[];
};

export type MinigameModuleRef = {
  /** Registry key, e.g. "EarnSpend", "EnvelopeBudget" */
  id: string;
  /** JSON-serialisable config passed to module.init() */
  config: Record<string, unknown>;
};

export type IslandMinigame = {
  id: MinigameId;
  name: string;
  description: string;
  icon: string;
  componentId: string;
  areaId?: AreaId;
  /** Mechanic modules that compose this minigame's logic */
  modules?: MinigameModuleRef[];
  /** Platform catalog metadata */
  genre?: string;
  complexity?: "easy" | "medium" | "hard";
  visualShell?: string;
  estimatedMinutes?: number;
  /** Short pop-culture wink line (safe homage, not a trademarked title) */
  homage?: string;
};

export type ContentProvenance = {
  learning_objectives: string[];
  mechanics_used: string[];
  originality_notes: string;
  forbidden_references: string[];
};

export type IslandDefinition = {
  id: IslandId;
  name: string;
  description: string;
  icon: string;
  /** Override visual theme preset (defaults to island id) */
  themeId?: string;
  requiredItems?: ItemId[];
  provenance?: ContentProvenance;
  areas: IslandArea[];
  npcs: IslandNpc[];
  items: IslandItem[];
  quests: IslandQuest[];
  dialogues: DialogueGraph[];
  minigames?: IslandMinigame[];
};

export type MinigameProps = {
  minigameId: MinigameId;
  island: IslandDefinition;
  save: IslandSaveV1;
  difficulty: "easy" | "normal" | "hard";
  learningProfile: import("./learningProfile").LearningProfileId;
  onComplete: (success: boolean, score?: number, timeline?: import("./decisionTimeline").DecisionTimeline) => void;
  onClose: () => void;
};

export type IslandsContent = {
  version: string;
  islands: IslandDefinition[];
};

export type QuestStatus = {
  started: boolean;
  completed: boolean;
  completedObjectives: string[];
  startedAt?: string;
  completedAt?: string;
};

/** A resolved scenario event stored for replay/audit. */
export type SavedEvent = {
  eventId: string;
  deckId: string;
  choiceIndex: number;
  timestamp: string;
};

export type IslandSaveV1 = {
  version: "1";
  updatedAt: string;
  currentIslandId?: IslandId;
  currentAreaId?: AreaId;
  inventory: ItemId[];
  questStatus: Record<QuestId, QuestStatus>;
  completedMinigames: MinigameId[];
  discovered: {
    npcs: NpcId[];
    items: ItemId[];
    areas: AreaId[];
    islands: IslandId[];
  };
  /** Last N resolved scenario events for replay/audit */
  eventHistory?: SavedEvent[];
  /** RPG soft-skill stats (Resilience, Discipline, Foresight) */
  skillStats?: import("./skillStats").SkillStatsState;
  /** Dynamic economy macro-phase state (Boom/Normal/Recession) */
  economyState?: import("./economy").EconomyState;
  /** Player's home-island avatar/character */
  character?: import("./character").CapitalCharacter;
  /** Whether the first-run world onboarding has been completed */
  onboardingComplete?: boolean;
  /** Ashore FTUE-7 outcome — skips Harbor chart when complete */
  ashoreTeachDone?: "complete" | "skipped";
  /** Same-day scar: next Harbor session should run day-2 echo cinema */
  pendingScarSessionEcho?: boolean;
  /** Voyager Ledger — Cashflow-style income/expenses/holdings */
  voyagerLedger?: import("./voyagerLedger").VoyagerLedger;
  /** Harbor Haven purchases — carpet polish, plaza passes, owned pets */
  harborShop?: import("./harborShop").HarborShopState;
  /**
   * Castle Grounds guided first hour (Story Bible).
   * Soft coach after carpet boot — one verb at a time.
   */
  hubGuidedIntro?: import("./story/storyBible").HubGuidedIntroState;
  /**
   * Harbor Return/Change — set when a chapter quest completes; celebrated on hub.
   */
  harborHomecoming?: {
    pending?: boolean;
    celebrated?: boolean;
    /** True after Piggy's welcome-back Talk Battle for this homecoming */
    piggyTalked?: boolean;
    /** Soft HUD — walk + Piggy only until welcome Talk Battle ends */
    quietPending?: boolean;
    chapterIslandId?: string;
    questId?: string;
    message?: string;
  };
  /** After an irreversible Take on an island — soft HUD until travel/hub */
  chapterQuietPending?: boolean;
  /** One-shot Harbor "money is alive" plaza spectacle when scars grow */
  scarSpectacle?: {
    shownForCount: number;
    lastShownAt?: string;
  };
  /** Permanent plaza marks from Studio publishes (identity > grind) */
  harborStudioMarks?: {
    levelId: string;
    title: string;
    author: string;
    stampedAt: string;
  }[];
  /** Celebrated Piggy homecomings — relationship arc depth */
  piggyBondHomecomings?: number;
  /** Permanent Harbor memory of chapter choices (plaques, tones, props) */
  harborScars?: import("./worldMemory").HarborScar[];
  /** Locked-forever decisions keyed by decision id */
  irreversibleChoices?: Record<string, import("./worldMemory").IrreversibleChoiceRecord>;
  /** Passed transfer scenarios — rule proof in new context (see transferTasks.ts) */
  conceptTransferPasses?: Record<
    string,
    {
      passedAt: string;
      attempts: number;
      durationMs?: number;
      strategy?: string;
    }
  >;
  /**
   * Progressive disclosure — money-concept phases (LOCKED…MASTERED).
   * See docs/ftue/PROGRESSIVE_DISCLOSURE_DESIGN.md · conceptProgression/
   */
  conceptProgress?: import("./conceptProgression").ConceptProgressState;
  /**
   * Player onboarding mode persistence — separate from concept mastery.
   * See docs/ftue/PLAYER_ONBOARDING.md · playerOnboarding/
   */
  playerOnboarding?: import("./playerOnboarding").PlayerOnboardingState;
  /** Soft personality axes derived from money choices */
  stance?: import("./worldMemory").VoyagerStance;
  /** Per-NPC talk memory for greeting branches */
  npcMemory?: Record<string, import("./worldMemory").NpcMemoryEntry>;
  /** Daily Harbor ritual + weekly archipelago challenge */
  harborRitual?: import("./harborRitual").HarborRitualState;
  /**
   * Fortune Archipelago party state per island:
   * position, Board Stars, Fortune Capsules, rival captains, session turns.
   */
  partyBoard?: Record<
    IslandId,
    {
      position: number;
      turnsPlayed: number;
      /** Board Stars earned on this island (party score — not Freedom Seal) */
      stars: number;
      items?: import("./partyItems").PartyItemId[];
      buffs?: {
        doubleCoinsNext?: boolean;
        shielded?: boolean;
        bailoutReady?: boolean;
      };
      rivals?: import("./partyRivals").RivalBoardState[];
      turnsRemaining?: number;
    }
  >;
};
