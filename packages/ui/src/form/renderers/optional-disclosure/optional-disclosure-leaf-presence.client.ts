'use client'

import { useState } from 'react'

import type { FieldConfig, OptionalDisclosureConfig } from '../../field-config'
import { useConfirmBeforeClear } from '../../config/use-confirm-before-clear.client'

export function useOptionalDisclosureManualOpen({
  disclosure,
  hasValue,
}: {
  disclosure: OptionalDisclosureConfig
  hasValue: boolean
}) {
  const [manualOpen, setManualOpen] = useState(false)
  const expandWhenPopulated = disclosure.expandWhenPopulated !== false
  const open = manualOpen || (expandWhenPopulated && hasValue)
  return { open, manualOpen, setManualOpen, expandWhenPopulated }
}

export function useOptionalDisclosureLeafClear({
  disclosure,
  clearingFields,
  onClearValue,
  onAfterClear,
}: {
  disclosure: OptionalDisclosureConfig
  clearingFields: readonly FieldConfig[]
  onClearValue: () => void
  onAfterClear?: () => void
}) {
  const { attemptClear, confirmDialog } = useConfirmBeforeClear({
    confirmBeforeClear: disclosure.confirmBeforeClear,
    clearingFields,
    onClear: () => {
      onClearValue()
      onAfterClear?.()
    },
  })
  return { attemptClear, confirmDialog }
}
