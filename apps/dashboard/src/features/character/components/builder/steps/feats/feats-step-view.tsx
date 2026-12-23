import { useEffect, useMemo, useRef } from 'react'

import { resolveFeatContentId } from '@rpg/contracts'

import {
  isBuilderStepReadinessMessageOnly,
  showsBuilderStepReviewMessage,
} from '../../../../lib/builder/builder-step-readiness.lib'
import { BuilderStepFrame } from '../shared/builder-step-frame'
import { BuilderStepReadinessPanel } from '../shared/builder-step-readiness-panel'
import { FeatPickerDrawer } from './feat-picker-drawer'
import { FeatsOccurrenceRow } from './feats-occurrence-row'
import type { FeatsStepProps } from '../../../../hooks/use-feats-step.types'
import type { useFeatsStep } from '../../../../hooks/use-feats-step'
import { Heading, Text } from '@rpg/ui'

export function FeatsStepView({
  validationIssues,
  onNavigateToStep,
  featsOccurrenceKey,
  onFeatsOccurrenceFocusConsumed,
  step,
}: Pick<
  FeatsStepProps,
  'validationIssues' | 'onNavigateToStep' | 'featsOccurrenceKey' | 'onFeatsOccurrenceFocusConsumed'
> & {
  step: ReturnType<typeof useFeatsStep>
}) {
  const {
    model,
    readiness,
    pickerIntent,
    activeChoiceSet,
    pickerItems,
    pickerShowsEligibleAll,
    pickerPendingAcquisition,
    inlineEditor,
    catalogIndex,
    draft,
    openPicker,
    closePicker,
    requestPickerAcquire,
    applyPickerPendingConfiguration,
    selectExclusiveBranch,
    removeFeat,
    openAsiEditor,
    openConfigurationEditor,
    applyFeatConfiguration,
    applyAsiSelection,
    cancelInlineEditor,
    bindInlineContinueActions,
  } = step

  const consumedFocusRef = useRef<string | undefined>(undefined)

  useEffect(() => {
    if (!featsOccurrenceKey || consumedFocusRef.current === featsOccurrenceKey) return
    const element = document.getElementById(`feats-row-${featsOccurrenceKey}`)
    element?.scrollIntoView({ block: 'nearest' })
    element?.focus()
    consumedFocusRef.current = featsOccurrenceKey
    onFeatsOccurrenceFocusConsumed?.()
  }, [featsOccurrenceKey, onFeatsOccurrenceFocusConsumed])

  if (isBuilderStepReadinessMessageOnly(readiness)) {
    return (
      <BuilderStepFrame stepId="feats" validationIssues={validationIssues}>
        <BuilderStepReadinessPanel state={readiness} />
      </BuilderStepFrame>
    )
  }

  const activeRow = model.groups
    .flatMap((group) => group.rows)
    .find((row) => row.occurrenceKey === pickerIntent?.occurrenceKey)

  const pickerSelectedIds = useMemo(() => {
    if (!activeChoiceSet) return []
    return (draft.choiceSelections[activeChoiceSet.id] ?? [])
      .map((featId) => resolveFeatContentId(featId, catalogIndex) ?? featId)
      .filter((featId): featId is string => Boolean(featId))
  }, [activeChoiceSet, catalogIndex, draft.choiceSelections])

  return (
    <BuilderStepFrame stepId="feats" validationIssues={validationIssues}>
      <div className="space-y-8">
        <Text variant="muted">{model.aggregateLabel}</Text>

        {showsBuilderStepReviewMessage(readiness) ? (
          <BuilderStepReadinessPanel state={readiness} />
        ) : null}

        {model.groups.map((group) => (
          <div key={group.id} className="space-y-4">
            <Heading variant="subsection" as="h3">
              {group.heading}
            </Heading>
            {group.rows.map((row) => (
              <FeatsOccurrenceRow
                key={row.occurrenceKey}
                row={row}
                catalogIndex={catalogIndex}
                draft={draft}
                inlineEditor={
                  inlineEditor?.occurrenceKey === row.occurrenceKey ? inlineEditor : undefined
                }
                onNavigateToStep={onNavigateToStep}
                onAdd={() => openPicker({ mode: 'add', occurrenceKey: row.occurrenceKey })}
                onChange={() => openPicker({ mode: 'change', occurrenceKey: row.occurrenceKey })}
                onRemove={() => removeFeat(row.occurrenceKey)}
                onEdit={() => {
                  if (row.selectedFeatId) {
                    const feat = catalogIndex.featsById.get(row.selectedFeatId)
                    if (feat?.creation?.kind === 'abilityScoreImprovement') {
                      openAsiEditor(row.occurrenceKey)
                      return
                    }
                    openConfigurationEditor(row.occurrenceKey, row.selectedFeatId)
                  }
                }}
                onSelectBranch={(optionId) => selectExclusiveBranch(row.occurrenceKey, optionId)}
                onImproveAbilityScores={() => openAsiEditor(row.occurrenceKey)}
                onChooseFeat={() => openPicker({ mode: 'add', occurrenceKey: row.occurrenceKey })}
                onApplyAsi={(configuration) => applyAsiSelection(row.occurrenceKey, configuration)}
                onApplyConfiguration={(configuration) =>
                  applyFeatConfiguration(row.occurrenceKey, configuration)
                }
                onCancelEditor={cancelInlineEditor}
                onBindInlineContinueActions={bindInlineContinueActions}
              />
            ))}
          </div>
        ))}
      </div>

      {pickerIntent && activeChoiceSet && activeRow ? (
        <FeatPickerDrawer
          open
          onOpenChange={(open) => {
            if (!open) closePicker()
          }}
          title={activeChoiceSet.label ?? 'Choose a feat'}
          description={activeRow.sourceLine}
          items={pickerItems}
          selectedIds={pickerSelectedIds}
          replaceMode={pickerIntent.mode === 'change'}
          showsEligibleAll={pickerShowsEligibleAll}
          pendingAcquisition={pickerPendingAcquisition}
          onAcquire={(featId) => requestPickerAcquire(pickerIntent.occurrenceKey, featId)}
          onRelease={() => removeFeat(pickerIntent.occurrenceKey)}
          onApplyPendingConfiguration={applyPickerPendingConfiguration}
          onCancelPendingAcquisition={step.cancelPickerPendingAcquisition}
        />
      ) : null}
    </BuilderStepFrame>
  )
}
