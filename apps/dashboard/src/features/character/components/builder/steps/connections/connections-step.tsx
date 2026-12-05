import type { CharacterBuildContext, CharacterBuilderDraft } from '@rpg/contracts'
import type { CharacterBuildValidationIssue } from '@rpg/contracts/rpg/character-builder'

import { BuilderStepFrame } from '../shared/builder-step-frame'
import type { BuilderStepSessionMutations } from '../../../../session/builder-step-session-mutations.types'
import { ConnectionsStepPanels } from './connections-step-panels'

export type ConnectionsStepProps = {
  context: CharacterBuildContext
  draft: CharacterBuilderDraft
  validationIssues: readonly CharacterBuildValidationIssue[]
  applyFieldPatch: BuilderStepSessionMutations['applyFieldPatch']
}

export function ConnectionsStep({
  context,
  draft,
  validationIssues,
  applyFieldPatch,
}: ConnectionsStepProps) {
  return (
    <BuilderStepFrame stepId="connections" validationIssues={validationIssues}>
      <ConnectionsStepPanels
        context={context}
        relationshipEdges={draft.relationshipEdges}
        applyFieldPatch={applyFieldPatch}
      />
    </BuilderStepFrame>
  )
}
