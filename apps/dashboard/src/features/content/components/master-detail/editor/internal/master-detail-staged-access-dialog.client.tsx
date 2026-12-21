'use client'

import { useCallback, useMemo, useState, type RefObject } from 'react'
import { FormProvider, useForm, useFormContext } from 'react-hook-form'
import { contentCampaignAccessPatchSchema } from '@rpg/contracts'
import { Button, Modal } from '@rpg/ui'
import { FormItems, type FormItem } from '@rpg/ui/form'

import { toCampaignAccessPatch } from '../../../../lib/campaign-access/campaign-access-state'
import { CAMPAIGN_ACCESS_SECTION_LEGEND } from '../../../../lib/campaign-access/campaign-access-labels'

function readRowValues(
  getValues: (name: string) => unknown,
  namePrefix: string,
): Record<string, unknown> {
  const value = getValues(namePrefix)
  if (value == null || typeof value !== 'object' || Array.isArray(value)) return {}
  return { ...(value as Record<string, unknown>) }
}

function draftsEqual(left: Record<string, unknown>, right: Record<string, unknown>): boolean {
  return JSON.stringify(left) === JSON.stringify(right)
}

function isStagedCampaignAccessDraftValid(values: Record<string, unknown>): boolean {
  if (!('visibilityMode' in values) || !('participantIds' in values)) return true
  const patch = toCampaignAccessPatch({
    available: values.available as boolean | undefined,
    visibilityMode: values.visibilityMode as never,
    participantIds: (values.participantIds as string[] | undefined) ?? [],
  })
  if (patch.available === false) return true
  return contentCampaignAccessPatchSchema.safeParse(patch).success
}

export type MasterDetailStagedAccessDialogProps = {
  dialogRef: RefObject<HTMLDivElement | null>
  namePrefix: string
  idPrefix: string
  fieldId: string
  formItems: FormItem[]
  rowTitle?: string
  enableIntentRef?: RefObject<boolean>
}

/** Staged campaign access editor — isolated draft per open; Apply commits to the parent row only. */
export function MasterDetailStagedAccessDialog({
  dialogRef,
  namePrefix,
  idPrefix,
  fieldId,
  formItems,
  rowTitle,
  enableIntentRef,
}: MasterDetailStagedAccessDialogProps) {
  const parent = useFormContext()
  const [open, setOpen] = useState(false)
  const [initialDraft, setInitialDraft] = useState<Record<string, unknown>>({})
  const draftForm = useForm<Record<string, unknown>>({ mode: 'onChange', defaultValues: {} })
  const headline = CAMPAIGN_ACCESS_SECTION_LEGEND

  const openDialog = useCallback(() => {
    const snapshot = readRowValues(parent.getValues, namePrefix)
    const seed = enableIntentRef?.current === true ? { ...snapshot, available: true } : snapshot
    if (enableIntentRef) enableIntentRef.current = false
    const clone = structuredClone(seed)
    setInitialDraft(clone)
    draftForm.reset(clone)
    setOpen(true)
  }, [draftForm, enableIntentRef, namePrefix, parent.getValues])

  const discard = useCallback(() => {
    setOpen(false)
    draftForm.reset(initialDraft)
  }, [draftForm, initialDraft])

  const draftValues = draftForm.watch()
  const unchanged = useMemo(
    () => draftsEqual(draftValues as Record<string, unknown>, initialDraft),
    [draftValues, initialDraft],
  )
  const draftValid = useMemo(
    () => isStagedCampaignAccessDraftValid(draftValues as Record<string, unknown>),
    [draftValues],
  )
  const applyDisabled = unchanged || !draftValid

  const apply = useCallback(() => {
    parent.setValue(namePrefix, draftForm.getValues(), {
      shouldDirty: true,
      shouldTouch: true,
      shouldValidate: true,
    })
    setOpen(false)
  }, [draftForm, namePrefix, parent])

  return (
    <div ref={dialogRef} className="sr-only" aria-hidden={false}>
      <button type="button" aria-haspopup="dialog" className="sr-only" onClick={openDialog}>
        Open campaign availability
      </button>
      <Modal.Root
        open={open}
        onOpenChange={(next) => {
          if (next) openDialog()
          else discard()
        }}
      >
        <Modal.Content size="md">
          <Modal.Header
            headline={headline}
            description={rowTitle ? `Current row: ${rowTitle}` : undefined}
          />
          <Modal.Body>
            <FormProvider {...draftForm}>
              <FormItems
                items={formItems}
                idPrefix={`${idPrefix}-${fieldId}-availability-staged`}
                namePrefix=""
              />
            </FormProvider>
          </Modal.Body>
          <Modal.Footer>
            <Modal.FooterActions>
              <Button type="button" variant="secondary" onClick={discard}>
                Cancel
              </Button>
              <Button variant="primary" type="button" onClick={apply} disabled={applyDisabled}>
                Apply
              </Button>
            </Modal.FooterActions>
          </Modal.Footer>
        </Modal.Content>
      </Modal.Root>
    </div>
  )
}
