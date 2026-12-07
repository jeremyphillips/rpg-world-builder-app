'use client'

import { useCallback } from 'react'
import type { ControllerRenderProps } from 'react-hook-form'

import type { SelectFieldConfig } from '../../field-config'
import { defaultSelectFieldPopulated } from '../fields/select/select-field-renderer.lib'
import type { LeafOptionalDisclosureBinding } from './leaf-optional-disclosure-binding.types'
import { useScalarFieldPresenceWritePort } from './field-presence-write-port-scalar.client'

/** Family binder write port for schema select optional disclosure fields. */
export function useSelectLeafOptionalDisclosureBinding(
  fullName: string,
  namePrefix: string | undefined,
  config: SelectFieldConfig,
  field: ControllerRenderProps,
): LeafOptionalDisclosureBinding | undefined {
  const disclosure = config.optionalDisclosure
  if (!disclosure) return undefined

  const clearValue = useCallback(() => {
    field.onChange('')
  }, [field])

  const writePort = useScalarFieldPresenceWritePort({
    fullName,
    disclosure,
    watchedValue: field.value,
    isPopulated: defaultSelectFieldPopulated(field.value),
    seedValue: () => {},
    clearValue,
  })

  return {
    disclosure,
    namePrefix,
    fullName,
    openPolicy: 'manual-or-populated',
    seedWhenOpening: false,
    writePort,
  }
}
