import { beforeEach, describe, expect, it, vi } from "vitest";

import type { IslandSaveV1 } from "@/islands/types";
import {
  buildDecisionArtifact,
  compareAlternatePath,
  recordAlternateAttempt,
  recordCommunityWitness,
  saveDecisionArtifact,
} from "@/islands/community";
import { COVE_TAKE_KEY } from "@/islands/spineTakeFootprints";

vi.mock("@/islands/analytics", () => ({
  analytics: { track: vi.fn().mockResolvedValue(undefined) },
}));

function setupStorage() {
  const store = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => store.set(key, value),
    removeItem: (key: string) => store.delete(key),
    clear: () => store.clear(),
  });
}

function coveSave(): IslandSaveV1 {
  return {
    version: "1",
    character: { name: "Alex", body: "default", hair: "default", outfit: "default" },
    irreversibleChoices: {
      [COVE_TAKE_KEY]: {
        choiceId: "save",
        label: "Jar before treat",
        islandId: "coincraft_cove",
        at: new Date().toISOString(),
      },
    },
    harborScars: [
      {
        id: "cove_saver_plaque",
        islandId: "coincraft_cove",
        choiceId: "save",
        label: "Jar before treat",
        kind: "plaque",
        createdAt: new Date().toISOString(),
      },
    ],
  } as IslandSaveV1;
}

describe("Community seed loop", () => {
  beforeEach(() => {
    setupStorage();
  });

  it("builds a decision artifact from scar + irreversible choice", () => {
    const save = coveSave();
    const scar = save.harborScars![0]!;
    const artifact = buildDecisionArtifact(save, scar);
    expect(artifact).not.toBeNull();
    expect(artifact!.takeKey).toBe(COVE_TAKE_KEY);
    expect(artifact!.chosenChoiceId).toBe("save");
    expect(artifact!.alternatives).toHaveLength(1);
    expect(artifact!.alternatives[0]!.id).toBe("spend");
  });

  it("compares alternate timeline paths", () => {
    const save = coveSave();
    const artifact = buildDecisionArtifact(save, save.harborScars![0]!)!;
    const cmp = compareAlternatePath(artifact, "spend");
    expect(cmp?.headline).toContain("Jar before treat");
    expect(cmp?.headline).toContain("Treat now");
  });

  it("persists witness and alternate attempts locally", () => {
    const save = coveSave();
    const artifact = buildDecisionArtifact(save, save.harborScars![0]!)!;
    saveDecisionArtifact(artifact);
    recordCommunityWitness({
      artifactId: artifact.artifactId,
      scarId: artifact.scarId,
      takeKey: artifact.takeKey,
      witnessName: "Parent",
      reaction: "caution",
    });
    recordAlternateAttempt({
      artifactId: artifact.artifactId,
      takeKey: artifact.takeKey,
      actorName: "Parent",
      chosenChoiceId: "save",
      alternateChoiceId: "spend",
    });
    expect(localStorage.getItem("capital_community_seed_v1")).toContain("Parent");
  });
});
