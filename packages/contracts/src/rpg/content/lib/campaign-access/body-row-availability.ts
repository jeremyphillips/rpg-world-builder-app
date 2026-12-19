/** Whether a body-embedded row is available in the campaign (omitted or true = available). */
export function isBodyRowAvailable(row: { available?: boolean }): boolean {
  return row.available !== false
}

/** Filters body-embedded rows to those available in the campaign. */
export function availableBodyRows<T extends { available?: boolean }>(rows: readonly T[]): T[] {
  return rows.filter(isBodyRowAvailable)
}

function readStoredBodyRowAvailable(value: unknown): boolean | undefined {
  if (value === undefined || value === null) return undefined
  if (typeof value === 'boolean') return value
  return undefined
}

/** Effective availability for overlay comparison (omitted and true are equivalent). */
export function effectiveBodyRowAvailable(value: unknown): boolean {
  return isBodyRowAvailable({ available: readStoredBodyRowAvailable(value) })
}

/** Whether persisted/campaign availability values differ for overlay change detection. */
export function overlayBodyRowAvailabilityValuesDiffer(
  seedValue: unknown,
  campaignValue: unknown,
): boolean {
  return effectiveBodyRowAvailable(seedValue) !== effectiveBodyRowAvailable(campaignValue)
}
