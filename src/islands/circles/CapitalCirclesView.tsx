import { useCallback, useMemo, useState } from "react";

import { GameButton, GamePanel, GameTabs } from "@/game-ui";
import { useInputAction } from "@/input";
import { listAllPublishedVersions, loadPlayStore } from "@/scenarioBuilder/provenance/store";
import {
  CIRCLE_KIND_LABELS,
  CIRCLE_KINDS,
  CIRCLE_REACTION_KINDS,
  CIRCLE_REACTION_LABELS,
  CIRCLE_ROLE_LABELS,
  addCircleReaction,
  assignableRoles,
  createCircle,
  exportCircleJson,
  getActiveCircle,
  getCircleByCode,
  getReactionsForShare,
  importCircleJson,
  joinCircle,
  leaveCircle,
  listLocalCircles,
  roleHasPermission,
  setActiveCircleCode,
  setMemberRole,
  sharePlayRunToCircle,
  shareScenarioToCircle,
  transferCircleOwnership,
  type CircleKind,
  type CircleRole,
} from "@/circles";

export type CapitalCirclesViewProps = {
  playerName: string;
  onClose: () => void;
};

function findMemberByName(circle: NonNullable<ReturnType<typeof getActiveCircle>>, name: string) {
  return (
    circle.members.find((m) => m.name.toLowerCase() === name.toLowerCase()) ??
    circle.members[0] ??
    null
  );
}

export function CapitalCirclesView({ playerName, onClose }: CapitalCirclesViewProps) {
  const [activeCode, setActiveCode] = useState(() => getActiveCircle()?.code ?? "");
  const [refreshKey, setRefreshKey] = useState(0);
  const [tab, setTab] = useState<"feed" | "members" | "create">("feed");
  const [createName, setCreateName] = useState("");
  const [createKind, setCreateKind] = useState<CircleKind>("friends");
  const [joinCode, setJoinCode] = useState("");
  const [importJson, setImportJson] = useState("");
  const [status, setStatus] = useState<string | null>(null);

  useInputAction("cancel", onClose);

  const refresh = useCallback(() => setRefreshKey((k) => k + 1), []);

  const circle = useMemo(() => {
    void refreshKey;
    if (activeCode) return getCircleByCode(activeCode);
    return getActiveCircle();
  }, [activeCode, refreshKey]);

  const member = useMemo(
    () => (circle ? findMemberByName(circle, playerName) : null),
    [circle, playerName],
  );

  const versions = useMemo(() => listAllPublishedVersions(), [refreshKey]);
  const plays = useMemo(() => loadPlayStore().plays.slice(0, 20), [refreshKey]);

  const localCircles = useMemo(() => listLocalCircles(), [refreshKey]);

  const handleCreate = () => {
    const result = createCircle({
      name: createName || "My Circle",
      kind: createKind,
      ownerName: playerName,
    });
    if (!result.ok) {
      setStatus(result.message);
      return;
    }
    setActiveCode(result.data.code);
    setActiveCircleCode(result.data.code);
    setStatus(`Circle created — invite code ${result.data.code}`);
    setTab("feed");
    refresh();
  };

  const handleJoin = () => {
    const result = joinCircle({ code: joinCode, memberName: playerName });
    if (!result.ok) {
      setStatus(result.message);
      return;
    }
    setActiveCode(result.data.code);
    setStatus(`Joined ${result.data.name}`);
    setTab("feed");
    refresh();
  };

  const handleLeave = () => {
    if (!circle || !member) return;
    const result = leaveCircle(circle.code, member.id);
    setStatus(result.ok ? "Left circle." : result.message);
    setActiveCode("");
    setActiveCircleCode(null);
    refresh();
  };

  const handleShareScenario = (versionId: string, creationId: string, title: string) => {
    if (!circle || !member) return;
    const result = shareScenarioToCircle({
      circleCode: circle.code,
      memberId: member.id,
      versionId,
      creationId,
      title,
    });
    setStatus(result.ok ? "Scenario shared to circle." : result.message);
    refresh();
  };

  const handleSharePlay = (playId: string, versionId: string, creationId: string, title: string) => {
    if (!circle || !member) return;
    const result = sharePlayRunToCircle({
      circleCode: circle.code,
      memberId: member.id,
      playId,
      versionId,
      creationId,
      title,
    });
    setStatus(result.ok ? "Play run shared to circle." : result.message);
    refresh();
  };

  const handleReaction = (shareId: string, reaction: (typeof CIRCLE_REACTION_KINDS)[number]) => {
    if (!circle || !member) return;
    const result = addCircleReaction({
      circleCode: circle.code,
      memberId: member.id,
      shareId,
      reaction,
    });
    if (!result.ok) setStatus(result.message);
    refresh();
  };

  return (
    <div className="min-h-dvh bg-slate-950 text-slate-100 p-4" data-testid="capital-circles">
      <div className="mx-auto max-w-4xl space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-black flex items-center gap-2">
              ⭕ Capital Circles
              <span className="text-xs font-normal px-2 py-0.5 rounded bg-teal-800">prototype</span>
            </h1>
            <p className="text-sm text-slate-400">
              Small groups for scenarios and structured reactions — no open chat, no public discovery.
            </p>
          </div>
          <GameButton variant="outline" size="sm" onClick={onClose}>
            Back to Hub
          </GameButton>
        </div>

        {status ? (
          <p className="text-xs text-teal-300 font-mono" data-testid="circles-status">
            {status}
          </p>
        ) : null}

        {localCircles.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {localCircles.map((c) => (
              <GameButton
                key={c.code}
                size="sm"
                variant={circle?.code === c.code ? "primary" : "outline"}
                onClick={() => {
                  setActiveCode(c.code);
                  setActiveCircleCode(c.code);
                  refresh();
                }}
              >
                {CIRCLE_KIND_LABELS[c.kind].icon} {c.name}
              </GameButton>
            ))}
          </div>
        ) : null}

        {!circle ? (
          <GamePanel title="Create or join a circle">
            <div className="space-y-4">
              <div>
                <label className="text-xs text-slate-400 block mb-1">Circle name</label>
                <input
                  className="w-full rounded border border-slate-700 bg-slate-900 px-3 py-2 text-sm"
                  value={createName}
                  onChange={(e) => setCreateName(e.target.value)}
                  placeholder="Econ 9B, Friends, Family..."
                />
              </div>
              <div>
                <label className="text-xs text-slate-400 block mb-1">Kind</label>
                <select
                  className="w-full rounded border border-slate-700 bg-slate-900 px-3 py-2 text-sm"
                  value={createKind}
                  onChange={(e) => setCreateKind(e.target.value as CircleKind)}
                >
                  {CIRCLE_KINDS.map((k) => (
                    <option key={k} value={k}>
                      {CIRCLE_KIND_LABELS[k].icon} {CIRCLE_KIND_LABELS[k].label}
                    </option>
                  ))}
                </select>
              </div>
              <GameButton variant="primary" onClick={handleCreate} data-testid="circles-create">
                Create circle
              </GameButton>

              <hr className="border-slate-800" />

              <div>
                <label className="text-xs text-slate-400 block mb-1">Invite code</label>
                <input
                  className="w-full rounded border border-slate-700 bg-slate-900 px-3 py-2 text-sm font-mono tracking-widest"
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  placeholder="ABC123"
                  maxLength={6}
                />
              </div>
              <GameButton variant="secondary" onClick={handleJoin} data-testid="circles-join">
                Join with code
              </GameButton>

              <div>
                <label className="text-xs text-slate-400 block mb-1">Import circle JSON</label>
                <textarea
                  className="w-full rounded border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-mono h-24"
                  value={importJson}
                  onChange={(e) => setImportJson(e.target.value)}
                />
                <GameButton
                  size="sm"
                  variant="outline"
                  className="mt-2"
                  onClick={() => {
                    const result = importCircleJson(importJson);
                    setStatus(result.ok ? `Imported ${result.data.name}` : result.message);
                    if (result.ok) {
                      setActiveCode(result.data.code);
                      refresh();
                    }
                  }}
                >
                  Import
                </GameButton>
              </div>
            </div>
          </GamePanel>
        ) : (
          <>
            <GamePanel title={`${CIRCLE_KIND_LABELS[circle.kind].icon} ${circle.name}`}>
              <div className="flex flex-wrap gap-3 text-sm">
                <span className="font-mono tracking-widest text-teal-300">{circle.code}</span>
                <span className="text-slate-400">{circle.members.length} members</span>
                {member ? (
                  <span className="text-slate-400">
                    You: {member.name} ({CIRCLE_ROLE_LABELS[member.role]})
                  </span>
                ) : null}
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <GameButton
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    void navigator.clipboard.writeText(exportCircleJson(circle));
                    setStatus("Circle JSON copied — share with invite code for another device.");
                  }}
                >
                  Export JSON
                </GameButton>
                <GameButton size="sm" variant="outline" onClick={handleLeave}>
                  Leave circle
                </GameButton>
              </div>
            </GamePanel>

            <GameTabs
              tabs={[
                { id: "feed", label: "Shared feed" },
                { id: "members", label: "Members" },
                { id: "create", label: "Share" },
              ]}
              activeId={tab}
              onChange={(id) => setTab(id as typeof tab)}
            />

            {tab === "feed" ? (
              <GamePanel title="Shared scenarios & runs">
                {circle.sharedItems.length === 0 ? (
                  <p className="text-sm text-slate-500">Nothing shared yet — use the Share tab.</p>
                ) : (
                  <div className="space-y-4">
                    {circle.sharedItems.map((item) => {
                      const reactions = getReactionsForShare(circle, item.id);
                      const canReact =
                        member && roleHasPermission(member.role, "circle.react");
                      return (
                        <div key={item.id} className="rounded-lg border border-slate-700 p-3">
                          <div className="font-bold">
                            {item.kind === "play_run" ? "▶️" : "🧩"} {item.title}
                          </div>
                          <div className="text-xs text-slate-500 mt-1">
                            {item.sharedByName} · {item.kind === "play_run" ? "play run" : "scenario"} ·{" "}
                            <span className="font-mono">{item.versionId}</span>
                          </div>
                          {item.note ? (
                            <p className="text-xs text-slate-400 mt-1 italic">{item.note}</p>
                          ) : null}
                          {canReact ? (
                            <div className="mt-2 flex flex-wrap gap-1">
                              {CIRCLE_REACTION_KINDS.map((r) => (
                                <GameButton
                                  key={r}
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleReaction(item.id, r)}
                                >
                                  {CIRCLE_REACTION_LABELS[r]}
                                </GameButton>
                              ))}
                            </div>
                          ) : null}
                          {reactions.length > 0 ? (
                            <p className="text-[10px] text-slate-500 mt-2">
                              {reactions
                                .map((r) => `${r.memberName}: ${CIRCLE_REACTION_LABELS[r.reaction]}`)
                                .join(" · ")}
                            </p>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                )}
              </GamePanel>
            ) : null}

            {tab === "members" ? (
              <GamePanel title="Members & roles">
                <ul className="space-y-2 text-sm">
                  {circle.members.map((m) => (
                    <li
                      key={m.id}
                      className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2"
                    >
                      <span>
                        {m.name}{" "}
                        <span className="text-xs text-teal-400/80">({CIRCLE_ROLE_LABELS[m.role]})</span>
                      </span>
                      {member?.role === "owner" && m.id !== member.id ? (
                        <div className="flex flex-wrap gap-1">
                          {assignableRoles("owner").map((role) => (
                            <GameButton
                              key={role}
                              size="sm"
                              variant={m.role === role ? "primary" : "outline"}
                              onClick={() => {
                                if (role === "owner") {
                                  transferCircleOwnership(circle.code, member.id, m.id);
                                } else {
                                  setMemberRole(circle.code, member.id, m.id, role);
                                }
                                refresh();
                              }}
                            >
                              {CIRCLE_ROLE_LABELS[role]}
                            </GameButton>
                          ))}
                        </div>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </GamePanel>
            ) : null}

            {tab === "create" && member && roleHasPermission(member.role, "circle.share_scenario") ? (
              <GamePanel title="Share to circle">
                <p className="text-xs text-slate-400 mb-3">
                  Share an existing scenario version or play run from this device.
                </p>
                {versions.length > 0 ? (
                  <div className="space-y-2 mb-4">
                    <p className="text-xs font-bold text-slate-300">Published scenarios</p>
                    {versions.slice(0, 8).map((v) => (
                      <div
                        key={v.versionId}
                        className="flex flex-wrap items-center justify-between gap-2 rounded border border-slate-800 p-2"
                      >
                        <span>
                          {v.snapshot.icon} {v.snapshot.title}
                        </span>
                        <GameButton
                          size="sm"
                          onClick={() =>
                            handleShareScenario(v.versionId, v.creationId, v.snapshot.title)
                          }
                        >
                          Share
                        </GameButton>
                      </div>
                    ))}
                  </div>
                ) : null}
                {plays.length > 0 ? (
                  <div className="space-y-2">
                    <p className="text-xs font-bold text-slate-300">Recent play runs</p>
                    {plays.map((p) => (
                      <div
                        key={p.playId}
                        className="flex flex-wrap items-center justify-between gap-2 rounded border border-slate-800 p-2"
                      >
                        <span>{p.scenarioTitle}</span>
                        <GameButton
                          size="sm"
                          onClick={() =>
                            handleSharePlay(p.playId, p.versionId, p.creationId, p.scenarioTitle)
                          }
                        >
                          Share run
                        </GameButton>
                      </div>
                    ))}
                  </div>
                ) : null}
                {versions.length === 0 && plays.length === 0 ? (
                  <p className="text-sm text-slate-500">
                    Publish or play a scenario first — then share it here.
                  </p>
                ) : null}
              </GamePanel>
            ) : null}
          </>
        )}
      </div>
    </div>
  );
}
