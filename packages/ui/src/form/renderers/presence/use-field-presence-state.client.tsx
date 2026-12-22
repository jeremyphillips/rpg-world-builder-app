'use client'

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type MutableRefObject,
  type ReactNode,
  type RefObject,
} from 'react'
import { useFormState } from 'react-hook-form'

import { useConfirmBeforeClear } from '../../config/use-confirm-before-clear.client'
import type { FieldPresenceChrome, FieldPresenceFrame } from './field-presence.types'

export type FieldPresenceState = {
  active: boolean
  open: boolean
  chrome?: FieldPresenceChrome
  requestOpen: () => void
  requestClose: () => void
  confirmRef: RefObject<(() => void) | null>
  heldClosed: boolean
  releaseHold: () => void
  holdClosed: () => void
  closeManual: () => void
}

/**
 * Open and confirm state for one frame. The same hooks run on every render.
 * A missing frame stays inactive and does not mount form subscriptions.
 */
export function useFieldPresenceState(frame: FieldPresenceFrame | undefined): FieldPresenceState {
  const [manualOpen, setManualOpen] = useState(false)
  const [heldClosed, setHeldClosed] = useState(false)
  const confirmRef = useRef<(() => void) | null>(null)
  const revision = frame?.chrome.revision
  const previousRevision = useRef<string | undefined>(undefined)
  const populated = frame?.commands.isPopulated ?? false
  const wasPopulated = useRef(populated)
  const sawPopulated = useRef(false)

  useEffect(() => {
    if (!frame || revision === undefined) return
    if (previousRevision.current === undefined) {
      previousRevision.current = revision
      return
    }
    if (previousRevision.current === revision) return
    previousRevision.current = revision
    setManualOpen(false)
    setHeldClosed(true)
  }, [frame, revision])

  useEffect(() => {
    if (populated && !sawPopulated.current) {
      setManualOpen(true)
    } else if (populated && !wasPopulated.current) {
      setHeldClosed(false)
      setManualOpen(true)
    }
    sawPopulated.current = sawPopulated.current || populated
    wasPopulated.current = populated
  }, [populated])

  const expandWhenPopulated = frame ? frame.chrome.expandWhenPopulated !== false : false
  const open = Boolean(frame) && !heldClosed && (manualOpen || (expandWhenPopulated && populated))

  const requestOpen = () => {
    if (!frame || frame.chrome.addDisabled) return
    setHeldClosed(false)
    frame.commands.requestAdd()
    setManualOpen(true)
  }

  const requestClose = () => {
    confirmRef.current?.()
  }

  return {
    active: Boolean(frame),
    open,
    chrome: frame?.chrome,
    requestOpen,
    requestClose,
    confirmRef,
    heldClosed,
    releaseHold: useCallback(() => setHeldClosed(false), []),
    holdClosed: useCallback(() => setHeldClosed(true), []),
    closeManual: useCallback(() => setManualOpen(false), []),
  }
}

/**
 * Form subscriptions for an active frame. Mounted only when a frame exists,
 * so shells outside a form do not call `useFormState`.
 */
export function FieldPresenceFrameEffects({
  frame,
  confirmRef,
  onResetManualOpen,
  onRemoved,
}: {
  frame: FieldPresenceFrame
  confirmRef: MutableRefObject<(() => void) | null>
  onResetManualOpen: () => void
  onRemoved: () => void
}): ReactNode {
  const { defaultValues } = useFormState(frame ? undefined : { disabled: true })
  const defaultsRef = useRef<unknown>(undefined)
  const { attemptClear, confirmDialog } = useConfirmBeforeClear({
    confirmBeforeClear: frame.chrome.confirmBeforeClear,
    clearingFields: [],
    onClear: () => {
      frame.commands.requestRemove()
      onRemoved()
    },
  })
  useLayoutEffect(() => {
    confirmRef.current = attemptClear
  }, [attemptClear])

  useEffect(() => {
    if (defaultsRef.current === undefined && defaultValues !== undefined) {
      defaultsRef.current = defaultValues
      return
    }
    if (defaultsRef.current === defaultValues) return
    defaultsRef.current = defaultValues
    onResetManualOpen()
  }, [defaultValues, onResetManualOpen])

  return confirmDialog
}
