export function shouldRenderValuesTierSeparator(
  level: number | undefined,
  standardMaxLevel: number,
  extendedTierName: string,
  nextLevel: number | undefined,
): boolean {
  if (level !== standardMaxLevel) return false
  if (extendedTierName.trim() === '') return false
  return nextLevel !== undefined && nextLevel > standardMaxLevel
}
