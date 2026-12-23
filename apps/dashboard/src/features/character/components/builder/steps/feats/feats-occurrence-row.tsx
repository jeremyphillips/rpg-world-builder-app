import type {
  CharacterBuildCatalogIndex,
  CharacterBuilderDraft,
  FeatsStepChildTaskLink,
  FeatsStepOccurrenceRow,
  FeatPickConfiguration,
} from '@rpg/contracts'

type FeatPickAbilityScoreImprovementConfiguration = Extract<
  FeatPickConfiguration,
  { kind: 'abilityScoreImprovement' }
>
import { Button, ChoiceSelectionCounter, Heading, SemanticText, Text } from '@rpg/ui'

import type { CharacterBuilderNavigateToStep } from '../../../../lib/builder/character-builder-navigation-options'
import type { FeatsInlineEditorState } from '../../../../hooks/use-feats-step'
import { FeatAsiInlineEditor } from './feat-asi-inline-editor'
import { FeatConfigInlineEditor } from './feat-config-inline-editor'
import type { FeatInlineEditorContinueActions } from './feat-inline-editor-continue.types'

export type FeatsOccurrenceRowProps = {
  row: FeatsStepOccurrenceRow
  catalogIndex: CharacterBuildCatalogIndex
  draft: CharacterBuilderDraft
  inlineEditor?: FeatsInlineEditorState
  onNavigateToStep: CharacterBuilderNavigateToStep
  onAdd: () => void
  onChange: () => void
  onEdit: () => void
  onRemove: () => void
  onSelectBranch: (optionId: string) => void
  onImproveAbilityScores: () => void
  onChooseFeat: () => void
  onApplyAsi: (configuration: FeatPickAbilityScoreImprovementConfiguration) => void
  onApplyConfiguration: (configuration: FeatPickConfiguration) => void
  onCancelEditor: () => void
  onBindInlineContinueActions: (actions: FeatInlineEditorContinueActions | null) => void
}

function ChildTaskLink({
  link,
  onNavigateToStep,
}: {
  link: FeatsStepChildTaskLink
  onNavigateToStep: CharacterBuilderNavigateToStep
}) {
  return (
    <Button type="button" variant="text" onClick={() => onNavigateToStep(link.stepId)}>
      {link.label} ({link.remainingCount} remaining)
    </Button>
  )
}

export function FeatsOccurrenceRow({
  row,
  catalogIndex,
  draft,
  inlineEditor,
  onNavigateToStep,
  onAdd,
  onChange,
  onEdit,
  onRemove,
  onSelectBranch,
  onImproveAbilityScores,
  onChooseFeat,
  onApplyAsi,
  onApplyConfiguration,
  onCancelEditor,
  onBindInlineContinueActions,
}: FeatsOccurrenceRowProps) {
  const hasSelection =
    row.selectedFeatLabel !== undefined || row.selectedBranchOptionId !== undefined
  const counterSelected = row.complete ? 1 : 0
  const committedConfiguration = draft.featConfigurations?.[row.occurrenceKey]
  const selectedFeat = row.selectedFeatId
    ? catalogIndex.featsById.get(row.selectedFeatId)
    : undefined

  const showAsiEditor =
    inlineEditor?.kind === 'asi' && inlineEditor.occurrenceKey === row.occurrenceKey
  const showConfigEditor =
    inlineEditor?.kind === 'configuration' &&
    inlineEditor.occurrenceKey === row.occurrenceKey &&
    selectedFeat

  return (
    <section
      id={`feats-row-${row.occurrenceKey}`}
      tabIndex={-1}
      aria-label={row.accessibleName}
      className="space-y-3 border-t border-border-subtle pt-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Heading variant="group" as="h3">
              {row.heading}
            </Heading>
            <ChoiceSelectionCounter selectedCount={counterSelected} max={1} requiredToComplete />
            {row.required && !row.complete ? (
              <Text variant="caption">
                <SemanticText tone="warning" emphasis="high">
                  Required
                </SemanticText>
              </Text>
            ) : null}
          </div>
          {row.sourceLine ? <Text variant="muted">{row.sourceLine}</Text> : null}
        </div>
      </div>

      {row.exclusiveBranchOptions ? (
        <div className="flex flex-wrap gap-2">
          {row.exclusiveBranchOptions.map((option) => (
            <Button
              key={option.optionId}
              type="button"
              variant="secondary"
              onClick={() => onSelectBranch(option.optionId)}
            >
              {option.label}
            </Button>
          ))}
        </div>
      ) : null}

      {row.isAsiOpportunity && !hasSelection && !showAsiEditor ? (
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="secondary" onClick={onImproveAbilityScores}>
            Improve ability scores
          </Button>
          <Button type="button" variant="secondary" onClick={onChooseFeat}>
            Choose a feat
          </Button>
        </div>
      ) : null}

      {showAsiEditor ? (
        <FeatAsiInlineEditor
          committed={
            committedConfiguration?.kind === 'abilityScoreImprovement'
              ? committedConfiguration
              : undefined
          }
          baseScores={draft.abilities.scores ?? {}}
          onApply={onApplyAsi}
          onCancel={onCancelEditor}
          onBindContinueActions={onBindInlineContinueActions}
        />
      ) : null}

      {showConfigEditor && selectedFeat ? (
        <FeatConfigInlineEditor
          feat={selectedFeat}
          committed={committedConfiguration}
          onApply={onApplyConfiguration}
          onCancel={onCancelEditor}
          onBindContinueActions={onBindInlineContinueActions}
        />
      ) : null}

      {row.selectedFeatLabel && !showAsiEditor && !showConfigEditor ? (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <Text variant="body">{row.selectedFeatLabel}</Text>
            {row.configurationSummary ? (
              <Text variant="muted">{row.configurationSummary}</Text>
            ) : null}
          </div>
          <div className="flex flex-wrap gap-2">
            {(selectedFeat?.creation?.kind === 'abilityScoreImprovement' ||
              selectedFeat?.creation?.kind === 'magicInitiate' ||
              selectedFeat?.creation?.kind === 'grappler' ||
              selectedFeat?.creation?.kind === 'epicBoon') &&
            !row.complete ? (
              <Button type="button" variant="ghost" onClick={onEdit}>
                Edit
              </Button>
            ) : null}
            {row.complete && selectedFeat?.creation ? (
              <Button type="button" variant="ghost" onClick={onEdit}>
                Edit
              </Button>
            ) : null}
            <Button type="button" variant="ghost" onClick={onChange}>
              Change
            </Button>
            <Button type="button" variant="ghost" onClick={onRemove}>
              Remove
            </Button>
          </div>
        </div>
      ) : null}

      {!hasSelection && !row.exclusiveBranchOptions && !row.isAsiOpportunity ? (
        <Button type="button" variant="secondary" onClick={onAdd}>
          Add feat
        </Button>
      ) : null}

      {row.childTaskLinks.length > 0 ? (
        <div className="flex flex-wrap gap-3">
          {row.childTaskLinks.map((link) => (
            <ChildTaskLink key={link.stepId} link={link} onNavigateToStep={onNavigateToStep} />
          ))}
        </div>
      ) : null}
    </section>
  )
}
