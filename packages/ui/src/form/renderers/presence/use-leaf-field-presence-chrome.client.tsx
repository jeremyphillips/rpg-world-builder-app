'use client'

import { useEffect, useMemo, useRef } from 'react'
import { useFormState } from 'react-hook-form'

import type { FieldConfig, OptionalDisclosureConfig } from '../../field-config'
import { useDependsOnValues } from '../../config/form-depends-on.client'
import { useConfirmBeforeClear } from '../../config/use-confirm-before-clear.client'
import {
  optionalDisclosureDependsOnPaths,
  optionalDisclosureLeafFieldConfig,
} from '../../config/optional-disclosure-config.lib'
import type { FieldPresenceWritePort } from './field-presence-write-port.types'
import { useOptionalDisclosureManualOpen } from '../optional-disclosure/optional-disclosure-leaf-presence.client'

export type LeafFieldPresenceOpenPolicy = 'manual-or-populated' | 'populated-only'

export type LeafFieldPresenceChromeState = {
  open: boolean
  setManualOpen: (open: boolean) => void
  addDisabled: boolean
  collapsedSummary?: string
  summary?: string
  leafConfig: ReturnType<typeof optionalDisclosureLeafFieldConfig>
  attemptRemove: () => void
  confirmDialog: React.ReactNode
  handleOpenChange: (nextOpen: boolean) => void
}

export function useLeafFieldPresenceChrome({
  disclosure,
  config,
  namePrefix,
  fullName,
  writePort,
  openPolicy,
  seedWhenOpening,
}: {
  disclosure: OptionalDisclosureConfig
  config: FieldConfig
  namePrefix?: string
  fullName: string
  writePort: FieldPresenceWritePort
  openPolicy: LeafFieldPresenceOpenPolicy
  /** When true, `handleOpenChange(true)` calls `writePort.requestAdd` before expanding. */
  seedWhenOpening: boolean
}): LeafFieldPresenceChromeState {
  const manual = useOptionalDisclosureManualOpen({
    disclosure,
    hasValue: writePort.isPopulated,
  })
  const expandWhenPopulated = disclosure.expandWhenPopulated !== false
  const open =
    openPolicy === 'populated-only' ? expandWhenPopulated && writePort.isPopulated : manual.open

  const { defaultValues } = useFormState({ name: fullName })
  const defaultsRef = useRef<unknown>(undefined)

  useEffect(() => {
    if (defaultsRef.current === undefined && defaultValues !== undefined) {
      defaultsRef.current = defaultValues
      return
    }
    if (defaultsRef.current === defaultValues) return
    defaultsRef.current = defaultValues
    manual.setManualOpen(false)
  }, [defaultValues, manual.setManualOpen])

  const dependencyValues = useDependsOnValues(
    optionalDisclosureDependsOnPaths(disclosure),
    namePrefix,
  )
  const gateValues = useDependsOnValues(disclosure.addGate?.dependsOn ?? [], namePrefix)
  const addDisabled = useMemo(() => {
    if (disclosure.addDisabled) return true
    const gate = disclosure.addGate
    if (!gate) return false
    return gate.disabledWhen(gateValues)
  }, [disclosure.addDisabled, disclosure.addGate, gateValues])

  const collapsedSummary = useMemo(() => {
    const gate = disclosure.addGate
    if (!gate?.disabledReasonWhen) return undefined
    const reason = gate.disabledReasonWhen(gateValues)
    return reason && addDisabled ? reason : undefined
  }, [addDisabled, disclosure.addGate, gateValues])

  const summary = disclosure.summary?.resolve(dependencyValues, { open })
  const leafConfig = optionalDisclosureLeafFieldConfig(config)

  const { attemptClear, confirmDialog } = useConfirmBeforeClear({
    confirmBeforeClear: disclosure.confirmBeforeClear,
    clearingFields: [config],
    onClear: () => {
      writePort.requestRemove()
      manual.setManualOpen(false)
    },
  })

  const handleOpenChange = (nextOpen: boolean) => {
    if (nextOpen && addDisabled) return
    if (nextOpen && seedWhenOpening) {
      writePort.requestAdd({ dependencyValues })
    }
    manual.setManualOpen(nextOpen)
  }

  return {
    open,
    setManualOpen: manual.setManualOpen,
    addDisabled,
    collapsedSummary,
    summary,
    leafConfig,
    attemptRemove: attemptClear,
    confirmDialog,
    handleOpenChange,
  }
}
