'use client'

import { useState } from 'react'

import type { OptionalDisclosureConfig } from '../../field-config'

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
