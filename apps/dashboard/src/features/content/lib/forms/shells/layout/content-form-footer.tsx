import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import type { UseFormReturn, FieldValues } from 'react-hook-form'
import { Button, SemanticText, Text } from '@rpg/ui'
import {
  FormFooterActions,
  useFormBodyUnsaved,
  useFormUiContext,
  useSchemaFormSubmit,
} from '@rpg/ui/form'

import {
  FormUnsavedChangesGuard,
  type FormLeaveGuardInFormNavigation,
  type UnsavedChangesConfirmController,
} from '@/lib/form-unsaved-changes-guard'
import { useUnsavedChangesConfirm } from '@/lib/use-unsaved-changes-confirm'
import { composeFormLeaveDirty } from '@/lib/form-leave-dirty'
import { useSubclassUnsavedEditsBlocking } from '@/features/content/classes/hooks/use-subclass-unsaved-edits'

import { resolveContentFormFooterPresentation } from './content-form-footer.lib'
import { useContentFormWriteGateReason } from './content-form-write-gate'
import { useContentFormActionState } from './use-content-form-action-state'
import type { ContentSaveActionState } from '../session/use-content-save-session'
import {
  useArmorClassAuthoringSave,
  useArmorClassRulesStale,
} from '../session/armor-class-authoring-session.lib'
import {
  isFormSaveLifecycleProbeEnabled,
  registerFormSaveLifecycleDirtyComposition,
} from '../../save-diagnostics/form-save-lifecycle-probe.lib'

const DISCARD_CHANGES_LABEL = 'Discard changes'
const CANCEL_LABEL = 'Cancel'
const SAVE_DRAFT_LABEL = 'Save draft'
const SAVING_DRAFT_LABEL = 'Saving draft…'
const SAVING_LABEL = 'Saving…'

function CreateCancelButton({ backHref, pending }: { backHref?: string; pending: boolean }) {
  const navigate = useNavigate()

  return (
    <Button
      type="button"
      variant="outline"
      disabled={pending}
      onClick={() => {
        if (backHref) navigate(backHref)
      }}
    >
      {CANCEL_LABEL}
    </Button>
  )
}

function ContentEditDiscardButton<TFieldValues extends FieldValues>({
  actionState,
  form,
  discardDisabled,
  resetValidationPresentation,
}: {
  actionState?: ContentSaveActionState
  form: UseFormReturn<TFieldValues>
  discardDisabled: boolean
  resetValidationPresentation: () => void
}) {
  return (
    <Button
      type="button"
      variant="outline"
      disabled={discardDisabled}
      onClick={() => {
        if (actionState) {
          actionState.discard()
          return
        }
        form.reset()
        resetValidationPresentation()
      }}
    >
      {DISCARD_CHANGES_LABEL}
    </Button>
  )
}

function ContentEditSaveButton({
  submitDisabled,
  pending,
  pendingLabel,
  submitLabel,
  onSave,
}: {
  submitDisabled: boolean
  pending: boolean
  pendingLabel: string
  submitLabel: string
  onSave: () => void
}) {
  return (
    <Button type="button" disabled={submitDisabled || pending} onClick={onSave}>
      {pending ? pendingLabel : submitLabel}
    </Button>
  )
}

function ContentCreateFooterSecondary<TFieldValues extends FieldValues>({
  backHref,
  createPending,
  submitDisabled: _submitDisabled,
  saveDraftDisabled,
  saveDraftPending,
  onSaveDraft,
}: {
  backHref?: string
  createPending: boolean
  submitDisabled: boolean
  saveDraftDisabled: boolean
  saveDraftPending: boolean
  onSaveDraft?: (values: TFieldValues, form: UseFormReturn<TFieldValues>) => void | Promise<void>
}) {
  const schemaFormSubmit = useSchemaFormSubmit<TFieldValues>()

  return (
    <>
      <CreateCancelButton backHref={backHref} pending={createPending} />
      {onSaveDraft ? (
        <Button
          type="button"
          variant="outline"
          disabled={saveDraftDisabled}
          onClick={() => schemaFormSubmit?.requestSubmit(onSaveDraft)}
        >
          {saveDraftPending ? SAVING_DRAFT_LABEL : SAVE_DRAFT_LABEL}
        </Button>
      ) : null}
    </>
  )
}

export interface ContentFormFooterProps<TFieldValues extends FieldValues> {
  mode: 'create' | 'edit'
  form: UseFormReturn<TFieldValues>
  backHref?: string
  submitLabel: string
  pendingLabel?: string
  pending: boolean
  /** Route guard only — excludes client `isSubmitting` so validation tab navigation can proceed. */
  leaveGuardPending?: boolean
  onSaveDraft?: (values: TFieldValues, form: UseFormReturn<TFieldValues>) => void | Promise<void>
  saveDraftPending?: boolean
  /** Unified save session for edit mode — body + campaign access. */
  actionState?: ContentSaveActionState
  /** Additive leave-guard extras (e.g. campaign access draft on create). */
  extraUnsavedEdits?: boolean
  /** Called when the leave-guard controller is ready — use `runTrusted` after successful create. */
  onLeaveGuardReady?: (guard: Pick<UnsavedChangesConfirmController, 'runTrusted'>) => void
  /** Content tabbed shells — in-form `?tab=` navigation while dirty. */
  inFormNavigation?: FormLeaveGuardInFormNavigation
}

// fallow-ignore-next-line complexity
export function ContentFormFooter<TFieldValues extends FieldValues>({
  mode,
  form,
  backHref,
  submitLabel,
  pendingLabel = mode === 'create' ? 'Publishing…' : SAVING_LABEL,
  pending,
  leaveGuardPending,
  onSaveDraft,
  saveDraftPending = false,
  actionState,
  extraUnsavedEdits = false,
  onLeaveGuardReady,
  inFormNavigation,
}: ContentFormFooterProps<TFieldValues>) {
  const fallbackActionState = useContentFormActionState({ mode, pending })
  const rulesStale = useArmorClassRulesStale()
  const { saveWithoutDirty } = useArmorClassAuthoringSave()
  const strictWriteGateReason = useContentFormWriteGateReason('strict')
  const resolvedActionState = actionState ?? fallbackActionState
  const submitDisabled =
    resolvedActionState.submitDisabled || rulesStale || strictWriteGateReason !== null
  const createPending = pending || saveDraftPending
  const bodyDirty = useFormBodyUnsaved({ control: form.control })
  const subclassEdits = useSubclassUnsavedEditsBlocking()
  const isDirty = composeFormLeaveDirty({ bodyDirty, extraUnsavedEdits, subclassEdits })
  const discardGuard = useUnsavedChangesConfirm({ isDirty })
  const { resetValidationPresentation } = useFormUiContext()
  const leavePending = leaveGuardPending ?? (mode === 'create' ? createPending : pending)

  useEffect(() => {
    onLeaveGuardReady?.({ runTrusted: discardGuard.runTrusted })
  }, [discardGuard.runTrusted, onLeaveGuardReady])

  useEffect(() => {
    if (!isFormSaveLifecycleProbeEnabled()) {
      return undefined
    }
    return registerFormSaveLifecycleDirtyComposition(form as UseFormReturn<FieldValues>, () => ({
      bodyDirty,
      subclassEdits,
      campaignAccessDirty: extraUnsavedEdits,
      saveWithoutDirty,
    }))
  }, [bodyDirty, subclassEdits, extraUnsavedEdits, saveWithoutDirty, form])

  const presentation = resolveContentFormFooterPresentation({
    mode,
    submitLabel,
    pendingLabel,
  })

  const secondary =
    mode === 'create' ? (
      <ContentCreateFooterSecondary
        backHref={backHref}
        createPending={createPending}
        submitDisabled={submitDisabled}
        saveDraftDisabled={resolvedActionState.submitDisabled || rulesStale || saveDraftPending}
        saveDraftPending={saveDraftPending}
        onSaveDraft={onSaveDraft}
      />
    ) : (
      <ContentEditDiscardButton
        actionState={actionState}
        form={form}
        discardDisabled={resolvedActionState.discardDisabled}
        resetValidationPresentation={resetValidationPresentation}
      />
    )

  const submitButton =
    mode === 'edit' && actionState ? (
      <ContentEditSaveButton
        submitDisabled={submitDisabled}
        pending={pending}
        pendingLabel={pendingLabel}
        submitLabel={submitLabel}
        onSave={() => void actionState.save()}
      />
    ) : undefined

  return (
    <>
      {discardGuard.dialog}
      <FormUnsavedChangesGuard
        discardGuard={discardGuard}
        inFormNavigation={inFormNavigation}
        pending={leavePending}
        renderDialog={false}
      />
      {strictWriteGateReason ? (
        <Text as="span" variant="supporting">
          <SemanticText tone="warning">{strictWriteGateReason}</SemanticText>
        </Text>
      ) : null}
      <FormFooterActions
        secondary={secondary}
        pending={pending}
        submitDisabled={submitDisabled}
        secondaryDisabled={createPending}
        isSuccess={presentation.isSuccess}
        submitLabel={presentation.submitLabel}
        pendingLabel={presentation.pendingLabel}
        successMessage={presentation.successMessage}
        submitButton={submitButton}
      />
    </>
  )
}
