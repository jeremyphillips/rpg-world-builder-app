'use client'

import { useEffect, useMemo, useRef, useState, type MutableRefObject } from 'react'
import { useFormState } from 'react-hook-form'

import type { FieldConfig, OptionalDisclosureConfig } from '../../field-config'
import {
  defaultRichTextFieldPopulated,
  valueAtFormPath,
} from './field-presence-write-port-scalar.client'
import { useDependsOnValues } from '../../config/form-depends-on.client'
import { useConfirmBeforeClear } from '../../config/use-confirm-before-clear.client'
import {
  optionalDisclosureDependsOnPaths,
  optionalDisclosureLeafFieldConfig,
} from '../../config/optional-disclosure-config.lib'
import type { FieldPresenceWritePort } from './field-presence-write-port.types'
import { useOptionalDisclosureManualOpen } from '../optional-disclosure/optional-disclosure-leaf-presence.client'
import type { OptionalDisclosureSourcePreviewContent } from '../../../components/ui/optional-disclosure-source-preview.client'

export type LeafFieldPresenceOpenPolicy = 'manual-or-populated' | 'populated-only' | 'rich-text'

export type LeafFieldPresenceChromeState = {
  open: boolean
  setManualOpen: (open: boolean) => void
  addDisabled: boolean
  collapsedSummary?: string
  summary?: string
  sourcePreview?: OptionalDisclosureSourcePreviewContent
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
  dependencyResetKey,
}: {
  disclosure: OptionalDisclosureConfig
  config: FieldConfig
  namePrefix?: string
  fullName: string
  writePort: FieldPresenceWritePort
  openPolicy: LeafFieldPresenceOpenPolicy
  /** When true, `handleOpenChange(true)` calls `writePort.requestAdd` before expanding. */
  seedWhenOpening: boolean
  dependencyResetKey?: string
}): LeafFieldPresenceChromeState {
  const expandWhenPopulated = disclosure.expandWhenPopulated !== false
  const {
    open: manualCombinedOpen,
    manualOpen,
    setManualOpen,
  } = useOptionalDisclosureManualOpen({
    disclosure,
    hasValue: writePort.isPopulated,
  })
  const [richTextOpen, setRichTextOpen] = useState(
    () => openPolicy === 'rich-text' && expandWhenPopulated && writePort.isPopulated,
  )
  const [dependencyCollapsed, setDependencyCollapsed] = useState(false)
  const dependencyPopulatedRef = useRef(writePort.isPopulated) as MutableRefObject<boolean>
  const previousDependencyResetKey = useRef<string | undefined>(undefined)

  useEffect(() => {
    if (dependencyResetKey === undefined) return
    if (previousDependencyResetKey.current === undefined) {
      previousDependencyResetKey.current = dependencyResetKey
      return
    }
    if (previousDependencyResetKey.current === dependencyResetKey) return
    previousDependencyResetKey.current = dependencyResetKey
    // eslint-disable-next-line react-hooks/set-state-in-effect -- disclosure reset is intentionally ordered with FormValueSyncEffects in the parent commit
    setManualOpen(false)
    // eslint-disable-next-line react-hooks/set-state-in-effect -- collapse until drivers stabilize or value repopulates
    setDependencyCollapsed(true)
    dependencyPopulatedRef.current = writePort.isPopulated
  }, [dependencyResetKey, setManualOpen, writePort.isPopulated])

  useEffect(() => {
    if (dependencyResetKey === undefined) return
    if (writePort.isPopulated && !dependencyPopulatedRef.current) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- expand when value sync repopulates after driver change
      setDependencyCollapsed(false)
    }
    dependencyPopulatedRef.current = writePort.isPopulated
  }, [dependencyResetKey, writePort.isPopulated])

  const manualOrPopulatedOpen =
    dependencyResetKey === undefined
      ? manualCombinedOpen
      : !dependencyCollapsed && (manualOpen || (expandWhenPopulated && writePort.isPopulated))

  const open =
    openPolicy === 'populated-only'
      ? expandWhenPopulated && writePort.isPopulated
      : openPolicy === 'rich-text'
        ? richTextOpen
        : manualOrPopulatedOpen

  const { defaultValues } = useFormState({ name: fullName })
  const defaultsRef = useRef<unknown>(undefined)

  useEffect(() => {
    if (defaultsRef.current === undefined && defaultValues !== undefined) {
      defaultsRef.current = defaultValues
      return
    }
    if (defaultsRef.current === defaultValues) return
    defaultsRef.current = defaultValues
    if (openPolicy === 'rich-text') {
      const resetValue = valueAtFormPath(defaultValues, fullName)
      setRichTextOpen(expandWhenPopulated && defaultRichTextFieldPopulated(resetValue))
      return
    }
    setManualOpen(false)
  }, [defaultValues, expandWhenPopulated, fullName, openPolicy, setManualOpen])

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
  const sourcePreview = open ? disclosure.sourcePreview?.resolve(dependencyValues) : undefined
  const leafConfig = optionalDisclosureLeafFieldConfig(config)

  const { attemptClear, confirmDialog } = useConfirmBeforeClear({
    confirmBeforeClear: disclosure.confirmBeforeClear,
    clearingFields: [config],
    onClear: () => {
      writePort.requestRemove()
      if (openPolicy === 'rich-text') {
        setRichTextOpen(false)
        return
      }
      setManualOpen(false)
    },
  })

  const handleOpenChange = (nextOpen: boolean) => {
    if (nextOpen && addDisabled) return
    if (nextOpen && dependencyResetKey !== undefined) {
      setDependencyCollapsed(false)
    }
    if (nextOpen && seedWhenOpening) {
      writePort.requestAdd({ dependencyValues })
    }
    if (openPolicy === 'rich-text') {
      setRichTextOpen(nextOpen)
      return
    }
    setManualOpen(nextOpen)
  }

  return {
    open,
    setManualOpen: openPolicy === 'rich-text' ? setRichTextOpen : setManualOpen,
    addDisabled,
    collapsedSummary,
    summary,
    sourcePreview,
    leafConfig,
    attemptRemove: attemptClear,
    confirmDialog,
    handleOpenChange,
  }
}
