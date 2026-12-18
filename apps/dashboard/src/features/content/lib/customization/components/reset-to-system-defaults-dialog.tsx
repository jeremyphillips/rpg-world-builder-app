import { ConfirmDialog, Text } from '@rpg/ui'

import {
  CUSTOMIZATION_RESET_DIALOG_HEADLINE,
  CUSTOMIZATION_RESET_FOOTER_ACTION,
  formatCustomizationResetDialogBody,
  formatCustomizationResetDialogSupportingCopy,
} from '../customization-labels'

export type ResetToSystemDefaultsDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  name: string
  onConfirm: () => void
  confirmPending?: boolean
}

export function ResetToSystemDefaultsDialog({
  open,
  onOpenChange,
  name,
  onConfirm,
  confirmPending,
}: ResetToSystemDefaultsDialogProps) {
  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      headline={CUSTOMIZATION_RESET_DIALOG_HEADLINE}
      description={formatCustomizationResetDialogBody(name)}
      confirmLabel={CUSTOMIZATION_RESET_FOOTER_ACTION}
      confirmVariant="destructive"
      onConfirm={onConfirm}
      cancelLabel="Cancel"
      confirmPending={confirmPending}
    >
      <Text variant="supporting">{formatCustomizationResetDialogSupportingCopy(name)}</Text>
    </ConfirmDialog>
  )
}
