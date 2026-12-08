'use client'

import { useCallback, useMemo } from 'react'
import { useFormContext } from 'react-hook-form'

import type { JoinedPairFieldConfig, OptionalDisclosureConfig } from '../../../field-config'
import type { FieldPresenceWritePort } from '../../presence/field-presence-write-port.types'
import { clearScalarUnregisterThenUndefined } from '../../presence/field-presence-write-port-scalar.client'
import { resolveJoinedPairBoundPaths } from './joined-pair-field-renderer.lib'

export function defaultOptionalJoinedPairPopulated(value: unknown): boolean {
  return typeof value === 'number' && Number.isFinite(value)
}

/** Joined-pair family binder write port for optional disclosure clears. */
export function useJoinedPairFieldPresenceWritePort({
  config,
  namePrefix,
  disclosure,
  startValue,
}: {
  config: JoinedPairFieldConfig
  namePrefix?: string
  disclosure: OptionalDisclosureConfig
  startValue: unknown
}): FieldPresenceWritePort {
  const form = useFormContext()
  const { startPath } = resolveJoinedPairBoundPaths(config, namePrefix)
  const isPopulated =
    disclosure.populatedWhen?.(startValue) ?? defaultOptionalJoinedPairPopulated(startValue)

  const requestAdd = useCallback((_ctx: { dependencyValues: Record<string, unknown> }) => {
    // Joined-pair optional fields expand via manual open; seed occurs on first edit.
  }, [])

  const requestRemove = useCallback(() => {
    clearScalarUnregisterThenUndefined(form, startPath)
  }, [form, startPath])

  return useMemo(
    () => ({
      isPopulated,
      requestAdd,
      requestRemove,
    }),
    [isPopulated, requestAdd, requestRemove],
  )
}
