import { useState } from 'react'
import { useController, useFormContext, useWatch } from 'react-hook-form'
import {
  ActionButton,
  ConfirmDialog,
  SelectField,
  Text,
  cn,
  fieldAnatomyStackVariants,
} from '@rpg/ui'
import type { RestKind, SlotProgression } from '@rpg/contracts'
import { FormSectionHeader, useFieldPresentationSize } from '@rpg/ui/form'

import { DetailOverflowMenu, FeatureTableRow } from '@/features/content'

import {
  applySlotProgressionRecovery,
  formatSlotProgressionCoverageCaption,
  formatSlotProgressionFormatLabel,
  resolveSlotProgressionBuilderCapContext,
  SLOT_PROGRESSION_RECOVERY_OPTIONS,
  SLOT_PROGRESSION_SECTION_CAPTION,
  slotProgressionsStructurallyEqual,
} from '../lib/rules/character-configuration/slot-progression-field.lib'
import type { SpellcastingProgressionFormState } from '../lib/rules/character-configuration/spellcasting-progression-form-values'
import { isSeedSlotProgressionId } from '../lib/rules/character-configuration/spellcasting-progression-form-values'
import {
  SlotProgressionDialog,
  type SlotProgressionDialogApplyPayload,
} from './slot-progression-dialog'

type DialogState = { mode: 'create' } | { mode: 'edit'; progressionId: string }

type SpellcastingRulesFormSlice = SpellcastingProgressionFormState & {
  maxCharacterLevel: number
  extendedProgressionEnabled: boolean
  extendedMaxLevel?: number
  extendedTierName?: string
}

function SlotProgressionRecoverySelect({
  progressionId,
  value,
  onValueChange,
  layout,
}: {
  progressionId: string
  value: RestKind
  onValueChange: (minimumRest: RestKind) => void
  layout: 'inline' | 'stacked'
}) {
  const idSuffix = layout === 'inline' ? 'recovery-md' : 'recovery'
  const shared = {
    id: `${progressionId}-${idSuffix}`,
    label: 'Slot recovery',
    size: 'sm' as const,
    width: 'auto' as const,
    value,
    options: [...SLOT_PROGRESSION_RECOVERY_OPTIONS],
    onValueChange: (next: string) => {
      if (next === 'short' || next === 'long') {
        onValueChange(next)
      }
    },
  }

  if (layout === 'inline') {
    return <SelectField {...shared} labelPosition="inline" />
  }

  return <SelectField {...shared} />
}

export function SlotProgressionsField() {
  const form = useFormContext<SpellcastingRulesFormSlice>()
  const size = useFieldPresentationSize()

  const {
    field: { value: slotProgressionsValue },
  } = useController({ control: form.control, name: 'slotProgressions' })
  const slotProgressions = slotProgressionsValue ?? ([] as SlotProgression[])
  const maxCharacterLevel = useWatch({ control: form.control, name: 'maxCharacterLevel' }) ?? 20
  const extendedProgressionEnabled =
    useWatch({ control: form.control, name: 'extendedProgressionEnabled' }) ?? false
  const extendedMaxLevel = useWatch({ control: form.control, name: 'extendedMaxLevel' })
  const extendedTierName = useWatch({ control: form.control, name: 'extendedTierName' })

  const [dialogState, setDialogState] = useState<DialogState | null>(null)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)

  const capContext = resolveSlotProgressionBuilderCapContext({
    maxCharacterLevel,
    extendedProgressionEnabled,
    extendedMaxLevel,
    extendedTierName: typeof extendedTierName === 'string' ? extendedTierName : undefined,
  })

  const effectiveMaxLevel = capContext.ok ? capContext.effectiveMaxLevel : maxCharacterLevel

  const extendedMaxLevelFieldState = form.getFieldState('extendedMaxLevel', form.formState)
  const extendedTierFieldState = form.getFieldState('extendedTierName', form.formState)
  const showCapCaption =
    extendedProgressionEnabled &&
    !capContext.ok &&
    extendedMaxLevelFieldState.error === undefined &&
    extendedTierFieldState.error === undefined

  function setSlotProgressions(next: SlotProgression[], shouldDirty: boolean) {
    if (slotProgressionsStructurallyEqual(slotProgressions, next)) return
    form.setValue('slotProgressions', next, { shouldDirty })
  }

  function updateProgressionRecovery(id: string, minimumRest: RestKind) {
    const current = slotProgressions.find((entry) => entry.id === id)
    if (current === undefined || current.recovery.minimumRest === minimumRest) return

    setSlotProgressions(
      slotProgressions.map((entry) =>
        entry.id === id ? applySlotProgressionRecovery(entry, { minimumRest }) : entry,
      ),
      true,
    )
  }

  function handleDialogApply({ mode, progression }: SlotProgressionDialogApplyPayload) {
    if (mode === 'create') {
      setSlotProgressions([...slotProgressions, progression], true)
      setDialogState(null)
      return
    }

    const current = slotProgressions.find((entry) => entry.id === progression.id)
    if (current === undefined) {
      setDialogState(null)
      return
    }

    const next = slotProgressions.map((entry) =>
      entry.id === progression.id ? progression : entry,
    )
    setSlotProgressions(next, true)
    setDialogState(null)
  }

  function handleDelete(id: string) {
    setSlotProgressions(
      slotProgressions.filter((entry) => entry.id !== id),
      true,
    )
    setConfirmDeleteId(null)
  }

  const editProgression =
    dialogState?.mode === 'edit'
      ? slotProgressions.find((entry) => entry.id === dialogState.progressionId)
      : undefined

  return (
    <>
      <section
        className={cn('min-w-0', fieldAnatomyStackVariants({ size }))}
        aria-labelledby="slot-progressions-heading"
      >
        <FormSectionHeader
          id="slot-progressions-heading"
          label="Slot progressions"
          headingScale="field"
          action={
            <ActionButton
              action="add"
              variant="outline"
              size="sm"
              onClick={() => {
                if (capContext.ok) setDialogState({ mode: 'create' })
              }}
            >
              Add progression
            </ActionButton>
          }
        />
        {showCapCaption ? (
          <Text variant="caption" as="p">
            {SLOT_PROGRESSION_SECTION_CAPTION}
          </Text>
        ) : null}
        <div className="flex flex-col gap-2">
          {slotProgressions.map((progression) => {
            const coverageCaption = formatSlotProgressionCoverageCaption(
              progression,
              effectiveMaxLevel,
            )

            return (
              <FeatureTableRow
                key={progression.id}
                title={progression.label}
                typeLabel={formatSlotProgressionFormatLabel(progression.kind)}
                editLabel="Edit table"
                editVariant="ghost"
                editAriaLabel={`Edit table for ${progression.label}`}
                onEdit={() => {
                  if (capContext.ok) {
                    setDialogState({ mode: 'edit', progressionId: progression.id })
                  }
                }}
                description={
                  <div className="flex flex-col gap-1">
                    <div className="hidden md:block">
                      <SlotProgressionRecoverySelect
                        progressionId={progression.id}
                        layout="inline"
                        value={progression.recovery.minimumRest}
                        onValueChange={(minimumRest) =>
                          updateProgressionRecovery(progression.id, minimumRest)
                        }
                      />
                    </div>
                    <div className="md:hidden">
                      <SlotProgressionRecoverySelect
                        progressionId={progression.id}
                        layout="stacked"
                        value={progression.recovery.minimumRest}
                        onValueChange={(minimumRest) =>
                          updateProgressionRecovery(progression.id, minimumRest)
                        }
                      />
                    </div>
                    {coverageCaption !== undefined ? (
                      <p className="text-style-caption">{coverageCaption}</p>
                    ) : null}
                  </div>
                }
                overflowActions={
                  isSeedSlotProgressionId(progression.id) ? undefined : (
                    <DetailOverflowMenu
                      triggerSize="icon-xs"
                      triggerLabel={`Actions for ${progression.label}`}
                      actions={[
                        {
                          id: 'delete',
                          label: 'Delete progression',
                          destructive: true,
                          onSelect: () => setConfirmDeleteId(progression.id),
                        },
                      ]}
                    />
                  )
                }
              />
            )
          })}
        </div>
      </section>

      {dialogState !== null &&
      capContext.ok &&
      (dialogState.mode === 'create' || editProgression !== undefined) ? (
        <SlotProgressionDialog
          open
          mode={dialogState.mode}
          progression={editProgression}
          existingProgressions={slotProgressions}
          maxCharacterLevel={maxCharacterLevel}
          capContext={{
            effectiveMaxLevel: capContext.effectiveMaxLevel,
            extendedTierName: capContext.extendedTierName,
          }}
          initialStep={dialogState.mode === 'create' ? 'details' : 'table'}
          onApply={handleDialogApply}
          onOpenChange={(open) => {
            if (!open) setDialogState(null)
          }}
        />
      ) : null}

      <ConfirmDialog
        open={confirmDeleteId !== null}
        onOpenChange={(open) => {
          if (!open) setConfirmDeleteId(null)
        }}
        headline="Delete slot progression?"
        description="Classes referencing this progression will need a new slot progression assignment."
        confirmLabel="Delete"
        confirmVariant="destructive"
        onConfirm={() => {
          if (confirmDeleteId !== null) handleDelete(confirmDeleteId)
        }}
      />
    </>
  )
}
