export const PILOT_PRESET_FAMILY_IDS = new Set([
  'natural-attack',
  'breath-weapon',
  'light-sensitivity',
])

export function rowRecognizedPresetDetachable(row: unknown): boolean {
  if (row == null || typeof row !== 'object') return false
  const record = row as Record<string, unknown>
  const familyId = typeof record.familyId === 'string' ? record.familyId : undefined
  const recognizedPresetId =
    typeof record.recognizedPresetId === 'string' ? record.recognizedPresetId : undefined
  if (!familyId || !recognizedPresetId) return false
  return PILOT_PRESET_FAMILY_IDS.has(familyId)
}
