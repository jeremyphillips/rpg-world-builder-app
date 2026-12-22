import { resolutionChoiceSets, resolveBuilderStepReadiness } from '@rpg/contracts'
import type { CharacterBuildValidationIssue } from '@rpg/contracts/rpg/character-builder'
import type { CharacterBuildResolution } from '@rpg/contracts'

import { BuilderStepFrame } from '../shared/builder-step-frame'
import { BuilderStepReadinessPanel } from '../shared/builder-step-readiness-panel'

export type FeatsStepProps = {
  resolution: CharacterBuildResolution
  validationIssues: readonly CharacterBuildValidationIssue[]
}

/** Minimum Feats step host — selection UI arrives in a later slice. */
export function FeatsStep({ resolution, validationIssues }: FeatsStepProps) {
  const choiceSets = resolutionChoiceSets(resolution) ?? []
  const readiness = resolveBuilderStepReadiness(
    'feats',
    resolution.draft,
    resolution.context,
    choiceSets,
  )

  return (
    <BuilderStepFrame stepId="feats" validationIssues={validationIssues}>
      <BuilderStepReadinessPanel state={readiness} />
    </BuilderStepFrame>
  )
}
