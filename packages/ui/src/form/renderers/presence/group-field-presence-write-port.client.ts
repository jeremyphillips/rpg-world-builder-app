'use client'

import { useCallback, useMemo } from 'react'
import { useFormContext } from 'react-hook-form'

import type { GroupConfig } from '../../field-config'
import { resolveDependsOnWatchName } from '../../config/form-depends-on.lib'
import {
  groupWatchedHasContent,
  optionalGroupPopulated,
  resolveOptionalDisclosureClearPaths,
} from '../../containers/optional-disclosure-group.lib'
import type { FieldPresenceWritePort } from './field-presence-write-port.types'

const setValueOptions = {
  shouldDirty: true,
  shouldTouch: true,
  shouldValidate: true,
} as const

/** Group binder write port: seed/clear/unregister for optional-disclosure groups. */
export function useGroupFieldPresenceWritePort({
  disclosure,
  fullName,
  namePrefix,
  formRecord,
  watched,
}: {
  disclosure: NonNullable<GroupConfig['optionalDisclosure']>
  fullName: string
  namePrefix?: string
  formRecord: Record<string, unknown>
  watched: unknown
}): FieldPresenceWritePort {
  const { setValue, unregister, getValues } = useFormContext()

  const isPopulated = optionalGroupPopulated(formRecord, disclosure, watched, namePrefix)

  const requestAdd = useCallback(
    (_ctx: { dependencyValues: Record<string, unknown> }) => {
      const shouldSeed = disclosure.shouldSeedWhen?.(watched) ?? !groupWatchedHasContent(watched)
      if (!disclosure.seedWhen || !shouldSeed) return
      const seedValues = getValues() as Record<string, unknown>
      setValue(fullName, disclosure.seedWhen(seedValues), setValueOptions)
    },
    [disclosure, fullName, getValues, setValue, watched],
  )

  const requestRemove = useCallback(() => {
    const pathsToClear = resolveOptionalDisclosureClearPaths(disclosure, fullName).map((path) =>
      path === fullName ? path : resolveDependsOnWatchName(path, namePrefix),
    )
    for (const path of pathsToClear) {
      setValue(path, undefined, setValueOptions)
    }
    for (const path of pathsToClear) {
      unregister(path, { keepDefaultValue: true, keepDirty: false })
    }
  }, [disclosure, fullName, namePrefix, setValue, unregister])

  return useMemo(
    () => ({
      isPopulated,
      requestAdd,
      requestRemove,
    }),
    [isPopulated, requestAdd, requestRemove],
  )
}
