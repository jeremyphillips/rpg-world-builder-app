export const SELECTION_REMOVE_LABEL_PREFIX = 'Remove' as const

export function formatSelectionRemoveLabel(label: string): string {
  return `${SELECTION_REMOVE_LABEL_PREFIX} ${label}`
}
