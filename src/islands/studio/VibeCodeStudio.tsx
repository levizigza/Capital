import { useMemo, useState } from "react";
import { GameButton, GamePanel, GameTabs } from "@/game-ui";
import { remixModeEnabled } from "@/islands/featureFlags";
import { useInputAction } from "@/input";
import {
  PROMPT_TIPS_FOR_KIDS,
  VIBE_TEMPLATES,
  createStarterLevel,
  type VibeLevel,
} from "./levelSchema";
import {
  exportLevelJson,
  importLevelJson,
  loadCommunityLevels,
  saveCommunityLevel,
} from "./communityStorage";
import { VibeLevelPreview } from "./VibeLevelPreview";
import { RemixParameterPanel } from "./RemixParameterPanel";
import { RemixAttributionBanner } from "./RemixAttributionBanner";
import {
  DEFAULT_REMIX_PARAMETERS,
  STARTER_REMIX_SCENARIOS,
  buildRemixSourceFromLevel,
  ensureStarterRemixScenarios,
  getRemixRecordByLevelId,
  markScenarioApproved,
  modifyScenario,
  remixScenario,
  trackRemixCreated,
  trackRemixModified,
  type RemixParameters,
  type RemixScenarioRecord,
} from "@/social/remix";

export type VibeCodeStudioProps = {
  authorName: string;
  creatorId: string;
  onClose: () => void;
  onPublish?: (level: VibeLevel, record?: RemixScenarioRecord) => void;
};

type StudioTab = "guide" | "edit" | "preview" | "community" | "remix";

type RemixSession = {
  mode: "modify" | "remix";
  sourceLevel: VibeLevel;
  parameters: RemixParameters;
  record?: RemixScenarioRecord | null;
};

function applyPromptToLevel(level: VibeLevel, prompt: string): VibeLevel {
  const lower = prompt.toLowerCase();
  const next = { ...level };

  if (lower.includes("neon") || lower.includes("city")) {
    next.title = next.title || "Neon Signal Quiz";
    next.icon = "🌃";
  }
  if (lower.includes("beach") || lower.includes("harbor") || lower.includes("seaside")) {
    next.title = next.title || "Harbor Explorer";
    next.icon = "🏖️";
  }
  if (lower.includes("easy") || lower.includes("ages 7") || lower.includes("kid")) {
    next.tags = [...new Set([...next.tags, "easy", "kids"])];
  }
  if (lower.includes("hard") || lower.includes("teen")) {
    next.tags = [...new Set([...next.tags, "hard", "teens"])];
  }

  if (next.template === "quiz-signals" && lower.includes("credit")) {
    next.questions = [
      ...(next.questions ?? []),
      {
        prompt: "Using less than 30% of your credit limit is…",
        answer: "Good for your score",
        wrong: ["Bad for your score", "Illegal"],
      },
    ];
  }

  if (next.template === "budget-split" && (lower.includes("expense") || lower.includes("rent"))) {
    next.expenses = [
      { label: "Rent", amount: 900, bucket: "needs" },
      { label: "Phone bill", amount: 45, bucket: "needs" },
      { label: "Games", amount: 60, bucket: "wants" },
      { label: "Emergency savings", amount: 100, bucket: "savings" },
    ];
  }

  if (next.description.length < 20) {
    next.description = prompt.slice(0, 120);
  }

  return next;
}

function levelFromStarterRecord(starter: (typeof STARTER_REMIX_SCENARIOS)[number], author: string): VibeLevel {
  const level = createStarterLevel("budget-split", author);
  return {
    ...level,
    id: starter.levelId,
    title: starter.title,
    author: starter.ownerName,
    expenses: starter.parameters.selectedExpenses,
    tags: [...new Set([...level.tags, "approved", "starter"])],
  };
}

export function VibeCodeStudio({ authorName, creatorId, onClose, onPublish }: VibeCodeStudioProps) {
  const remixEnabled = remixModeEnabled();
  const [tab, setTab] = useState<StudioTab>("guide");
  const [templateId, setTemplateId] = useState<VibeLevel["template"]>("explorable-puzzle");
  const [level, setLevel] = useState<VibeLevel>(() =>
    createStarterLevel("explorable-puzzle", authorName),
  );
  const [jsonText, setJsonText] = useState(() => exportLevelJson(level));
  const [prompt, setPrompt] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [remixSession, setRemixSession] = useState<RemixSession | null>(null);
  const [activeRecord, setActiveRecord] = useState<RemixScenarioRecord | null>(null);

  const community = useMemo(() => loadCommunityLevels(), [status]);
  useMemo(() => {
    if (remixEnabled) ensureStarterRemixScenarios();
  }, [remixEnabled]);

  const requestClose = () => {
    if (dirty && !confirmLeave) {
      setConfirmLeave(true);
      return;
    }
    onClose();
  };

  useInputAction("cancel", requestClose);

  const syncJson = (next: VibeLevel, record?: RemixScenarioRecord | null) => {
    setLevel(next);
    setJsonText(exportLevelJson(next));
    setActiveRecord(record ?? getRemixRecordByLevelId(next.id));
    setDirty(true);
    setConfirmLeave(false);
  };

  const applyPrompt = () => {
    if (!prompt.trim()) return;
    const next = applyPromptToLevel(level, prompt.trim());
    syncJson(next, activeRecord);
    setStatus("Applied your prompt to the level JSON — check Preview!");
    setTab("preview");
  };

  const applyJson = () => {
    try {
      const parsed = importLevelJson(jsonText);
      setLevel(parsed);
      setActiveRecord(getRemixRecordByLevelId(parsed.id));
      setDirty(true);
      setStatus("JSON looks good!");
    } catch (e) {
      setStatus(`Fix JSON: ${e instanceof Error ? e.message : "invalid"}`);
    }
  };

  const publish = () => {
    saveCommunityLevel(level);
    markScenarioApproved(activeRecord?.scenarioId ?? level.id);
    onPublish?.(level, activeRecord ?? undefined);
    setDirty(false);
    setConfirmLeave(false);
    setStatus(`Published "${level.title}" to the community gallery!`);
  };

  const openRemixSession = (
    source: VibeLevel,
    mode: "modify" | "remix",
    params: RemixParameters = DEFAULT_REMIX_PARAMETERS,
    record?: RemixScenarioRecord | null,
  ) => {
    setRemixSession({ mode, sourceLevel: source, parameters: params, record });
    setTab("remix");
  };

  const handleRemixApply = (patch: Partial<RemixParameters>) => {
    if (!remixSession) return;
    const source = buildRemixSourceFromLevel(remixSession.sourceLevel, creatorId, true);
    const result =
      remixSession.mode === "modify"
        ? modifyScenario({
            ownerId: creatorId,
            ownerName: authorName,
            source,
            parameterPatch: patch,
          })
        : remixScenario({
            ownerId: creatorId,
            ownerName: authorName,
            source,
            parameterPatch: patch,
          });

    if (!result.ok) {
      setStatus(result.message);
      return;
    }

    saveCommunityLevel(result.level);
    syncJson(result.level, result.record);
    setRemixSession(null);
    setTab("preview");
    if (result.record.lineage.creatorTier === "remix") {
      void trackRemixCreated(result.record);
    } else {
      void trackRemixModified(result.record);
    }
    setStatus(
      result.record.lineage.creatorTier === "remix"
        ? `Remixed "${result.record.lineage.originalScenarioTitle}" — preview your version!`
        : `Modified scenario v${result.record.lineage.version}`,
    );
  };

  const tabs = [
    { id: "guide", label: "Prompt Guide", icon: "📖" },
    { id: "edit", label: "Level JSON", icon: "{ }" },
    { id: "preview", label: "Playtest", icon: "▶️" },
    { id: "community", label: "Community", icon: "👥" },
    ...(remixEnabled ? [{ id: "remix", label: "Remix Mode", icon: "🔀" }] : []),
  ];

  return (
    <div className="min-h-dvh bg-slate-950 text-slate-100 p-4">
      <div className="mx-auto max-w-6xl space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-black flex items-center gap-2">
              ✨ VibeCode Studio
              {remixEnabled ? (
                <span className="text-xs font-normal px-2 py-0.5 rounded bg-amber-700">Remix Mode</span>
              ) : null}
              <span className="text-xs font-normal px-2 py-0.5 rounded bg-violet-600">mini-IDE</span>
            </h1>
            <p className="text-sm text-slate-400">
              Creator ladder: Modify → Remix → Compose → Program → Professional
              {remixEnabled ? " (Modify + Remix enabled)" : ""}
            </p>
          </div>
          <GameButton variant="outline" size="sm" onClick={requestClose}>
            Back to Hub
          </GameButton>
        </div>

        {activeRecord ? <RemixAttributionBanner lineage={activeRecord.lineage} /> : null}

        {confirmLeave ? (
          <div
            className="rounded-lg border border-amber-500/50 bg-amber-950/50 px-3 py-3 text-sm"
            role="alertdialog"
            aria-label="Leave without publishing?"
          >
            <p className="font-semibold text-amber-100">Leave without publishing?</p>
            <p className="mt-1 text-amber-100/80">
              Your draft stays in this session only. Publish to keep it in the community gallery.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <GameButton variant="primary" size="sm" onClick={onClose}>
                Leave anyway
              </GameButton>
              <GameButton variant="outline" size="sm" onClick={() => setConfirmLeave(false)}>
                Keep editing
              </GameButton>
              <GameButton
                variant="ghost"
                size="sm"
                onClick={() => {
                  publish();
                  onClose();
                }}
              >
                Publish & leave
              </GameButton>
            </div>
          </div>
        ) : null}

        {status ? (
          <div className="rounded-lg bg-violet-900/40 border border-violet-500/40 px-3 py-2 text-sm">
            {status}
          </div>
        ) : null}

        <GameTabs tabs={tabs} activeId={tab} onChange={(id) => setTab(id as StudioTab)} />

        {tab === "guide" ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <GamePanel title="Pick a template">
              <div className="space-y-2">
                {VIBE_TEMPLATES.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setTemplateId(t.id);
                      syncJson(createStarterLevel(t.id, authorName), null);
                    }}
                    className={`w-full text-left rounded-lg border p-3 transition ${
                      templateId === t.id
                        ? "border-cyan-400 bg-cyan-950/40"
                        : "border-slate-700 hover:border-slate-500"
                    }`}
                  >
                    <div className="font-bold">
                      {t.icon} {t.name}
                    </div>
                    <div className="text-xs text-slate-400">{t.description}</div>
                  </button>
                ))}
              </div>
            </GamePanel>

            <GamePanel title="Describe your level">
              <p className="text-xs text-slate-400 mb-2">
                Try the starter prompt, then tweak it. Good prompts = fun games!
              </p>
              <textarea
                className="w-full h-32 rounded-lg bg-slate-900 border border-slate-700 p-3 text-sm font-mono"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder={VIBE_TEMPLATES.find((t) => t.id === templateId)?.starterPrompt}
              />
              <GameButton variant="primary" className="w-full mt-2" onClick={applyPrompt}>
                ✨ Vibe-code my level
              </GameButton>

              <div className="mt-4 space-y-2">
                {PROMPT_TIPS_FOR_KIDS.map((tip) => (
                  <div key={tip.title} className="text-sm">
                    <span className="font-bold text-cyan-300">{tip.title}:</span> {tip.tip}
                  </div>
                ))}
              </div>
            </GamePanel>
          </div>
        ) : null}

        {tab === "edit" ? (
          <GamePanel title="Level JSON (advanced)">
            <p className="text-xs text-slate-400 mb-2">
              Edit bounded level data only — remix parameters use the Remix Mode tab.
            </p>
            <textarea
              className="w-full h-[min(50vh,420px)] rounded-lg bg-slate-900 border border-slate-700 p-3 text-xs font-mono"
              value={jsonText}
              onChange={(e) => {
                setJsonText(e.target.value);
                setDirty(true);
                setConfirmLeave(false);
              }}
              spellCheck={false}
            />
            <div className="flex gap-2 mt-2 flex-wrap">
              <GameButton variant="primary" onClick={applyJson}>
                Validate JSON
              </GameButton>
              <GameButton variant="secondary" onClick={() => setJsonText(exportLevelJson(level))}>
                Reset from level
              </GameButton>
              <GameButton variant="outline" onClick={publish}>
                Publish to community
              </GameButton>
              {remixEnabled && level.author === authorName ? (
                <GameButton
                  variant="secondary"
                  data-testid="studio-modify"
                  onClick={() =>
                    openRemixSession(
                      level,
                      "modify",
                      activeRecord?.parameters ?? DEFAULT_REMIX_PARAMETERS,
                      activeRecord,
                    )
                  }
                >
                  Modify parameters
                </GameButton>
              ) : null}
            </div>
          </GamePanel>
        ) : null}

        {tab === "preview" ? (
          <VibeLevelPreview level={level} onClose={() => setTab("edit")} />
        ) : null}

        {tab === "community" ? (
          <GamePanel title="Community levels">
            {remixEnabled ? (
              <p className="text-xs text-amber-200/80 mb-3">
                Approved scenarios can be remixed with constrained parameters — no scripting.
              </p>
            ) : null}
            {community.length === 0 ? (
              <p className="text-sm text-slate-400">No community levels yet — be the first to publish!</p>
            ) : (
              <div className="space-y-2">
                {community.map((l) => {
                  const record = getRemixRecordByLevelId(l.id);
                  return (
                    <div
                      key={l.id}
                      className="rounded-lg border border-slate-700 p-3 hover:border-cyan-500/50"
                    >
                      <button
                        type="button"
                        className="w-full text-left"
                        onClick={() => {
                          syncJson(l, record);
                          setTab("preview");
                        }}
                      >
                        <div className="font-bold">
                          {l.icon} {l.title}
                        </div>
                        <div className="text-xs text-slate-400">
                          by {l.author} · {l.plays} plays · {l.template}
                        </div>
                      </button>
                      {record ? <RemixAttributionBanner lineage={record.lineage} className="mt-2" /> : null}
                      {remixEnabled ? (
                        <div className="mt-2 flex flex-wrap gap-2">
                          <GameButton
                            size="sm"
                            variant="secondary"
                            data-testid={`remix-${l.id}`}
                            onClick={() =>
                              openRemixSession(
                                l,
                                "remix",
                                record?.parameters ?? DEFAULT_REMIX_PARAMETERS,
                                record,
                              )
                            }
                          >
                            Remix
                          </GameButton>
                          {l.author === authorName ? (
                            <GameButton
                              size="sm"
                              variant="outline"
                              onClick={() =>
                                openRemixSession(
                                  l,
                                  "modify",
                                  record?.parameters ?? DEFAULT_REMIX_PARAMETERS,
                                  record,
                                )
                              }
                            >
                              Modify
                            </GameButton>
                          ) : null}
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            )}
          </GamePanel>
        ) : null}

        {tab === "remix" && remixSession ? (
          <GamePanel title={remixSession.mode === "remix" ? "Remix Mode" : "Modify Mode"}>
            <RemixAttributionBanner
              lineage={
                remixSession.record?.lineage ?? {
                  originalScenarioId: remixSession.sourceLevel.id,
                  originalCreatorId: creatorId,
                  originalCreatorName: remixSession.sourceLevel.author,
                  originalScenarioTitle: remixSession.sourceLevel.title,
                  remixDepth: 0,
                  version: 1,
                  changedParameters: {},
                  creatorTier: remixSession.mode,
                }
              }
              className="mb-4"
            />
            <RemixParameterPanel
              parameters={remixSession.parameters}
              mode={remixSession.mode}
              onApply={handleRemixApply}
              onCancel={() => {
                setRemixSession(null);
                setTab("community");
              }}
            />
          </GamePanel>
        ) : null}

        {tab === "remix" && !remixSession && remixEnabled ? (
          <GamePanel title="Approved starter scenarios">
            <p className="text-sm text-slate-400 mb-3">
              Remix Capital&apos;s approved starters to begin on the creator ladder.
            </p>
            <div className="space-y-2">
              {STARTER_REMIX_SCENARIOS.map((starter) => {
                const starterLevel = levelFromStarterRecord(starter, authorName);
                return (
                  <div key={starter.scenarioId} className="rounded-lg border border-amber-700/40 p-3">
                    <div className="font-bold">{starter.title}</div>
                    <p className="text-xs text-slate-400">by {starter.ownerName} · approved</p>
                    <GameButton
                      size="sm"
                      className="mt-2"
                      variant="secondary"
                      data-testid={`remix-starter-${starter.scenarioId}`}
                      onClick={() =>
                        openRemixSession(starterLevel, "remix", starter.parameters, null)
                      }
                    >
                      Remix starter
                    </GameButton>
                  </div>
                );
              })}
            </div>
          </GamePanel>
        ) : null}
      </div>
    </div>
  );
}
