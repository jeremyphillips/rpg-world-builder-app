import { useMemo } from 'react'

import {
  formatChooseFightingStyleFeatInFeatsMessage,
  formatChooseOriginFeatInFeatsMessage,
  resolutionChoiceSets,
  resolveFeatsStepModel,
  type CharacterBuildResolution,
  type FeatsStepGroupId,
} from '@rpg/contracts'
import { Button } from '@rpg/ui'

import type { CharacterBuilderNavigateToStep } from '../../../../lib/builder/character-builder-navigation-options'

export type BuilderFeatsSourceDisclosureProps = {
  resolution: CharacterBuildResolution
  groupId: FeatsStepGroupId
  onNavigateToStep: CharacterBuilderNavigateToStep
}

export function BuilderFeatsSourceDisclosure({
  resolution,
  groupId,
  onNavigateToStep,
}: BuilderFeatsSourceDisclosureProps) {
  const choiceSets = resolutionChoiceSets(resolution) ?? []
  const model = useMemo(
    () =>
      resolveFeatsStepModel({
        draft: resolution.draft,
        context: resolution.context,
        choiceSets,
      }),
    [choiceSets, resolution.context, resolution.draft],
  )

  const group = model.groups.find((entry) => entry.id === groupId)
  const targetRow = group?.rows.find((row) => !row.complete) ?? group?.rows[0]

  if (!targetRow) return null

  const message =
    groupId === 'origin'
      ? formatChooseOriginFeatInFeatsMessage()
      : formatChooseFightingStyleFeatInFeatsMessage()

  return (
    <Button
      type="button"
      variant="text"
      size="sm"
      onClick={() => onNavigateToStep('feats', { featsOccurrenceKey: targetRow.occurrenceKey })}
    >
      {message}
    </Button>
  )
}
