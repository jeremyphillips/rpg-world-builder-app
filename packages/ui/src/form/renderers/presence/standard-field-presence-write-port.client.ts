'use client'

import { useCallback } from 'react'
import { useFormContext, useWatch } from 'react-hook-form'
import type { ControllerRenderProps } from 'react-hook-form'

import type { NumberFieldConfig } from '../../field-config'
import type { StandardRegistryFieldConfig } from '../field-renderer-families.lib'
import type { LeafOptionalDisclosureBinding } from './leaf-optional-disclosure-binding.types'
import {
  clearScalarUnregisterThenUndefined,
  defaultOptionalNumberPopulated,
  defaultTextFieldPopulated,
  useScalarFieldPresenceWritePort,
} from './field-presence-write-port-scalar.client'

const inertDisclosure = { intent: 'add' as const, addLabel: '', removeLabel: '' }

/** Family binder write port for standard-registry pilot optional disclosure fields. */
export function useStandardLeafOptionalDisclosureBinding(
  fullName: string,
  namePrefix: string | undefined,
  renderConfig: StandardRegistryFieldConfig,
  progressiveField: ControllerRenderProps,
): LeafOptionalDisclosureBinding | undefined {
  const disclosure =
    'optionalDisclosure' in renderConfig ? renderConfig.optionalDisclosure : undefined
  const form = useFormContext()
  const watchedValue = useWatch({ name: fullName })

  const isTextPilot = renderConfig.type === 'text' && Boolean(disclosure)
  const isStepperPilot =
    renderConfig.type === 'number' && renderConfig.control === 'stepper' && Boolean(disclosure)

  const textClearValue = useCallback(() => {
    if (!isTextPilot) return
    progressiveField.onChange('')
  }, [isTextPilot, progressiveField])

  const textSeedValue = useCallback(() => {
    /* text opens empty — no seed write */
  }, [])

  const numberConfig = renderConfig.type === 'number' ? (renderConfig as NumberFieldConfig) : null

  const stepperSeedValue = useCallback(
    (deps: Record<string, unknown>) => {
      if (!isStepperPilot || !disclosure || !numberConfig) return
      const next =
        disclosure.seedWhen?.(deps) ??
        numberConfig.emptySeed ??
        numberConfig.min ??
        numberConfig.defaultValue ??
        0
      form.setValue(fullName, next, {
        shouldDirty: true,
        shouldTouch: true,
        shouldValidate: true,
      })
    },
    [disclosure, form, fullName, isStepperPilot, numberConfig],
  )

  const stepperClearValue = useCallback(() => {
    if (!isStepperPilot) return
    clearScalarUnregisterThenUndefined(form, fullName)
  }, [form, fullName, isStepperPilot])

  const textWritePort = useScalarFieldPresenceWritePort({
    fullName,
    disclosure: disclosure ?? inertDisclosure,
    watchedValue: progressiveField.value,
    isPopulated: isTextPilot ? defaultTextFieldPopulated(progressiveField.value) : false,
    seedValue: textSeedValue,
    clearValue: textClearValue,
  })

  const stepperWritePort = useScalarFieldPresenceWritePort({
    fullName,
    disclosure: disclosure ?? inertDisclosure,
    watchedValue,
    isPopulated: isStepperPilot
      ? (disclosure?.populatedWhen?.(watchedValue) ?? defaultOptionalNumberPopulated(watchedValue))
      : false,
    seedValue: stepperSeedValue,
    clearValue: stepperClearValue,
  })

  if (!disclosure) return undefined
  if (isTextPilot) {
    return {
      disclosure,
      namePrefix,
      fullName,
      openPolicy: 'manual-or-populated',
      seedWhenOpening: false,
      writePort: textWritePort,
    }
  }
  if (isStepperPilot) {
    return {
      disclosure,
      namePrefix,
      fullName,
      openPolicy: 'populated-only',
      seedWhenOpening: true,
      writePort: stepperWritePort,
    }
  }
  return undefined
}
