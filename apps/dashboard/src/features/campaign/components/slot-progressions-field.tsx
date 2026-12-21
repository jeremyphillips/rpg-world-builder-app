import { useId, useState } from 'react'
import { useController, useFormContext, useWatch } from 'react-hook-form'
import {
  ActionButton,
  Button,
  ConfirmDialog,
  Panel,
  SelectField,
  Text,
  TextField,
  cn,
  fieldAnatomyStackVariants,
} from '@rpg/ui'
import type { RestKind } from '@rpg/contracts'
import { FormSectionHeader, useFieldPresentationSize } from '@rpg/ui/form'
import type { SlotProgression } from '@rpg/contracts'

import { TableBuilderModal } from '@/lib/table-builder/ui'
import type { TableBuilderFormValues } from '@/lib/table-builder/domain'
import type { TableBuilderHostConfig } from '@/lib/table-builder/domain'
import { DetailOverflowMenu, FeatureTableRow } from '@/features/content'

import {
  applySlotProgressionDraft,
  applySlotProgressionRecovery,
  buildSlotProgressionDraft,
  buildSlotProgressionHostConfig,
  createCustomSlotProgression,
  createSlotProgressionBuilderSession,
  defaultSlotProgressionRecovery,
  formatSlotProgressionMetadata,
  resolveSlotProgressionBuilderCapContext,
  SLOT_PROGRESSION_RECOVERY_OPTIONS,
  SLOT_PROGRESSION_SECTION_CAPTION,
  slotProgressionsStructurallyEqual,
  type SlotProgressionBuilderSession,
  type SlotProgressionTableKind,
} from '../lib/rules/character-configuration/slot-progression-field.lib'
import type { SpellcastingProgressionFormState } from '../lib/rules/character-configuration/spellcasting-progression-form-values'
import { isSeedSlotProgressionId } from '../lib/rules/character-configuration/spellcasting-progression-form-values'

type SlotModalState =
  | { mode: 'edit'; id: string }
  | { mode: 'create'; label: string; kind: SlotProgressionTableKind }

type SpellcastingRulesFormSlice = SpellcastingProgressionFormState & {
  maxCharacterLevel: number
  extendedProgressionEnabled: boolean
  extendedMaxLevel?: number
  extendedTierName?: string
}

type FrozenSlotBuilderSession = {
  modalState: SlotModalState
  builderSession: SlotProgressionBuilderSession
  hostConfig: TableBuilderHostConfig
  initialDraft: TableBuilderFormValues
}

function slugifyId(label: string): string {
  const slug = label
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return slug.length > 0 ? slug : 'custom'
}

// fallow-ignore-next-line complexity
export function SlotProgressionsField() {
  const createLabelId = useId()
  const createRecoveryId = useId()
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

  const [modalState, setModalState] = useState<SlotModalState | null>(null)
  const [frozenBuilder, setFrozenBuilder] = useState<FrozenSlotBuilderSession | null>(null)
  const [createLabelDraft, setCreateLabelDraft] = useState('')
  const [createKindDraft, setCreateKindDraft] = useState<SlotProgressionTableKind>('leveled')
  const [createRecoveryDraft, setCreateRecoveryDraft] = useState<RestKind>('long')
  const [showCreateForm, setShowCreateForm] = useState(false)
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

  function openSlotBuilder(state: SlotModalState, progression: SlotProgression) {
    if (!capContext.ok) return

    const builderSession = createSlotProgressionBuilderSession({
      progression,
      frozenEffectiveMaxLevel: capContext.effectiveMaxLevel,
      maxCharacterLevel,
      extendedTierName: capContext.extendedTierName,
      requirePositiveGrant: state.mode === 'create',
    })

    setFrozenBuilder({
      modalState: state,
      builderSession,
      hostConfig: buildSlotProgressionHostConfig(builderSession),
      initialDraft: buildSlotProgressionDraft(progression, {
        frozenEffectiveMaxLevel: capContext.effectiveMaxLevel,
        maxCharacterLevel,
        extendedTierName: capContext.extendedTierName,
      }),
    })
    setModalState(state)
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

  function handleSaveDraft(draft: TableBuilderFormValues) {
    if (frozenBuilder === null) return

    if (frozenBuilder.modalState.mode === 'edit') {
      const current = slotProgressions.find((entry) => entry.id === frozenBuilder.modalState.id)
      if (current === undefined) return
      const nextProgression = applySlotProgressionDraft(
        current,
        draft,
        frozenBuilder.builderSession,
      )
      const next = slotProgressions.map((entry) =>
        entry.id === frozenBuilder.modalState.id ? nextProgression : entry,
      )
      setSlotProgressions(next, true)
      return
    }

    if (frozenBuilder.modalState.mode === 'create') {
      const created = createCustomSlotProgression({
        id: `custom:${slugifyId(frozenBuilder.modalState.label)}`,
        label: frozenBuilder.modalState.label,
        kind: frozenBuilder.modalState.kind,
        recovery: { minimumRest: createRecoveryDraft },
      })
      const nextProgression = applySlotProgressionDraft(
        created,
        draft,
        frozenBuilder.builderSession,
      )
      setSlotProgressions([...slotProgressions, nextProgression], true)
    }
  }

  function handleCreateCustom() {
    const label = createLabelDraft.trim()
    if (label === '') return
    setShowCreateForm(false)
    const shell = createCustomSlotProgression({
      id: 'draft',
      label,
      kind: createKindDraft,
      recovery: { minimumRest: createRecoveryDraft },
    })
    openSlotBuilder({ mode: 'create', label, kind: createKindDraft }, shell)
    setCreateLabelDraft('')
  }

  function handleDelete(id: string) {
    setSlotProgressions(
      slotProgressions.filter((entry) => entry.id !== id),
      true,
    )
    setConfirmDeleteId(null)
  }

  function closeModal() {
    setModalState(null)
    setFrozenBuilder(null)
  }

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
              onClick={() => setShowCreateForm(true)}
            >
              Add custom
            </ActionButton>
          }
        />
        {showCapCaption ? (
          <Text variant="caption" as="p">
            {SLOT_PROGRESSION_SECTION_CAPTION}
          </Text>
        ) : null}
        <div className="flex flex-col gap-2">
          {slotProgressions.map((progression) => (
            <FeatureTableRow
              key={progression.id}
              title={progression.label}
              metadata={formatSlotProgressionMetadata(progression, effectiveMaxLevel)}
              typeLabel={progression.kind === 'pact' ? 'Pact' : 'Leveled'}
              editLabel="Edit table"
              onEdit={() => {
                if (capContext.ok) {
                  openSlotBuilder({ mode: 'edit', id: progression.id }, progression)
                }
              }}
              description={
                <SelectField
                  id={`${progression.id}-recovery`}
                  label="Slot recovery"
                  size="sm"
                  value={progression.recovery.minimumRest}
                  options={[...SLOT_PROGRESSION_RECOVERY_OPTIONS]}
                  onValueChange={(value) => {
                    if (value === 'short' || value === 'long') {
                      updateProgressionRecovery(progression.id, value)
                    }
                  }}
                />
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
          ))}
        </div>
      </section>

      {showCreateForm ? (
        <Panel tone="faint" density="comfortable" className="flex flex-col gap-3">
          <TextField
            id={createLabelId}
            label="Progression label"
            value={createLabelDraft}
            onChange={(event) => setCreateLabelDraft(event.target.value)}
            size="sm"
            required
          />
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              size="sm"
              variant={createKindDraft === 'leveled' ? 'primary' : 'outline'}
              onClick={() => {
                setCreateKindDraft('leveled')
                setCreateRecoveryDraft(defaultSlotProgressionRecovery('leveled').minimumRest)
              }}
            >
              Leveled
            </Button>
            <Button
              type="button"
              size="sm"
              variant={createKindDraft === 'pact' ? 'primary' : 'outline'}
              onClick={() => {
                setCreateKindDraft('pact')
                setCreateRecoveryDraft(defaultSlotProgressionRecovery('pact').minimumRest)
              }}
            >
              Pact
            </Button>
          </div>
          <SelectField
            id={createRecoveryId}
            label="Slot recovery"
            size="sm"
            value={createRecoveryDraft}
            options={[...SLOT_PROGRESSION_RECOVERY_OPTIONS]}
            onValueChange={(value) => {
              if (value === 'short' || value === 'long') {
                setCreateRecoveryDraft(value)
              }
            }}
          />
          <div className="flex gap-2">
            <Button variant="primary" type="button" size="sm" onClick={handleCreateCustom}>
              Continue
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => setShowCreateForm(false)}
            >
              Cancel
            </Button>
          </div>
        </Panel>
      ) : null}

      {modalState && frozenBuilder ? (
        <TableBuilderModal
          key={`${frozenBuilder.modalState.mode}-${frozenBuilder.modalState.mode === 'edit' ? frozenBuilder.modalState.id : frozenBuilder.modalState.label}`}
          open
          mode={modalState.mode === 'create' ? 'create' : 'edit'}
          config={frozenBuilder.hostConfig}
          initialDraft={frozenBuilder.initialDraft}
          onOpenChange={(open) => {
            if (!open) closeModal()
          }}
          onSaveDraft={handleSaveDraft}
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
