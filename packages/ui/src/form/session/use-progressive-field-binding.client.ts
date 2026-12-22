'use client'

import * as React from 'react'
import type {
  ControllerRenderProps,
  FieldPath,
  FieldValues,
  UseFormGetValues,
  UseFormSetValue,
} from 'react-hook-form'
import { useFormContext } from 'react-hook-form'

import {
  applyFieldAssignOnValueChange,
  resolveAssignOnValueChangeSiblingPath,
} from '../config/field-assign-on-value-change.lib'
import { useFormUiContext } from '../context/form-ui.context'
import { encodeFieldPathAsRevealKey } from '../errors/validation-session-reveal-keys.lib'
import { collectArraySections } from '../errors/resolve-field-order'
import { computeFormFieldStructureStamp } from '../ownership/form-field-structure-stamp.lib'
import type { FieldConfig } from '../field-config'
import { resolveFieldCommitPhase } from './field-commit-phase.lib'
import type { FieldCommitPhase } from './field-commit.types'
import { useFieldCommitScheduler } from './field-commit-scheduler.context'
import { resolveFieldCommitValidationScope } from './resolve-field-commit-validation-scope.lib'

export function useProgressiveFieldBinding<TFieldValues extends FieldValues>(options: {
  field: ControllerRenderProps<TFieldValues>
  renderConfig: FieldConfig
  fullName: string
  namePrefix?: string
  boundPaths: readonly string[]
  commitPhase?: FieldCommitPhase
}): ControllerRenderProps<TFieldValues> {
  const {
    field,
    renderConfig,
    fullName,
    namePrefix,
    boundPaths,
    commitPhase: commitPhaseOverride,
  } = options
  const form = useFormContext<TFieldValues>()
  const { getValues, setValue, unregister, getFieldState } = form
  const fieldPath = fullName as FieldPath<TFieldValues>
  const {
    fields,
    shouldSuppressProgressiveMountValidation,
    validationSessionRevealedPaths,
    sessionResetGeneration,
  } = useFormUiContext()
  const { commitField, reportFieldMount, releaseFieldMount } = useFieldCommitScheduler()
  const fieldsRef = React.useRef(fields)

  React.useLayoutEffect(() => {
    fieldsRef.current = fields
  })

  const commitPhase = React.useMemo(
    () => commitPhaseOverride ?? resolveFieldCommitPhase(renderConfig),
    [commitPhaseOverride, renderConfig],
  )

  const structureStamp = computeFormFieldStructureStamp(fields)
  const validationScopePaths = React.useMemo(
    () => resolveFieldCommitValidationScope(boundPaths, fields),
    [boundPaths, structureStamp],
  )

  const commit = React.useCallback(
    (reveal: boolean) => {
      commitField({
        revealPaths: reveal ? boundPaths : [],
        validationPaths: validationScopePaths,
      })
    },
    [boundPaths, commitField, validationScopePaths],
  )

  React.useLayoutEffect(() => {
    if (shouldSuppressProgressiveMountValidation()) {
      return undefined
    }

    const currentFields = fieldsRef.current
    const formValues = getValues() as Record<string, unknown>
    const sections = collectArraySections([...currentFields], formValues)
    const revealKey = encodeFieldPathAsRevealKey(fullName, sections, formValues)
    const revealKeyIsCommitted = validationSessionRevealedPaths.has(revealKey)
    const livePathHasError = Boolean(getFieldState(fieldPath).error)

    const mountRelease = {
      revealKey,
      sessionResetGeneration: sessionResetGeneration ?? 0,
    }

    reportFieldMount({
      livePath: fullName,
      revealKey,
      sessionResetGeneration: mountRelease.sessionResetGeneration,
      revealKeyIsCommitted,
      livePathHasError,
    })

    return () => {
      releaseFieldMount(mountRelease)
    }
  }, [
    boundPaths,
    fullName,
    getFieldState,
    getValues,
    releaseFieldMount,
    reportFieldMount,
    sessionResetGeneration,
    shouldSuppressProgressiveMountValidation,
    validationSessionRevealedPaths,
  ])

  const isTouched = getFieldState(fieldPath).isTouched
  const blurCommitLatch = React.useRef(false)

  React.useEffect(() => {
    if (commitPhase !== 'blur' || !isTouched || blurCommitLatch.current) return
    blurCommitLatch.current = true
    commit(true)
  }, [commit, commitPhase, isTouched])

  return React.useMemo(
    () => ({
      ...field,
      onBlur: () => {
        field.onBlur()
        if (commitPhase === 'blur') {
          commit(true)
        }
      },
      onChange: (value: Parameters<typeof field.onChange>[0]) => {
        const assign = renderConfig.assignOnValueChange
        const siblingPath = assign
          ? resolveAssignOnValueChangeSiblingPath(namePrefix, assign.siblingName)
          : undefined
        const siblingBeforeChange = siblingPath
          ? getValues(siblingPath as FieldPath<TFieldValues>)
          : undefined
        field.onChange(value)
        applyFieldAssignOnValueChange(assign, {
          namePrefix,
          getValues: getValues as UseFormGetValues<Record<string, unknown>>,
          setValue: setValue as UseFormSetValue<Record<string, unknown>>,
          unregister: (name, options) => unregister(name as FieldPath<TFieldValues>, options),
          nextValue: value,
          siblingBeforeChange,
        })

        if (commitPhase === 'change') {
          commit(true)
          return
        }

        const formValues = getValues() as Record<string, unknown>
        const sections = collectArraySections([...fields], formValues)
        const revealKey = encodeFieldPathAsRevealKey(fullName, sections, formValues)
        if (validationSessionRevealedPaths.has(revealKey)) {
          commit(false)
        }
      },
    }),
    [
      commit,
      commitPhase,
      field,
      fields,
      fullName,
      getValues,
      namePrefix,
      renderConfig.assignOnValueChange,
      setValue,
      unregister,
      validationSessionRevealedPaths,
    ],
  )
}
