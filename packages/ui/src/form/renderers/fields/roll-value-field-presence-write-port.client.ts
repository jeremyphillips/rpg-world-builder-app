'use client'

import { useCallback, useMemo } from 'react'
import { useFormContext } from 'react-hook-form'

import type { OptionalDisclosureConfig } from '../../field-config'
import type { FieldPresenceWritePort } from '../presence/field-presence-write-port.types'
import { clearScalarUnregisterThenUndefined } from '../presence/field-presence-write-port-scalar.client'

/** Opens while the roll object exists, including partial and flat-only values. */
export function isOptionalRollPresent(value: unknown): boolean {
  return value != null && typeof value === 'object' && !Array.isArray(value)
}

/** Roll-value family binder write port for optional disclosure seed/clear. */
export function useRollValueFieldPresenceWritePort({
  fullName,
  disclosure,
  watchedValue,
}: {
  fullName: string
  disclosure: OptionalDisclosureConfig
  watchedValue: unknown
}): FieldPresenceWritePort {
  const form = useFormContext()
  const isPopulated =
    disclosure.populatedWhen?.(watchedValue) ?? isOptionalRollPresent(watchedValue)

  const requestAdd = useCallback(
    (ctx: { dependencyValues: Record<string, unknown> }) => {
      if (disclosure.addDisabled) return
      const next = disclosure.seedWhen?.(ctx.dependencyValues) ?? {}
      form.setValue(fullName, next, {
        shouldDirty: true,
        shouldTouch: true,
        shouldValidate: true,
      })
    },
    [disclosure, form, fullName],
  )

  const requestRemove = useCallback(() => {
    clearScalarUnregisterThenUndefined(form, fullName)
  }, [form, fullName])

  return useMemo(
    () => ({
      isPopulated,
      requestAdd,
      requestRemove,
    }),
    [isPopulated, requestAdd, requestRemove],
  )
}
