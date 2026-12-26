'use client'

import * as React from 'react'
import { useFormContext, type FieldValues } from 'react-hook-form'

import { useFormUiContext } from '../context/form-ui.context'
import { collectArraySections, resolveSectionFieldOrder } from '../errors/resolve-field-order'
import {
  encodeFieldPathAsRevealKey,
  reconcileValidationSessionRevealKeysAfterArrayIdentityChange,
  resolveArrayCellRevealKeyToLivePath,
} from '../errors/validation-session-reveal-keys.lib'
import type { FormItem } from '../field-config'
import { computeFormArrayIdentityStamp } from '../ownership/form-field-structure-stamp.lib'

function getValueAtPath(values: Record<string, unknown>, path: string): unknown {
  const segments = path.split('.')
  let current: unknown = values
  for (const segment of segments) {
    if (current === null || typeof current !== 'object') return undefined
    if (Array.isArray(current)) {
      const index = Number(segment)
      if (!Number.isInteger(index)) return undefined
      current = current[index]
      continue
    }
    current = (current as Record<string, unknown>)[segment]
  }
  return current
}

function collectLiveArrayLeafPaths(
  fields: readonly FormItem[],
  formValues: Record<string, unknown>,
): string[] {
  const sections = collectArraySections([...fields], formValues)
  const paths: string[] = []
  for (const section of sections) {
    const arrayValue = getValueAtPath(formValues, section.fullName)
    if (!Array.isArray(arrayValue)) continue
    for (let index = 0; index < arrayValue.length; index += 1) {
      const itemPrefix = `${section.fullName}.${index}`
      for (const relative of resolveSectionFieldOrder(section, index)) {
        paths.push(`${itemPrefix}.${relative}`)
      }
    }
  }
  return paths
}

/** Re-project array field errors when row order or identity changes without `shouldValidate`. */
export function useArrayFieldErrorRemapOnIdentityChange(): void {
  const form = useFormContext<FieldValues>()
  const {
    fields,
    notifyArrayRowIdentityChange,
    reconcileValidationSessionRevealKeysForArrayIdentity,
    validationSessionRevealedPaths,
  } = useFormUiContext()
  const previousStamp = React.useRef<string | null>(null)
  const previousValues = React.useRef<Record<string, unknown> | null>(null)
  const revealPathsRef = React.useRef(validationSessionRevealedPaths)

  React.useLayoutEffect(() => {
    revealPathsRef.current = validationSessionRevealedPaths
  }, [validationSessionRevealedPaths])

  React.useLayoutEffect(() => {
    const remapForValues = (nextValues: Record<string, unknown>) => {
      const nextStamp = computeFormArrayIdentityStamp(fields, nextValues)
      const priorValues = previousValues.current
      if (previousStamp.current === nextStamp) {
        previousValues.current = nextValues
        return
      }

      previousStamp.current = nextStamp
      previousValues.current = nextValues

      if (!priorValues) return

      notifyArrayRowIdentityChange()

      const reconciledRevealKeys = reconcileValidationSessionRevealKeysAfterArrayIdentityChange(
        revealPathsRef.current,
        fields,
        priorValues,
        nextValues,
      )
      revealPathsRef.current = reconciledRevealKeys
      reconcileValidationSessionRevealKeysForArrayIdentity(priorValues, nextValues)

      const leafPaths = collectLiveArrayLeafPaths(fields, nextValues)
      if (leafPaths.length === 0) return

      const priorSections = collectArraySections([...fields], priorValues)
      const nextSections = collectArraySections([...fields], nextValues)

      for (const path of leafPaths) {
        const fieldState = form.getFieldState(path as never)
        form.resetField(path as never, {
          defaultValue: getValueAtPath(nextValues, path) as never,
          keepDirty: fieldState.isDirty,
          keepError: Boolean(fieldState.error),
          keepTouched: false,
        })
      }
      const errorsByStableKey = new Map<string, string>()

      for (const path of collectLiveArrayLeafPaths(fields, priorValues)) {
        const message = form.getFieldState(path as never).error?.message
        if (!message) continue
        const key = encodeFieldPathAsRevealKey(path, priorSections, priorValues)
        errorsByStableKey.set(key, String(message))
      }

      for (const path of leafPaths) {
        const key = encodeFieldPathAsRevealKey(path, nextSections, nextValues)
        const message = errorsByStableKey.get(key)
        if (message) {
          form.setError(path as never, { type: 'validation', message })
          continue
        }
        form.clearErrors(path as never)
      }

      for (const revealKey of reconciledRevealKeys) {
        const livePath = resolveArrayCellRevealKeyToLivePath(revealKey, nextSections, nextValues)
        if (!livePath) continue
        const currentValue = form.getValues(livePath as never)
        form.setValue(livePath as never, currentValue as never, {
          shouldValidate: false,
          shouldTouch: true,
          shouldDirty: form.getFieldState(livePath as never).isDirty,
        })
      }
    }

    const initial = form.getValues() as Record<string, unknown>
    previousStamp.current = computeFormArrayIdentityStamp(fields, initial)
    previousValues.current = initial

    const subscription = form.watch((values) => {
      remapForValues(values as Record<string, unknown>)
    })

    return () => subscription.unsubscribe()
  }, [
    fields,
    form,
    notifyArrayRowIdentityChange,
    reconcileValidationSessionRevealKeysForArrayIdentity,
  ])
}
