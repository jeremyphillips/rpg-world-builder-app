import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { FormProvider, useForm, useFormState } from 'react-hook-form'
import type { FieldPath, UseFormReturn } from 'react-hook-form'
import {
  formatFieldMessage,
  formatRestRecoveryLabel,
  type RestKind,
  type SlotProgression,
} from '@rpg/contracts'
import {
  Button,
  ConfirmDialog,
  DialogPanelScrollRegion,
  Modal,
  RadioCard,
  SelectField,
  TextField,
} from '@rpg/ui'
import {
  FormSectionHeader,
  FormSectionProvider,
  FormSessionBaselineProvider,
  useFormBodyUnsaved,
  useStandaloneFormBaseline,
} from '@rpg/ui/form'

import { TableBuilder } from '@/features/content/components/table-builder/table-builder'
import { TableBuilderExtendedProgressionDock } from '@/features/content/components/table-builder/modal/internal/extended-progression-dock'
import { TableBuilderHostConfigProvider } from '@/features/content/lib/table-builder/table-builder-host-context'
import { resolveTableBuilderFormSchema } from '@/features/content/lib/table-builder/resolve-table-builder-form-schema'
import type { TableBuilderFormValues } from '@/lib/table-builder/domain'
import type { TableBuilderHostConfig } from '@/lib/table-builder/domain'
import { useFormActionEnablement } from '@/lib/use-form-action-enablement'
import { useUnsavedChangesConfirm } from '@/lib/use-unsaved-changes-confirm'

import {
  applySlotProgressionDraft,
  allocateCustomSlotProgressionId,
  buildSlotProgressionDraft,
  buildSlotProgressionHostConfig,
  createCustomSlotProgression,
  createEmptySlotProgressionTableDraft,
  createSlotProgressionBuilderSession,
  defaultSlotProgressionRecovery,
  formatSlotProgressionFormatLabel,
  isDuplicateSlotProgressionLabel,
  SLOT_PROGRESSION_FORMAT_RADIO_OPTIONS,
  SLOT_PROGRESSION_RECOVERY_OPTIONS,
  slotProgressionDraftHasAuthoredTableWork,
  type SlotProgressionBuilderSession,
  type SlotProgressionTableKind,
} from '../lib/rules/character-configuration/slot-progression-field.lib'
import { isSeedSlotProgressionId } from '../lib/rules/character-configuration/spellcasting-progression-form-values'

const DETAILS_HEADLINE = 'Progression details'
const NAME_LABEL = 'Progression name'
const NAME_HINT =
  'This is the name you’ll choose when setting up a class, like Full caster or Pact Magic.'
const FORMAT_LABEL = 'Slot format'
const RECOVERY_LABEL = 'Slot recovery'
const CANCEL_LABEL = 'Cancel'
const CONTINUE_LABEL = 'Continue'
const BACK_LABEL = 'Back'
const DETAILS_LABEL = 'Details'
const ADD_PROGRESSION_LABEL = 'Add progression'
const APPLY_CHANGES_LABEL = 'Apply changes'
const CHANGE_FORMAT_HEADLINE = 'Change slot format?'
const CHANGE_FORMAT_DESCRIPTION = 'This clears the table you started.'

export type SlotProgressionDialogStep = 'details' | 'table'

export type SlotProgressionDialogMode = 'create' | 'edit'

export type SlotProgressionDialogApplyPayload = {
  mode: SlotProgressionDialogMode
  progression: SlotProgression
}

export type SlotProgressionDialogCapContext = {
  effectiveMaxLevel: number
  extendedTierName?: string
}

export type SlotProgressionDialogProps = {
  open: boolean
  mode: SlotProgressionDialogMode
  progression?: SlotProgression
  existingProgressions: readonly SlotProgression[]
  maxCharacterLevel: number
  capContext: SlotProgressionDialogCapContext
  initialStep?: SlotProgressionDialogStep
  onApply: (payload: SlotProgressionDialogApplyPayload) => void
  onOpenChange: (open: boolean) => void
}

type DetailsBaseline = {
  label: string
  kind: SlotProgressionTableKind
  recovery: RestKind
}

export type SlotProgressionTableSession = {
  progressionShell: SlotProgression
  session: SlotProgressionBuilderSession
  hostConfig: TableBuilderHostConfig
  initialDraft: TableBuilderFormValues
  remountKey: string
}

function buildTableSessionState(input: {
  progressionShell: SlotProgression
  capContext: SlotProgressionDialogCapContext
  maxCharacterLevel: number
  requirePositiveGrant: boolean
  seedProgression?: SlotProgression
}): SlotProgressionTableSession {
  const session = createSlotProgressionBuilderSession({
    progression: input.progressionShell,
    frozenEffectiveMaxLevel: input.capContext.effectiveMaxLevel,
    maxCharacterLevel: input.maxCharacterLevel,
    extendedTierName: input.capContext.extendedTierName,
    requirePositiveGrant: input.requirePositiveGrant,
  })

  const hostConfig = buildSlotProgressionHostConfig(session)
  const initialDraft =
    input.seedProgression !== undefined
      ? buildSlotProgressionDraft(input.seedProgression, {
          frozenEffectiveMaxLevel: input.capContext.effectiveMaxLevel,
          maxCharacterLevel: input.maxCharacterLevel,
          extendedTierName: input.capContext.extendedTierName,
        })
      : createEmptySlotProgressionTableDraft({
          progression: input.progressionShell,
          frozenEffectiveMaxLevel: input.capContext.effectiveMaxLevel,
          maxCharacterLevel: input.maxCharacterLevel,
          extendedTierName: input.capContext.extendedTierName,
        })

  return {
    progressionShell: input.progressionShell,
    session,
    hostConfig,
    initialDraft,
    remountKey: `${input.progressionShell.id}:${input.progressionShell.kind}:${input.requirePositiveGrant}:${input.progressionShell.label}`,
  }
}

function resolveProgressionShell(input: {
  mode: SlotProgressionDialogMode
  progression: SlotProgression | undefined
  customId: string
  label: string
  kind: SlotProgressionTableKind
  recovery: RestKind
}): SlotProgression {
  if (input.mode === 'edit' && input.progression !== undefined) {
    return { ...input.progression, label: input.label }
  }

  return createCustomSlotProgression({
    id: input.customId,
    label: input.label,
    kind: input.kind,
    recovery: { minimumRest: input.recovery },
  })
}

export function SlotProgressionDialog(props: SlotProgressionDialogProps) {
  if (!props.open) return null
  return <SlotProgressionDialogContent {...props} />
}

function SlotProgressionDialogContent({
  mode,
  progression,
  existingProgressions,
  maxCharacterLevel,
  capContext,
  initialStep = mode === 'create' ? 'details' : 'table',
  onApply,
  onOpenChange,
}: SlotProgressionDialogProps) {
  const builderFormId = useId()
  const nameFieldId = useId()
  const formatHeadingId = useId()
  const recoveryFieldId = useId()

  const [returnFocusElement] = useState(() => {
    if (typeof document === 'undefined') return null
    const active = document.activeElement
    return active instanceof HTMLElement ? active : null
  })

  const customIdRef = useRef(
    allocateCustomSlotProgressionId(existingProgressions.map((entry) => entry.id)),
  )

  const initialLabel = mode === 'edit' && progression !== undefined ? progression.label : ''
  const initialKind: SlotProgressionTableKind =
    mode === 'edit' && progression !== undefined ? progression.kind : 'leveled'
  const initialRecovery: RestKind =
    mode === 'create'
      ? defaultSlotProgressionRecovery(initialKind).minimumRest
      : (progression?.recovery.minimumRest ?? 'long')

  const detailsBaselineRef = useRef<DetailsBaseline>({
    label: initialLabel,
    kind: initialKind,
    recovery: initialRecovery,
  })

  const [step, setStep] = useState<SlotProgressionDialogStep>(initialStep)
  const [label, setLabel] = useState(initialLabel)
  const [kind, setKind] = useState<SlotProgressionTableKind>(initialKind)
  const [recovery, setRecovery] = useState<RestKind>(initialRecovery)
  const [recoveryTouched, setRecoveryTouched] = useState(false)
  const [nameError, setNameError] = useState<string | undefined>(undefined)
  const [pendingKind, setPendingKind] = useState<SlotProgressionTableKind | null>(null)
  const [formatConfirmOpen, setFormatConfirmOpen] = useState(false)
  const [tableDirty, setTableDirty] = useState(false)
  const persistedTableDraftRef = useRef<TableBuilderFormValues | null>(null)

  const isCustomEdit =
    mode === 'edit' && progression !== undefined && !isSeedSlotProgressionId(progression.id)

  const initialTableSession = useMemo((): SlotProgressionTableSession | null => {
    if (mode !== 'edit' || progression === undefined || initialStep !== 'table') return null
    const shell = progression
    return buildTableSessionState({
      progressionShell: shell,
      capContext,
      maxCharacterLevel,
      requirePositiveGrant: false,
      seedProgression: progression,
    })
  }, [mode, progression, initialStep, capContext, maxCharacterLevel])

  const [tableSession, setTableSession] = useState<SlotProgressionTableSession | null>(
    initialTableSession,
  )

  const trimmedLabel = label.trim()

  const detailsDirty =
    trimmedLabel !== detailsBaselineRef.current.label.trim() ||
    kind !== detailsBaselineRef.current.kind ||
    (mode === 'create' && recovery !== detailsBaselineRef.current.recovery)

  const isDirty = detailsDirty || tableDirty

  const unsavedChanges = useUnsavedChangesConfirm({ isDirty })

  const continueDisabled =
    trimmedLabel === '' ||
    isDuplicateSlotProgressionLabel(
      trimmedLabel,
      existingProgressions,
      mode === 'edit' ? progression?.id : undefined,
    )

  function requestClose() {
    unsavedChanges.request(() => onOpenChange(false))
  }

  function validateName(): boolean {
    if (trimmedLabel === '') {
      setNameError('Enter a progression name.')
      return false
    }
    if (
      isDuplicateSlotProgressionLabel(
        trimmedLabel,
        existingProgressions,
        mode === 'edit' ? progression?.id : undefined,
      )
    ) {
      setNameError('This name is already in use.')
      return false
    }
    setNameError(undefined)
    return true
  }

  function buildShellForTable() {
    return resolveProgressionShell({
      mode,
      progression,
      customId: customIdRef.current,
      label: trimmedLabel,
      kind,
      recovery,
    })
  }

  function ensureTableSession(requirePositiveGrant: boolean) {
    const shell = buildShellForTable()
    const persistedDraft = persistedTableDraftRef.current

    const session =
      persistedDraft !== null
        ? (() => {
            const built = buildTableSessionState({
              progressionShell: shell,
              capContext,
              maxCharacterLevel,
              requirePositiveGrant,
            })
            built.initialDraft = { ...persistedDraft, name: trimmedLabel }
            return built
          })()
        : buildTableSessionState({
            progressionShell: shell,
            capContext,
            maxCharacterLevel,
            requirePositiveGrant,
            seedProgression:
              mode === 'edit' && progression !== undefined
                ? { ...progression, label: trimmedLabel }
                : undefined,
          })

    setTableSession(session)
    setTableDirty(false)
  }

  function applyKindChange(
    nextKind: SlotProgressionTableKind,
    options?: { resetRecoveryToDefault?: boolean },
  ) {
    setKind(nextKind)
    const resetRecovery = options?.resetRecoveryToDefault === true
    const nextRecovery = resetRecovery
      ? defaultSlotProgressionRecovery(nextKind).minimumRest
      : recoveryTouched
        ? recovery
        : defaultSlotProgressionRecovery(nextKind).minimumRest
    if (resetRecovery) {
      setRecoveryTouched(false)
    }
    setRecovery(nextRecovery)

    if (tableSession !== null) {
      const shell = resolveProgressionShell({
        mode,
        progression,
        customId: customIdRef.current,
        label: trimmedLabel === '' ? (progression?.label ?? '') : trimmedLabel,
        kind: nextKind,
        recovery: nextRecovery,
      })
      persistedTableDraftRef.current = null
      setTableSession(
        buildTableSessionState({
          progressionShell: shell,
          capContext,
          maxCharacterLevel,
          requirePositiveGrant: tableSession.session.requirePositiveGrant,
        }),
      )
      setTableDirty(false)
    }
  }

  function resolvePersistedOrSessionDraft(): TableBuilderFormValues | null {
    if (persistedTableDraftRef.current !== null) return persistedTableDraftRef.current
    if (tableSession !== null) return tableSession.initialDraft
    return null
  }

  function handleKindChange(nextKind: SlotProgressionTableKind) {
    if (nextKind === kind) return

    const draftSnapshot = resolvePersistedOrSessionDraft()
    const hasTableWork =
      draftSnapshot !== null ? slotProgressionDraftHasAuthoredTableWork(draftSnapshot) : false

    if (hasTableWork) {
      setPendingKind(nextKind)
      setFormatConfirmOpen(true)
      return
    }

    applyKindChange(nextKind)
  }

  function handleContinueFromDetails() {
    if (!validateName()) return
    ensureTableSession(true)
    setStep('table')
  }

  function handleDetailsContinueFromEdit() {
    if (!validateName()) return
    const shell = tableSession?.progressionShell ?? buildShellForTable()
    const persistedDraft = persistedTableDraftRef.current

    if (persistedDraft !== null) {
      const built = buildTableSessionState({
        progressionShell: { ...shell, label: trimmedLabel },
        capContext,
        maxCharacterLevel,
        requirePositiveGrant: tableSession?.session.requirePositiveGrant ?? false,
      })
      built.initialDraft = { ...persistedDraft, name: trimmedLabel }
      setTableSession(built)
    } else if (tableSession !== null) {
      setTableSession({
        ...tableSession,
        progressionShell: { ...tableSession.progressionShell, label: trimmedLabel },
        initialDraft: { ...tableSession.initialDraft, name: trimmedLabel },
        remountKey: `${tableSession.progressionShell.id}:${tableSession.progressionShell.kind}:${tableSession.session.requirePositiveGrant}:${trimmedLabel}`,
      })
    }
    setStep('table')
  }

  function handlePersistTableDraft(draft: TableBuilderFormValues) {
    persistedTableDraftRef.current = draft
  }

  function handleNameKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key !== 'Enter') return
    event.preventDefault()
    if (continueDisabled) return
    if (mode === 'create') {
      handleContinueFromDetails()
      return
    }
    handleDetailsContinueFromEdit()
  }

  function handleTableApply(draft: TableBuilderFormValues) {
    if (tableSession === null) return

    if (!validateName()) {
      setStep('details')
      return
    }

    const draftValidation = tableSession.hostConfig.validateDraftBeforeSave?.({ draft })
    if (draftValidation !== undefined && !draftValidation.valid) {
      return { valid: false as const, errors: draftValidation.errors }
    }

    const shell = {
      ...tableSession.progressionShell,
      label: trimmedLabel,
      recovery:
        mode === 'create'
          ? { minimumRest: recovery }
          : (progression?.recovery ?? tableSession.progressionShell.recovery),
    }

    const rowsApplied = applySlotProgressionDraft(shell, draft, tableSession.session)

    onApply({
      mode,
      progression: rowsApplied,
    })
    unsavedChanges.runTrusted(() => onOpenChange(false))
    return { valid: true as const }
  }

  const recoveryLabel = formatRestRecoveryLabel({ minimumRest: recovery })
  const tableDescription =
    mode === 'create'
      ? `${formatSlotProgressionFormatLabel(kind)} · ${recoveryLabel}`
      : progression !== undefined
        ? `${formatSlotProgressionFormatLabel(progression.kind)} · ${formatRestRecoveryLabel(progression.recovery)}`
        : undefined

  return (
    <>
      <Modal.Root
        open
        onOpenChange={(nextOpen) => {
          if (!nextOpen) requestClose()
        }}
      >
        <Modal.Content
          size="xl"
          layout="stable"
          stableSize="tall"
          onCloseAutoFocus={(event) => {
            if (!(returnFocusElement instanceof HTMLElement)) return
            event.preventDefault()
            returnFocusElement.focus()
          }}
        >
          {step === 'details' ? (
            <>
              <Modal.Header headline={DETAILS_HEADLINE} />
              <Modal.Body stableBody>
                <DialogPanelScrollRegion inset="innerLeading">
                  <div className="flex flex-col gap-4">
                    <TextField
                      id={nameFieldId}
                      label={NAME_LABEL}
                      hint={NAME_HINT}
                      value={label}
                      onChange={(event) => {
                        setLabel(event.target.value)
                        setNameError(undefined)
                      }}
                      onKeyDown={handleNameKeyDown}
                      size="md"
                      required
                      autoFocus
                      error={nameError ? formatFieldMessage(nameError) : undefined}
                      invalid={nameError !== undefined}
                    />

                    <div className="flex flex-col gap-3">
                      <FormSectionHeader
                        id={formatHeadingId}
                        label={FORMAT_LABEL}
                        headingScale="field"
                      />
                      <RadioCard
                        idPrefix="slot-progression-format"
                        aria-labelledby={formatHeadingId}
                        density="compact"
                        value={kind}
                        onValueChange={(value) =>
                          handleKindChange(value as SlotProgressionTableKind)
                        }
                        options={[...SLOT_PROGRESSION_FORMAT_RADIO_OPTIONS]}
                        disabled={mode === 'edit'}
                      />
                    </div>

                    {mode === 'create' ? (
                      <SelectField
                        id={recoveryFieldId}
                        label={RECOVERY_LABEL}
                        size="md"
                        value={recovery}
                        options={[...SLOT_PROGRESSION_RECOVERY_OPTIONS]}
                        onValueChange={(value) => {
                          if (value === 'short' || value === 'long') {
                            setRecovery(value)
                            setRecoveryTouched(true)
                          }
                        }}
                      />
                    ) : null}
                  </div>
                </DialogPanelScrollRegion>
              </Modal.Body>
              <Modal.Footer>
                <Modal.FooterActions>
                  <Button type="button" variant="outline" onClick={requestClose}>
                    {CANCEL_LABEL}
                  </Button>
                  <Button
                    type="button"
                    variant="primary"
                    disabled={continueDisabled}
                    onClick={() => {
                      if (mode === 'create') {
                        handleContinueFromDetails()
                        return
                      }
                      handleDetailsContinueFromEdit()
                    }}
                  >
                    {CONTINUE_LABEL}
                  </Button>
                </Modal.FooterActions>
              </Modal.Footer>
            </>
          ) : tableSession ? (
            <SlotProgressionTableStep
              key={tableSession.remountKey}
              mode={mode}
              tableSession={tableSession}
              builderFormId={builderFormId}
              headline={trimmedLabel || NAME_LABEL}
              description={tableDescription}
              isCustomEdit={isCustomEdit}
              onRequestClose={requestClose}
              onBack={() => setStep('details')}
              onPersistDraft={handlePersistTableDraft}
              onDirtyChange={setTableDirty}
              onApply={handleTableApply}
            />
          ) : (
            <>
              <Modal.Header headline={DETAILS_HEADLINE} />
              <Modal.Body stableBody>
                <DialogPanelScrollRegion inset="innerLeading">
                  <p>Continue from progression details to edit the table.</p>
                </DialogPanelScrollRegion>
              </Modal.Body>
            </>
          )}
        </Modal.Content>
      </Modal.Root>

      {unsavedChanges.dialog}

      <ConfirmDialog
        open={formatConfirmOpen}
        onOpenChange={setFormatConfirmOpen}
        headline={CHANGE_FORMAT_HEADLINE}
        description={CHANGE_FORMAT_DESCRIPTION}
        confirmLabel="Change format"
        confirmVariant="destructive"
        onConfirm={() => {
          setFormatConfirmOpen(false)
          if (pendingKind !== null) {
            applyKindChange(pendingKind, { resetRecoveryToDefault: true })
            setPendingKind(null)
          }
        }}
        onCancel={() => {
          setPendingKind(null)
        }}
      />
    </>
  )
}

type SlotProgressionTableStepProps = {
  mode: SlotProgressionDialogMode
  tableSession: SlotProgressionTableSession
  builderFormId: string
  headline: string
  description: string | undefined
  isCustomEdit: boolean
  onRequestClose: () => void
  onBack: () => void
  onPersistDraft: (draft: TableBuilderFormValues) => void
  onDirtyChange: (dirty: boolean) => void
  onApply: (
    draft: TableBuilderFormValues,
  ) =>
    | { valid: false; errors: Array<{ path: string; message: string }> }
    | { valid: true }
    | undefined
}

function SlotProgressionTableStep({
  mode,
  tableSession,
  builderFormId,
  headline,
  description,
  isCustomEdit,
  onRequestClose,
  onBack,
  onPersistDraft,
  onDirtyChange,
  onApply,
}: SlotProgressionTableStepProps) {
  const form = useForm<TableBuilderFormValues>({
    resolver: zodResolver(resolveTableBuilderFormSchema(tableSession.hostConfig)),
    defaultValues: tableSession.initialDraft,
    mode: 'onSubmit',
  })

  const sessionBaseline = useStandaloneFormBaseline(form, tableSession.initialDraft)
  const tableDirty = useFormBodyUnsaved({ control: form.control })
  const { isSubmitting } = useFormState({ control: form.control })
  const actionEnablement = useFormActionEnablement({
    mode,
    pending: isSubmitting,
    control: form.control,
  })

  useEffect(() => {
    onDirtyChange(tableDirty)
  }, [onDirtyChange, tableDirty])

  const submitDisabled = actionEnablement.submitDisabled

  const handleSubmit = form.handleSubmit((draft) => {
    const result = onApply(draft)
    if (result !== undefined && !result.valid) {
      result.errors.forEach(({ path, message }) => {
        form.setError(path as FieldPath<TableBuilderFormValues>, {
          type: 'manual',
          message,
        })
      })
    }
  })

  return (
    <>
      <Modal.Header headline={headline} description={description} />
      <Modal.Body stableBody>
        <FormSessionBaselineProvider value={sessionBaseline}>
          <FormProvider {...form}>
            <TableBuilderHostConfigProvider config={tableSession.hostConfig}>
              <div className="relative flex min-h-0 flex-1 flex-col">
                <DialogPanelScrollRegion inset="innerLeading" viewportClassName="pb-0">
                  <form
                    id={builderFormId}
                    onSubmit={(event: FormEvent<HTMLFormElement>) => {
                      event.preventDefault()
                      void handleSubmit()
                    }}
                    noValidate
                  >
                    <FormSectionProvider density="compact">
                      <TableBuilder
                        form={form as UseFormReturn<TableBuilderFormValues>}
                        config={tableSession.hostConfig}
                        mode={mode}
                        withProviders={false}
                      />
                    </FormSectionProvider>
                  </form>
                </DialogPanelScrollRegion>
                <TableBuilderExtendedProgressionDock />
              </div>
            </TableBuilderHostConfigProvider>
          </FormProvider>
        </FormSessionBaselineProvider>
      </Modal.Body>
      <Modal.Footer>
        <Modal.FooterActions>
          {mode === 'create' ? (
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                onPersistDraft(form.getValues())
                onBack()
              }}
            >
              {BACK_LABEL}
            </Button>
          ) : null}
          {isCustomEdit ? (
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                onPersistDraft(form.getValues())
                onBack()
              }}
            >
              {DETAILS_LABEL}
            </Button>
          ) : null}
          <Button type="button" variant="outline" onClick={onRequestClose}>
            {CANCEL_LABEL}
          </Button>
          <Button variant="primary" type="submit" form={builderFormId} disabled={submitDisabled}>
            {mode === 'create' ? ADD_PROGRESSION_LABEL : APPLY_CHANGES_LABEL}
          </Button>
        </Modal.FooterActions>
      </Modal.Footer>
    </>
  )
}
