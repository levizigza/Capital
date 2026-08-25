import type { CoopPlayer, CoopRole } from "./types";
import { COOP_ROLES } from "./types";

/** Assign asymmetric roles across 2–4 pass-and-play humans. */
export function assignRoles(playerCount: number, names: string[]): CoopPlayer[] {
  const count = Math.min(4, Math.max(2, playerCount));
  const safeNames = names.slice(0, count).map((n, i) => n.trim() || `Player ${i + 1}`);

  const roleMaps: CoopRole[][] = [
    [],
    [],
    [
      ["finance", "operations"],
      ["marketing", "people"],
    ],
    [
      ["finance"],
      ["operations"],
      ["marketing", "people"],
    ],
    [["finance"], ["operations"], ["marketing"], ["people"]],
  ];

  const rolesForCount = roleMaps[count] ?? roleMaps[4]!;

  return safeNames.map((name, i) => ({
    id: `pl_${i}_${Date.now().toString(36).slice(2, 6)}`,
    name,
    roles: rolesForCount[i] ?? (i === 0 ? (["finance", "operations"] as CoopRole[]) : ["marketing", "people"]),
  }));
}

export function playerBriefings(
  player: CoopPlayer,
  briefings: { role: CoopRole; headline: string; details: string[] }[],
) {
  return briefings.filter((b) => player.roles.includes(b.role));
}

export function allRolesCovered(players: CoopPlayer[]): CoopRole[] {
  const covered = new Set<CoopRole>();
  for (const p of players) {
    for (const r of p.roles) covered.add(r);
  }
  return COOP_ROLES.filter((r) => covered.has(r));
}
