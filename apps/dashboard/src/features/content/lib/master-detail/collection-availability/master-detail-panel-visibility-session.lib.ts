export type MasterDetailPanelVisibilitySession = {
  /** Stable per entity and panel — survives save-driven form remounts. */
  scopeKey: string
  /** Bumps on parent reset or discard; clears panel visibility to available-only. */
  resetEpoch?: number
}

type PanelVisibilityEntry = {
  resetEpoch: number
  showUnavailable: boolean
}

const panelVisibilityByScope = new Map<string, PanelVisibilityEntry>()

export function readMasterDetailPanelShowUnavailable(
  session: MasterDetailPanelVisibilitySession,
): boolean {
  const entry = panelVisibilityByScope.get(session.scopeKey)
  const epoch = session.resetEpoch ?? 0
  if (!entry || entry.resetEpoch !== epoch) return false
  return entry.showUnavailable
}

export function writeMasterDetailPanelShowUnavailable(
  session: MasterDetailPanelVisibilitySession,
  showUnavailable: boolean,
): void {
  panelVisibilityByScope.set(session.scopeKey, {
    resetEpoch: session.resetEpoch ?? 0,
    showUnavailable,
  })
}

export function clearMasterDetailPanelVisibilitySession(scopeKey: string): void {
  panelVisibilityByScope.delete(scopeKey)
}

/** @internal Test helper */
export function resetMasterDetailPanelVisibilitySessionsForTests(): void {
  panelVisibilityByScope.clear()
}
