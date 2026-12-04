export function formatCastingSourceDeleteNotice(names: readonly string[]): string {
  return `This action's spellcasting ability is used by ${names.join(', ')}.`
}

export function formatCastingSourceChangeNotice(names: readonly string[]): string {
  return `This spellcasting ability is used by ${names.join(', ')}.`
}
