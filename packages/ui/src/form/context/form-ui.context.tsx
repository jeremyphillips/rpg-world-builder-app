'use client'

import * as React from 'react'
import type { FieldValues } from 'react-hook-form'

import type { FormItem } from '../field-config'
import type { SilentValidationResult } from '../config/form-resolver'
import type { FormSchemaEvaluationResult } from '../lifecycle/form-evaluation.types'
import type { FormIssue } from '../errors/form-issue.types'
import { cancelPendingInvalidSubmitFocus } from '../config/invalid-submit-focus-generation.lib'
import { reconcileValidationSessionRevealKeysAfterArrayIdentityChange } from '../errors/validation-session-reveal-keys.lib'

export type FormValidationPresentation = 'progressive' | 'always'

export type ValidationSessionExpandKey = `${string}:${string}`

export type ValidateSilently = (values: FieldValues) => Promise<SilentValidationResult>

export interface FormUiContextValue {
  /** Scopes persisted form UI state (e.g. array collapse overrides) to a stable form instance. */
  uiStateKey?: string
  /** Controls when array row issue chrome appears. Defaults to `progressive`. */
  validationPresentation: FormValidationPresentation
  /** Complete schema-driven field tree for validation issue grouping/navigation. */
  fields: FormItem[]
  /** Set after the first failed submit for the form instance. */
  hasAttemptedSubmit: boolean
  markSubmitAttempted: () => void
  /** Set after a failed publish/commit validation attempt (content forms). */
  hasAttemptedPublish: boolean
  markPublishAttempted: () => void
  /** Live publish-schema issues merged into presentation when {@link hasAttemptedPublish}. */
  publishPresentationIssues: FormIssue[]
  /** Canonical issues from the latest failed submit/publish navigation (multi-reason paths preserved). */
  invalidSubmitCanonicalIssues: FormIssue[]
  recordInvalidSubmitCanonicalIssues: (issues: readonly FormIssue[]) => void
  /** When true, tab badges and publish overlay use {@link hasAttemptedPublish} instead of submit. */
  publishPresentationEnabled: boolean
  /** Ephemeral expand overrides keyed by `${fullName}:${collapseKey}`. */
  validationSessionExpandKeys: ReadonlySet<ValidationSessionExpandKey>
  addValidationSessionExpandKeys: (keys: readonly ValidationSessionExpandKey[]) => void
  removeValidationSessionExpandKeys: (keys: readonly ValidationSessionExpandKey[]) => void
  /** Field paths committed for progressive error chrome within the current session. */
  validationSessionRevealedPaths: ReadonlySet<string>
  markFieldsRevealed: (paths: readonly string[]) => void
  /** Re-keys session reveal paths when array row identity changes without validation. */
  reconcileValidationSessionRevealKeysForArrayIdentity: (
    priorValues: Record<string, unknown>,
    nextValues: Record<string, unknown>,
  ) => void
  /** Clears progressive submit/publish presentation flags after confirmed save or discard. */
  resetValidationPresentation: () => void
  /**
   * Increments when validation presentation resets (successful save or discard).
   * Session-scoped editor state clears on this change.
   */
  sessionResetGeneration?: number
  /**
   * Checks values with the same resolver used at submit without writing RHF errors.
   * Provided by `<Form>` / `<TabbedForm>`; absent outside schema-driven shells.
   */
  validateSilently?: ValidateSilently
  /** Pure evaluator for progressive scoped publication (schema shells only). */
  evaluateFormProgressive?: (values: FieldValues) => FormSchemaEvaluationResult<unknown>
  /** Bumps on presentation reset and submit attempt — gates progressive error writes. */
  progressiveValidationEpoch: number
  /** Called when a submit handler starts so in-flight progressive work cannot publish. */
  notifySubmitValidationStarted: () => void
  /** Synchronous gate for mount-time progressive validation (submit / reset boundaries). */
  shouldSuppressProgressiveMountValidation: () => boolean
  /**
   * Called when array row order/identity changes without `shouldValidate` so remapped
   * errors and suppressed mount validation do not enqueue progressive evaluation.
   */
  notifyArrayRowIdentityChange: () => void
}

const defaultContext: FormUiContextValue = {
  validationPresentation: 'progressive',
  fields: [],
  hasAttemptedSubmit: false,
  markSubmitAttempted: () => undefined,
  hasAttemptedPublish: false,
  markPublishAttempted: () => undefined,
  publishPresentationIssues: [],
  invalidSubmitCanonicalIssues: [],
  recordInvalidSubmitCanonicalIssues: () => undefined,
  publishPresentationEnabled: false,
  validationSessionExpandKeys: new Set(),
  addValidationSessionExpandKeys: () => undefined,
  removeValidationSessionExpandKeys: () => undefined,
  validationSessionRevealedPaths: new Set(),
  markFieldsRevealed: () => undefined,
  reconcileValidationSessionRevealKeysForArrayIdentity: () => undefined,
  resetValidationPresentation: () => undefined,
  sessionResetGeneration: 0,
  evaluateFormProgressive: undefined,
  progressiveValidationEpoch: 0,
  notifySubmitValidationStarted: () => undefined,
  shouldSuppressProgressiveMountValidation: () => false,
  notifyArrayRowIdentityChange: () => undefined,
}

export const FormUiContext = React.createContext<FormUiContextValue>(defaultContext)

export function useFormUiContext(): FormUiContextValue {
  return React.useContext(FormUiContext)
}

export interface FormUiProviderProps {
  uiStateKey?: string
  fields?: FormItem[]
  validationPresentation?: FormValidationPresentation
  /** When set, the provider reads this flag instead of local submit-attempt state. */
  hasAttemptedSubmit?: boolean
  /** Called when a failed submit marks the form as attempted (external state mode). */
  onMarkSubmitAttempted?: () => void
  hasAttemptedPublish?: boolean
  onMarkPublishAttempted?: () => void
  publishPresentationIssues?: FormIssue[]
  publishPresentationEnabled?: boolean
  validateSilently?: ValidateSilently
  evaluateFormProgressive?: (values: FieldValues) => FormSchemaEvaluationResult<unknown>
  /** Parent-owned reset when submit/publish flags are controlled externally. */
  onResetValidationPresentation?: () => void
  children: React.ReactNode
}

/** Supplies form UI state including progressive validation presentation. */
export function FormUiProvider({
  uiStateKey,
  fields = [],
  validationPresentation = 'progressive',
  hasAttemptedSubmit: externalHasAttemptedSubmit,
  onMarkSubmitAttempted,
  hasAttemptedPublish: externalHasAttemptedPublish,
  onMarkPublishAttempted,
  publishPresentationIssues = [],
  publishPresentationEnabled = false,
  validateSilently,
  evaluateFormProgressive,
  onResetValidationPresentation,
  children,
}: FormUiProviderProps) {
  const [localHasAttemptedSubmit, setLocalHasAttemptedSubmit] = React.useState(false)
  const [localHasAttemptedPublish, setLocalHasAttemptedPublish] = React.useState(false)
  const [validationSessionExpandKeys, setValidationSessionExpandKeys] = React.useState<
    ReadonlySet<ValidationSessionExpandKey>
  >(() => new Set())
  const [validationSessionRevealedPaths, setValidationSessionRevealedPaths] = React.useState<
    ReadonlySet<string>
  >(() => new Set())
  const [invalidSubmitCanonicalIssues, setInvalidSubmitCanonicalIssues] = React.useState<
    FormIssue[]
  >([])

  const recordInvalidSubmitCanonicalIssues = React.useCallback((issues: readonly FormIssue[]) => {
    setInvalidSubmitCanonicalIssues(issues.length > 0 ? [...issues] : [])
  }, [])

  const hasAttemptedSubmit = externalHasAttemptedSubmit ?? localHasAttemptedSubmit
  const hasAttemptedPublish = externalHasAttemptedPublish ?? localHasAttemptedPublish

  const markPublishAttempted = React.useCallback(() => {
    if (onMarkPublishAttempted) {
      onMarkPublishAttempted()
      return
    }
    setLocalHasAttemptedPublish(true)
  }, [onMarkPublishAttempted])

  const addValidationSessionExpandKeys = React.useCallback(
    (keys: readonly ValidationSessionExpandKey[]) => {
      if (keys.length === 0) return
      setValidationSessionExpandKeys((previous) => {
        const next = new Set(previous)
        for (const key of keys) next.add(key)
        return next
      })
    },
    [],
  )

  const removeValidationSessionExpandKeys = React.useCallback(
    (keys: readonly ValidationSessionExpandKey[]) => {
      if (keys.length === 0) return
      setValidationSessionExpandKeys((previous) => {
        const next = new Set(previous)
        for (const key of keys) next.delete(key)
        return next
      })
    },
    [],
  )

  const markFieldsRevealed = React.useCallback((paths: readonly string[]) => {
    if (paths.length === 0) return
    setValidationSessionRevealedPaths((previous) => {
      const next = new Set(previous)
      for (const path of paths) next.add(path)
      return next
    })
  }, [])

  const reconcileValidationSessionRevealKeysForArrayIdentity = React.useCallback(
    (priorValues: Record<string, unknown>, nextValues: Record<string, unknown>) => {
      setValidationSessionRevealedPaths((previous) =>
        reconcileValidationSessionRevealKeysAfterArrayIdentityChange(
          previous,
          fields,
          priorValues,
          nextValues,
        ),
      )
    },
    [fields],
  )

  const [sessionResetGeneration, setSessionResetGeneration] = React.useState(0)
  const [progressiveValidationEpoch, setProgressiveValidationEpoch] = React.useState(0)
  const suppressProgressiveMountValidationRef = React.useRef(false)
  const bumpProgressiveValidationEpoch = React.useCallback(() => {
    setProgressiveValidationEpoch((epoch) => epoch + 1)
  }, [])
  const notifySubmitValidationStarted = React.useCallback(() => {
    suppressProgressiveMountValidationRef.current = true
    bumpProgressiveValidationEpoch()
  }, [bumpProgressiveValidationEpoch])
  const shouldSuppressProgressiveMountValidation = React.useCallback(
    () => suppressProgressiveMountValidationRef.current,
    [],
  )
  const notifyArrayRowIdentityChange = React.useCallback(() => {
    suppressProgressiveMountValidationRef.current = true
    bumpProgressiveValidationEpoch()
    queueMicrotask(() => {
      queueMicrotask(() => {
        suppressProgressiveMountValidationRef.current = false
      })
    })
  }, [bumpProgressiveValidationEpoch])
  const resetValidationPresentation = React.useCallback(() => {
    suppressProgressiveMountValidationRef.current = false
    setSessionResetGeneration((generation) => generation + 1)
    bumpProgressiveValidationEpoch()
    setValidationSessionExpandKeys(new Set())
    setValidationSessionRevealedPaths(new Set())
    setInvalidSubmitCanonicalIssues([])
    if (onResetValidationPresentation) {
      onResetValidationPresentation()
      return
    }
    setLocalHasAttemptedSubmit(false)
    setLocalHasAttemptedPublish(false)
  }, [bumpProgressiveValidationEpoch, onResetValidationPresentation])

  const markSubmitAttempted = React.useCallback(() => {
    suppressProgressiveMountValidationRef.current = true
    if (onMarkSubmitAttempted) {
      onMarkSubmitAttempted()
      return
    }
    setLocalHasAttemptedSubmit(true)
  }, [onMarkSubmitAttempted])

  React.useEffect(() => () => cancelPendingInvalidSubmitFocus(), [])

  const value = React.useMemo(
    () => ({
      uiStateKey,
      validationPresentation,
      fields,
      hasAttemptedSubmit,
      markSubmitAttempted,
      hasAttemptedPublish,
      markPublishAttempted,
      publishPresentationIssues,
      invalidSubmitCanonicalIssues,
      recordInvalidSubmitCanonicalIssues,
      publishPresentationEnabled,
      validationSessionExpandKeys,
      addValidationSessionExpandKeys,
      removeValidationSessionExpandKeys,
      validationSessionRevealedPaths,
      markFieldsRevealed,
      reconcileValidationSessionRevealKeysForArrayIdentity,
      resetValidationPresentation,
      sessionResetGeneration,
      validateSilently,
      evaluateFormProgressive,
      progressiveValidationEpoch,
      notifySubmitValidationStarted,
      shouldSuppressProgressiveMountValidation,
      notifyArrayRowIdentityChange,
    }),
    [
      uiStateKey,
      validationPresentation,
      fields,
      sessionResetGeneration,
      hasAttemptedSubmit,
      markSubmitAttempted,
      hasAttemptedPublish,
      markPublishAttempted,
      publishPresentationIssues,
      invalidSubmitCanonicalIssues,
      recordInvalidSubmitCanonicalIssues,
      publishPresentationEnabled,
      validationSessionExpandKeys,
      addValidationSessionExpandKeys,
      removeValidationSessionExpandKeys,
      validationSessionRevealedPaths,
      markFieldsRevealed,
      reconcileValidationSessionRevealKeysForArrayIdentity,
      resetValidationPresentation,
      validateSilently,
      evaluateFormProgressive,
      progressiveValidationEpoch,
      bumpProgressiveValidationEpoch,
      notifySubmitValidationStarted,
      shouldSuppressProgressiveMountValidation,
      notifyArrayRowIdentityChange,
    ],
  )

  return <FormUiContext.Provider value={value}>{children}</FormUiContext.Provider>
}
