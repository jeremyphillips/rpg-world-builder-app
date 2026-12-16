'use client'

import { useCallback } from 'react'

import type { OptionalDisclosureConfig } from '../../field-config'
import type { FieldPresenceCommands } from './field-presence.types'
import type { ValueBinding } from './value-binding'

type ValueCommandField = {
  value: unknown
  onChange: (value: unknown) => void
}

/**
 * One command hook. Applies instance `seedWhen` / `populatedWhen`.
 * Does not branch on field kind and does not unregister.
 */
export function useValueCommands(
  field: ValueCommandField,
  binding: ValueBinding,
  instance: {
    disclosure?: OptionalDisclosureConfig
    dependencyValues: Record<string, unknown>
  },
): FieldPresenceCommands {
  const { disclosure, dependencyValues } = instance
  const requestAdd = useCallback(() => {
    const next = disclosure?.seedWhen?.(dependencyValues) ?? binding.seedValue
    field.onChange(next)
  }, [binding.seedValue, dependencyValues, disclosure, field])

  const requestRemove = useCallback(() => {
    field.onChange(binding.clearValue)
  }, [binding.clearValue, field])

  const isPopulated = disclosure?.populatedWhen?.(field.value) ?? binding.isPopulated(field.value)

  return { isPopulated, requestAdd, requestRemove }
}
