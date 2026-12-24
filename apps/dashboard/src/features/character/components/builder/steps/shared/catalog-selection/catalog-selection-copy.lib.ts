import { characterBuilderStepSelectionMessages, formatFieldMessage } from '@rpg/contracts'

import type { BuilderCatalogSelectionOptionModel } from './builder-catalog-selection.types'

export const DETAILS_LABEL = formatFieldMessage(characterBuilderStepSelectionMessages.details())
export const SELECT_LABEL = formatFieldMessage(characterBuilderStepSelectionMessages.select())
export const RETRY_LABEL = formatFieldMessage(characterBuilderStepSelectionMessages.retry())
export const SELECTED_STATUS = formatFieldMessage(
  characterBuilderStepSelectionMessages.selectedBadge(),
)
export const CANCEL_LABEL = formatFieldMessage(
  characterBuilderStepSelectionMessages.cancelComparison(),
)
export const SELECTION_FALLBACK = formatFieldMessage(
  characterBuilderStepSelectionMessages.selectionFallbackName(),
)

export function formatDetailsForName(name: string): string {
  return formatFieldMessage(characterBuilderStepSelectionMessages.detailsForName({ name }))
}

export function formatSelectForName(name: string): string {
  return formatFieldMessage(characterBuilderStepSelectionMessages.selectForName({ name }))
}

export function formatNameSelectedAnnouncement(name: string): string {
  return formatFieldMessage(
    characterBuilderStepSelectionMessages.nameSelectedAnnouncement({ name }),
  )
}

export function findCatalogOption(
  options: readonly BuilderCatalogSelectionOptionModel[],
  id: string | undefined,
): BuilderCatalogSelectionOptionModel | undefined {
  if (!id) return undefined
  return options.find((entry) => entry.id === id)
}
