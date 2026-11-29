/** UI-only chip value; never written to form state or persistence. */
export const CHIPS_COLLECTIVE_VALUE = '__chips-collective__'

export interface ChipsCollectiveSelection {
  label: string
}

function optionValuesFromOptions(options: readonly { value: string }[]): string[] {
  return options.map((option) => option.value)
}

export function isFullCollectiveSelection(
  selected: readonly string[],
  optionValues: readonly string[],
): boolean {
  return optionValues.length > 0 && optionValues.every((value) => selected.includes(value))
}

/** Maps persisted multi-select values to chip selection state (may surface the collective chip). */
export function chipsCollectiveDisplayValue(
  persisted: readonly string[] | undefined,
  optionValues: readonly string[],
  collective?: ChipsCollectiveSelection,
): string[] {
  if (!collective) {
    return Array.isArray(persisted) ? [...persisted] : []
  }
  const selected = (persisted ?? []).filter((value) => optionValues.includes(value))
  if (isFullCollectiveSelection(selected, optionValues)) return [CHIPS_COLLECTIVE_VALUE]
  return selected
}

/**
 * Maps chip interaction back to persisted values. Omits {@link CHIPS_COLLECTIVE_VALUE}.
 */
export function chipsCollectivePersistedValue(
  displayNext: string[] | undefined,
  persistedPrevious: readonly string[] | undefined,
  optionValues: readonly string[],
  collective?: ChipsCollectiveSelection,
): string[] {
  if (!collective) {
    return Array.isArray(displayNext) ? displayNext.map(String) : []
  }
  const raw = Array.isArray(displayNext) ? displayNext.map(String) : []
  const previous = (persistedPrevious ?? []).filter((value) => optionValues.includes(value))
  const hadFullCollective = isFullCollectiveSelection(previous, optionValues)
  const collectiveSelected = raw.includes(CHIPS_COLLECTIVE_VALUE)

  if (hadFullCollective && !collectiveSelected) return []
  if (collectiveSelected) return [...optionValues]
  return raw.filter((value) => optionValues.includes(value))
}

export function chipsOptionsWithCollective<T extends { value: string; label: string }>(
  options: readonly T[],
  collective?: ChipsCollectiveSelection,
): T[] {
  if (!collective) return [...options]
  return [...options, { value: CHIPS_COLLECTIVE_VALUE, label: collective.label } as T]
}

export { optionValuesFromOptions }
