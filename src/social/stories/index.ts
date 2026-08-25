export type {
  RunStoryCard,
  RunStoryKind,
  RunStoryCharacter,
  RunStoryEconomicValue,
  RunStoryPresentation,
  RunStoryShareMeta,
  RunStoryStoreV1,
} from "./types";

export {
  RUN_STORY_KINDS,
  RUN_STORY_STORE_KEY,
  RUN_STORY_STORE_SCHEMA_VERSION,
  MAX_RUN_STORY_CARDS,
} from "./types";

export { STORY_TEMPLATES, STORY_TEMPLATES_BY_PRIORITY, type StoryMatchContext } from "./templates";
export {
  tryGenerateRunStoryFromSaveDelta,
  tryGenerateRunStoryFromTimeline,
} from "./engine";
export {
  loadRunStoryStore,
  saveRunStory,
  getRunStoryById,
  getLatestUnopenedRunStory,
  markRunStoryOpened,
  markRunStoryShared,
  resetRunStoryStoreForTests,
} from "./store";
export { onRunStoryGenerated, emitRunStoryGenerated } from "./notify";
export { trackStoryGenerated, trackStoryOpened, trackStoryShared } from "./telemetry";
export { buildRunStoryCardBlob, shareRunStoryCard, runStoryPlainText } from "./renderer";
export { fillStorySlots } from "./slots";
