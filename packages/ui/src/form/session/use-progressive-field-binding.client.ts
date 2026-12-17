'use client'

import * as React from 'react'
import type { ControllerRenderProps, FieldValues } from 'react-hook-form'
import { useFormContext, useFormState } from 'react-hook-form'

import {
  applyFieldAssignOnValueChange,
  resolveAssignOnValueChangeSiblingPath,
} from '../config/field-assign-on-value-change.lib'
import { useFormUiContext } from '../context/form-ui.context'
import { isPathRevealed } from '../errors/resolve-field-error-presentation.lib'
import { expandRevealKeysToLivePaths } from '../errors/validation-session-reveal-keys.lib'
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
  const { getValues, setValue, unregister } = useFormContext<TFieldValues>()
  const { fields, validationSessionRevealedPaths } = useFormUiContext()
  const { commitField } = useFieldCommitScheduler()

  const commitPhase = React.useMemo(
    () => commitPhaseOverride ?? resolveFieldCommitPhase(renderConfig),
    [commitPhaseOverride, renderConfig],
  )

  const validationScopePaths = React.useMemo(
    () => resolveFieldCommitValidationScope(boundPaths, fields),
    [boundPaths, fields],
  )

  const pathRevealed = React.useMemo(() => {
    const formValues = getValues() as Record<string, unknown>
    const revealedPaths = expandRevealKeysToLivePaths(
      validationSessionRevealedPaths,
      fields,
      formValues,
    )
    return boundPaths.some((path) => isPathRevealed(path, revealedPaths))
  }, [boundPaths, fields, getValues, validationSessionRevealedPaths])

  const commit = React.useCallback(
    (reveal: boolean) => {
      commitField({
        revealPaths: reveal ? boundPaths : [],
        validationPaths: validationScopePaths,
      })
    },
    [boundPaths, commitField, validationScopePaths],
  )

  const { isTouched } = useFormState({ name: fullName, exact: true })
  const blurCommitLatch = React.useRef(false)

  React.useEffect(() => {
    if (commitPhase !== 'blur' || !isTouched || blurCommitLatch.current) return
    blurCommitLatch.current = true
    commit(true)
  }, [commit, commitPhase, isTouched])

  React.useLayoutEffect(() => {
    if (!pathRevealed) return
    commit(false)
  }, [commit, fullName, pathRevealed])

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
        const siblingBeforeChange = siblingPath ? getValues(siblingPath) : undefined
        field.onChange(value)
        applyFieldAssignOnValueChange(assign, {
          namePrefix,
          getValues,
          setValue,
          unregister,
          nextValue: value,
          siblingBeforeChange,
        })

        if (commitPhase === 'change') {
          commit(true)
        } else if (pathRevealed) {
          commit(false)
        }
      },
    }),
    [
      commit,
      commitPhase,
      field,
      getValues,
      namePrefix,
      pathRevealed,
      renderConfig.assignOnValueChange,
      setValue,
      unregister,
    ],
  )
}
