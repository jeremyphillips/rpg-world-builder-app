'use client'

import { useCallback, useMemo } from 'react'
import type { UseFormReturn } from 'react-hook-form'

import type { OptionalDisclosureConfig } from '../../field-config'
import type { FieldPresenceWritePort } from './field-presence-write-port.types'

export type ScalarFieldPresenceWritePortOptions = {
  fullName: string
  disclosure: OptionalDisclosureConfig
  watchedValue: unknown
  isPopulated: boolean
  seedValue: (dependencyValues: Record<string, unknown>) => void
  clearValue: () => void
}

/** Scalar leaf binder: seed/clear/unregister policy lives here — not in presence chrome. */
export function useScalarFieldPresenceWritePort({
  isPopulated,
  seedValue,
  clearValue,
}: ScalarFieldPresenceWritePortOptions): FieldPresenceWritePort {
  const requestAdd = useCallback(
    (ctx: { dependencyValues: Record<string, unknown> }) => {
      seedValue(ctx.dependencyValues)
    },
    [seedValue],
  )
  const requestRemove = useCallback(() => {
    clearValue()
  }, [clearValue])

  return useMemo(
    () => ({
      isPopulated,
      requestAdd,
      requestRemove,
    }),
    [isPopulated, requestAdd, requestRemove],
  )
}

export function defaultTextFieldPopulated(value: unknown): boolean {
  return Boolean(String(value ?? '').trim())
}

export function defaultOptionalNumberPopulated(value: unknown): boolean {
  if (value === undefined || value === null || value === '') return false
  if (typeof value === 'number') return !Number.isNaN(value)
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value)
    return !Number.isNaN(parsed)
  }
  return false
}

export function clearScalarUnregisterThenUndefined(
  form: Pick<UseFormReturn, 'setValue' | 'unregister'>,
  fullName: string,
): void {
  form.unregister(fullName, { keepDefaultValue: true, keepDirty: false })
  setTimeout(() => {
    form.setValue(fullName, undefined, {
      shouldDirty: true,
      shouldTouch: true,
      shouldValidate: true,
    })
  }, 0)
}
