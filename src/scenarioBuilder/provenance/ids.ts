export function newCreationId(): string {
  return `cr_scn_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export function newVersionId(creationId: string, versionNumber: number): string {
  return `${creationId}_v${versionNumber}`;
}

export function newPlayId(): string {
  return `play_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export function newEditDraftId(): string {
  return `draft_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}
