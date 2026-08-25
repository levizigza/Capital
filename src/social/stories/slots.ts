/** Interpolate {{token}} placeholders in data-driven story copy. */

export type StorySlotValues = Record<string, string | number | undefined>;

export function fillStorySlots(template: string, values: StorySlotValues): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_, key: string) => {
    const v = values[key];
    if (v === undefined || v === null) return "";
    return String(v);
  });
}

export function pickString(...candidates: (string | undefined)[]): string {
  for (const c of candidates) {
    if (c && c.trim()) return c.trim();
  }
  return "";
}
