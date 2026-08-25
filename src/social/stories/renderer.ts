import type { RunStoryCard } from "./types";
import type { MoneyOrganId } from "@/islands/moneyOrgans";

function organAccent(organ: MoneyOrganId): { seal: string; wash: string } {
  if (organ === "clock") return { seal: "#38bdf8", wash: "#0c4a6e" };
  if (organ === "spiral") return { seal: "#a78bfa", wash: "#1c1917" };
  if (organ === "coin") return { seal: "#fbbf24", wash: "#78350f" };
  return { seal: "#f59e0b", wash: "#134e6e" };
}

export async function buildRunStoryCardBlob(card: RunStoryCard): Promise<Blob> {
  const w = 1080;
  const h = 1350;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable");

  const organ = card.share.organId ?? "memory";
  const tone = organAccent(organ);

  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, "#0b1c2e");
  sky.addColorStop(0.5, tone.wash);
  sky.addColorStop(1, "#0f172a");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = "rgba(8, 12, 22, 0.85)";
  ctx.fillRect(48, 48, w - 96, h - 96);

  ctx.fillStyle = tone.seal;
  ctx.font = "bold 28px system-ui, sans-serif";
  ctx.fillText("Capital · Run Story", 80, 110);

  ctx.fillStyle = "#f8fafc";
  ctx.font = "bold 52px system-ui, sans-serif";
  wrapText(ctx, card.presentation.revealTitle, 80, 200, w - 160, 58);

  ctx.fillStyle = "#94a3b8";
  ctx.font="28px system-ui, sans-serif";
  wrapText(ctx, card.presentation.kidLine, 80, 420, w - 160, 36);

  ctx.fillStyle = "#cbd5e1";
  ctx.font = "24px system-ui, sans-serif";
  let y = 540;
  for (const line of [
    `Event · ${card.event}`,
    `Decision · ${card.playerDecision}`,
    `Now · ${card.immediateConsequence}`,
    card.longTermConsequence ? `Later · ${card.longTermConsequence}` : null,
  ]) {
    if (!line) continue;
    wrapText(ctx, line, 80, y, w - 160, 32);
    y += 96;
  }

  ctx.fillStyle = "#64748b";
  ctx.font = "20px monospace";
  ctx.fillText(`run ${card.runId.slice(0, 18)}…`, 80, h - 120);
  ctx.fillText(`decision ${card.decisionId.slice(0, 18)}…`, 80, h - 88);

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("Failed to encode PNG"));
    }, "image/png");
  });
}

export async function shareRunStoryCard(
  card: RunStoryCard,
): Promise<"shared" | "downloaded"> {
  const blob = await buildRunStoryCardBlob(card);
  const file = new File([blob], `capital-run-story-${card.id.slice(0, 10)}.png`, {
    type: "image/png",
  });
  const nav = typeof navigator !== "undefined" ? navigator : null;
  if (nav?.share && (!nav.canShare || nav.canShare({ files: [file] }))) {
    try {
      await nav.share({
        files: [file],
        title: card.share.title,
        text: card.share.textBlurb,
      });
      return "shared";
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") throw err;
    }
  }
  triggerDownload(blob, file.name);
  return "downloaded";
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
): void {
  const words = text.split(" ");
  let line = "";
  let cy = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, cy);
      line = word;
      cy += lineHeight;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, x, cy);
}

export function runStoryPlainText(card: RunStoryCard, revealed: boolean): string {
  if (!revealed) {
    return `${card.presentation.headline}\n${card.presentation.teaser}`;
  }
  const lines = [
    card.share.title,
    card.presentation.revealTitle,
    card.context,
    `Decision: ${card.playerDecision}`,
    `Now: ${card.immediateConsequence}`,
  ];
  if (card.longTermConsequence) lines.push(`Later: ${card.longTermConsequence}`);
  lines.push(`run:${card.runId} decision:${card.decisionId}`);
  return lines.join("\n");
}
