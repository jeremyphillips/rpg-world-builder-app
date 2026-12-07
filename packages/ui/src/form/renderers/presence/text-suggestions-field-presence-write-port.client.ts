'use client'

import { useCallback, useMemo } from 'react'
import type { ControllerRenderProps } from 'react-hook-form'

import type { TextSuggestionsFieldConfig } from '../../field-config'
import { useDependsOnValues } from '../../config/form-depends-on.client'
import type { LeafOptionalDisclosureBinding } from './leaf-optional-disclosure-binding.types'
import {
  defaultTextFieldPopulated,
  useScalarFieldPresenceWritePort,
} from './field-presence-write-port-scalar.client'

/** Family binder write port for schema text-suggestions optional disclosure fields. */
export function useTextSuggestionsLeafOptionalDisclosureBinding(
  fullName: string,
  namePrefix: string | undefined,
  config: TextSuggestionsFieldConfig,
  field: ControllerRenderProps,
): LeafOptionalDisclosureBinding | undefined {
  const disclosure = config.optionalDisclosure
  if (!disclosure) return undefined

  const suggestionDrivers = useDependsOnValues(config.suggestions.dependsOn, namePrefix)
  const dependencyResetKey = useMemo(() => JSON.stringify(suggestionDrivers), [suggestionDrivers])

  const clearValue = useCallback(() => {
    field.onChange('')
  }, [field])

  const writePort = useScalarFieldPresenceWritePort({
    fullName,
    disclosure,
    watchedValue: field.value,
    isPopulated: defaultTextFieldPopulated(field.value),
    seedValue: () => {},
    clearValue,
  })

  return {
    disclosure,
    namePrefix,
    fullName,
    openPolicy: 'manual-or-populated',
    seedWhenOpening: false,
    dependencyResetKey,
    writePort,
  }
}
