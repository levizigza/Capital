// Capital's island worlds are the default experience.
// They stay on unless explicitly disabled with VITE_ISLANDS=0.
export const ISLANDS_ENABLED = import.meta.env.VITE_ISLANDS !== "0";

// When true (the default), Capital boots straight into the island launcher
// instead of the legacy mode-selection screen. Set VITE_DEFAULT_MODE to
// "select" to restore the old chooser.
export const ISLANDS_DEFAULT = ISLANDS_ENABLED && import.meta.env.VITE_DEFAULT_MODE !== "select";

/** SRE kill switches — see docs/sre/runbook.md */
export {
  isKilled,
  setKillSwitch,
  allKillSwitchStates,
  type KillSwitchId,
} from "@/sre/flags";

/** Capital Scenario Builder — guided economic scenarios — see docs/architecture/SCENARIO_BUILDER.md */
export { scenarioBuilderEnabled } from "@/scenarioBuilder";

/** Capital Commons — transparent scenario discovery — see docs/architecture/CAPITAL_COMMONS.md */
export { capitalCommonsEnabled } from "@/commons";

/** Capital Circles — private small groups — see docs/architecture/CAPITAL_CIRCLES.md */
export { capitalCirclesEnabled } from "@/circles";
