import type { BuilderSessionGraphChangeFeedback } from '../../../../session/builder-session.types'
import type { BuilderStepSessionMutations } from '../../../../session/builder-step-session-mutations.types'
import type { BuilderStepResolvedProps } from '../../../../lib/builder/builder-step-props.types'
import type { CharacterBuilderNavigateToStep } from '../../../../lib/builder/character-builder-navigation-options'
import { BuilderCatalogSelectionStep } from '../shared/catalog-selection/builder-catalog-selection-step'
import { BuilderFeatsSourceDisclosure } from '../feats/builder-feats-source-disclosure'
import { useSpeciesCatalogSelectionConfig } from './use-species-catalog-selection-config'

export type SpeciesStepProps = BuilderStepResolvedProps &
  Pick<BuilderStepSessionMutations, 'applyGraphChange'> & {
    graphChangeProposalOpen: boolean
    graphChangeFeedback?: BuilderSessionGraphChangeFeedback | null
    onDismissGraphChangeFeedback?: () => void
    onCatalogRefetch?: () => void
    onNavigateToStep?: CharacterBuilderNavigateToStep
  }

export function SpeciesStep({
  resolution,
  validationIssues,
  applyGraphChange,
  graphChangeProposalOpen,
  graphChangeFeedback,
  onDismissGraphChangeFeedback,
  onCatalogRefetch,
  onNavigateToStep = () => {},
}: SpeciesStepProps) {
  const config = useSpeciesCatalogSelectionConfig({ resolution, applyGraphChange })

  return (
    <BuilderCatalogSelectionStep
      key={`${config.committedParentId ?? 'browse'}-${config.child.kind === 'region' ? (config.child.committedOptionId ?? '') : ''}`}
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
            groupId="origin"
            onNavigateToStep={onNavigateToStep}
          />
        ) : null,
      }}
    />
  )
}
