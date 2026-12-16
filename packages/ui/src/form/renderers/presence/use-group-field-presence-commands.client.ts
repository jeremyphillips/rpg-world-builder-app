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
import type { FieldPresenceCommands } from './field-presence.types'

const setValueOptions = {
  shouldDirty: true,
  shouldTouch: true,
  shouldValidate: true,
} as const

/** Group binder: seed/clear for optional-disclosure groups. Does not unregister. */
export function useGroupFieldPresenceCommands({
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
}): FieldPresenceCommands {
  const { setValue, getValues } = useFormContext()

  const isPopulated = optionalGroupPopulated(formRecord, disclosure, watched, namePrefix)

  const requestAdd = useCallback(() => {
    const shouldSeed = disclosure.shouldSeedWhen?.(watched) ?? !groupWatchedHasContent(watched)
    if (!disclosure.seedWhen || !shouldSeed) return
    const seedValues = getValues() as Record<string, unknown>
    setValue(fullName, disclosure.seedWhen(seedValues), setValueOptions)
  }, [disclosure, fullName, getValues, setValue, watched])

  const requestRemove = useCallback(() => {
    const pathsToClear = resolveOptionalDisclosureClearPaths(disclosure, fullName).map((path) =>
      path === fullName ? path : resolveDependsOnWatchName(path, namePrefix),
    )
    for (const path of pathsToClear) {
      setValue(path, undefined, setValueOptions)
    }
  }, [disclosure, fullName, namePrefix, setValue])

  return useMemo(
    () => ({
      isPopulated,
      requestAdd,
      requestRemove,
    }),
    [isPopulated, requestAdd, requestRemove],
  )
}
