import type { CharacterBuilderDraft } from '@rpg/contracts'

import type { BuilderSessionGraphChangeFeedback } from '../../../../session/builder-session.types'
import type { BuilderStepSessionMutations } from '../../../../session/builder-step-session-mutations.types'
import type { BuilderStepResolvedProps } from '../../../../lib/builder/builder-step-props.types'
import type { CharacterBuilderNavigateToStep } from '../../../../lib/builder/character-builder-navigation-options'
import { BuilderCatalogSelectionStep } from '../shared/catalog-selection/builder-catalog-selection-step'
import { BuilderFeatsSourceDisclosure } from '../feats/builder-feats-source-disclosure'
import { useClassCatalogSelectionConfig } from './use-class-catalog-selection-config'

export type ClassStepProps = BuilderStepResolvedProps &
  Pick<BuilderStepSessionMutations, 'applyGraphChange'> & {
    graphChangeProposalOpen: boolean
    graphChangeFeedback?: BuilderSessionGraphChangeFeedback | null
    onDismissGraphChangeFeedback?: () => void
    onCatalogRefetch?: () => void
    onStepComplete: (patch?: Partial<CharacterBuilderDraft>) => void
    onNavigateToStep?: CharacterBuilderNavigateToStep
  }

export function ClassStep({
  resolution,
  validationIssues,
  applyGraphChange,
  graphChangeProposalOpen,
  graphChangeFeedback,
  onDismissGraphChangeFeedback,
  onCatalogRefetch,
  onNavigateToStep = () => {},
}: ClassStepProps) {
  const config = useClassCatalogSelectionConfig({
    resolution,
    applyGraphChange,
    onCatalogRefetch,
  })

  return (
    <BuilderCatalogSelectionStep
      key={config.committedParentId ?? 'browse'}
      resolution={resolution}
      validationIssues={validationIssues}
      applyGraphChange={applyGraphChange}
      graphChangeProposalOpen={graphChangeProposalOpen}
      graphChangeFeedback={graphChangeFeedback}
      onDismissGraphChangeFeedback={onDismissGraphChangeFeedback}
      onCatalogRefetch={onCatalogRefetch}
      config={{
        ...config,
        parentSupplement: config.committedParentId ? (
          <BuilderFeatsSourceDisclosure
            resolution={resolution}
            groupId="fighting-style"
            onNavigateToStep={onNavigateToStep}
          />
        ) : null,
      }}
    />
  )
}
