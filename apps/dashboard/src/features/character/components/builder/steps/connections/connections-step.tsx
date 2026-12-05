import { BuilderStepFrame } from '../shared/builder-step-frame'
import type { BuilderStepSessionMutations } from '../../../../session/builder-step-session-mutations.types'
import type { BuilderStepBaseProps } from '../../../../lib/builder/builder-step-props.types'
import { ConnectionsStepPanels } from './connections-step-panels'

export type ConnectionsStepProps = BuilderStepBaseProps &
  Pick<BuilderStepSessionMutations, 'applyFieldPatch'>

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
