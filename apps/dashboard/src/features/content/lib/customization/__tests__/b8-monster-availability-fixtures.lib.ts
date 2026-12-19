export const B8_MONSTER_RULESET_ID = 'srd-cc-5.2.1'

export function mapSectionRowAvailable<T extends { id?: string; available?: boolean }>(
  rows: readonly T[],
  rowId: string,
  available: boolean | undefined,
): T[] {
  return rows.map((row) =>
    row.id === rowId ? { ...row, ...(available === false ? { available: false } : {}) } : row,
  )
}

export function excludeSkeletonShortswordDraft(catalogSeed: Record<string, unknown>) {
  return {
    ...catalogSeed,
    actions: mapSectionRowAvailable(
      catalogSeed.actions as { id: string; available?: boolean }[],
      'shortsword',
      false,
    ),
  }
}

export function excludeLichDeathlyTeleportDraft(catalogSeed: Record<string, unknown>) {
  const legendary = catalogSeed.legendaryActions as {
    uses?: unknown
    actions: { id: string; available?: boolean }[]
  }
  return {
    ...catalogSeed,
    legendaryActions: {
      ...legendary,
      actions: mapSectionRowAvailable(legendary.actions, 'deathly-teleport', false),
    },
  }
}
