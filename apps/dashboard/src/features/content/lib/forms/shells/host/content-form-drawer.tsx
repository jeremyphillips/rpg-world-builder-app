import * as React from 'react'
import type { FieldValues, UseFormReturn } from 'react-hook-form'
import { Button, usePendingAwareOpenChange } from '@rpg/ui'
import { FormShellFooterScope, FormShellFooterSlot, FormShellSubmitButton } from '@rpg/ui/form'

import { DrawerShell } from '@/components/drawer'
import {
  ContentFormHost,
  type ContentFormHostFormProps,
  type ContentFormHostLeaveBridge,
} from './content-form-host'

export type ContentFormDrawerFormProps<TFormValues extends FieldValues> =
  ContentFormHostFormProps<TFormValues>

export type ContentFormDrawerProps<TFormValues extends FieldValues> = {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: React.ReactNode
  form: ContentFormDrawerFormProps<TFormValues>
  pending: boolean
  submitLabel: string
  formError?: string | null
  submitDisabled?: boolean
  extraUnsavedEdits?: boolean
  wrapForm?: (form: React.ReactNode) => React.ReactNode
  onSubmit: (values: TFormValues, form: UseFormReturn<TFormValues>) => void | Promise<void>
}

/** Neutral form workflow for contextual create/edit drawers. */
export function ContentFormDrawer<TFormValues extends FieldValues>({
  open,
  onOpenChange,
  title,
  description,
  form,
  pending,
  submitLabel,
  formError = null,
  submitDisabled = false,
  extraUnsavedEdits = false,
  wrapForm = (formNode) => formNode,
  onSubmit,
}: ContentFormDrawerProps<TFormValues>) {
  const leaveBridgeRef = React.useRef<ContentFormHostLeaveBridge | null>(null)
  const { handleOpenChange: dismissViaOpenChange, trustedClose } = usePendingAwareOpenChange({
    pending,
    onOpenChange,
  })

  const handleOpenChange = React.useCallback(
    (nextOpen: boolean) => {
      if (nextOpen) {
        onOpenChange(true)
        return
      }
      if (pending) return
      const bridge = leaveBridgeRef.current
      if (bridge) {
        bridge.requestClose(trustedClose)
        return
      }
      dismissViaOpenChange(false)
    },
    [onOpenChange, pending, trustedClose, dismissViaOpenChange],
  )

  return (
    <DrawerShell
      open={open}
      onOpenChange={handleOpenChange}
      title={title}
      description={description}
      bodyMode="composed"
    >
      <FormShellFooterScope>
        <ContentFormHost
          mounted={open}
          leaveGuardEnabled={open}
          pending={pending}
          formError={formError}
          extraUnsavedEdits={extraUnsavedEdits}
          wrapForm={wrapForm}
          form={form}
          leaveBridgeRef={leaveBridgeRef}
          onSubmit={onSubmit}
          onTrustedClose={trustedClose}
          chrome={{
            contentWrapper: (content) => <DrawerShell.Body managed>{content}</DrawerShell.Body>,
            footer: () => (
              <>
                <DrawerShell.Close asChild>
                  <Button type="button" variant="outline" disabled={pending}>
                    Cancel
                  </Button>
                </DrawerShell.Close>
                <FormShellSubmitButton disabled={pending || submitDisabled}>
                  {submitLabel}
                </FormShellSubmitButton>
              </>
            ),
          }}
        />
        <DrawerShell.Footer>
          <FormShellFooterSlot />
        </DrawerShell.Footer>
      </FormShellFooterScope>
    </DrawerShell>
  )
}
