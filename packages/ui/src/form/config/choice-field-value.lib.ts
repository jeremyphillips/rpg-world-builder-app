/** Whether the field config behaves as multi-select (`multiple` omitted counts as multi). */
export function isMultiChoiceField(multiple: boolean | undefined): boolean {
  return multiple !== false
}

function firstStringEntry(values: readonly unknown[]): string | undefined {
  const first = values.find(
    (entry): entry is string => typeof entry === 'string' && entry.trim().length > 0,
  )
  return first
}

function stringEntries(values: readonly unknown[]): string[] {
  return values.filter(
    (entry): entry is string => typeof entry === 'string' && entry.trim().length > 0,
  )
}

/** Required single-select uses `''`; optional uses `undefined` — see `fieldDefaultValue`. */
function singleSelectEmptySentinel(emptyValue: string | string[] | undefined): string | undefined {
  return typeof emptyValue === 'string' ? emptyValue : undefined
}

/** Coerces a stored RHF value to the contract shape for chips, combobox, or scalar select. */
export function coerceStoredChoiceValue(
  multiple: boolean | undefined,
  value: unknown,
  emptyValue: string | string[] | undefined,
): string | string[] | undefined {
  if (isMultiChoiceField(multiple)) {
    if (!Array.isArray(value)) return [...(emptyValue ?? [])]
    return stringEntries(value)
  }

  if (typeof value === 'string') return value
  if (Array.isArray(value)) {
    return firstStringEntry(value) ?? singleSelectEmptySentinel(emptyValue)
  }
  if (value == null || value === '') {
    return singleSelectEmptySentinel(emptyValue)
  }
  return String(value)
}

/** Persists a widget emission in the contract shape expected by field config. */
export function persistChoiceFieldValue(
  multiple: boolean | undefined,
  value: string | string[] | undefined,
): string | string[] | undefined {
  if (value === undefined) return undefined
  if (isMultiChoiceField(multiple)) {
    return Array.isArray(value) ? stringEntries(value) : value.trim().length > 0 ? [value] : []
  }
  if (Array.isArray(value)) {
    return firstStringEntry(value) ?? ''
  }
  return value
}

export function storedChoiceValuesEqual(
  multiple: boolean | undefined,
  stored: unknown,
  coerced: string | string[] | undefined,
): boolean {
  if (isMultiChoiceField(multiple)) {
    if (!Array.isArray(stored)) return (coerced as string[]).length === 0
    const coercedValues = coerced as string[]
    if (stored.length !== coercedValues.length) return false
    return stored.every((entry, index) => entry === coercedValues[index])
  }
  return stored === coerced
}
