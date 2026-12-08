'use client'

import { useCallback } from 'react'
import { useFormContext, useWatch } from 'react-hook-form'
import type { ControllerRenderProps } from 'react-hook-form'

import type { ComboboxFieldConfig, NumberFieldConfig } from '../../field-config'
import type { StandardRegistryFieldConfig } from '../field-renderer-families.lib'
import type { LeafOptionalDisclosureBinding } from './leaf-optional-disclosure-binding.types'
import {
  clearScalarUnregisterThenUndefined,
  defaultComboboxFieldPopulated,
  defaultOptionalNumberPopulated,
  defaultRichTextFieldPopulated,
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
  const isTextareaPilot = renderConfig.type === 'textarea' && Boolean(disclosure)
  const isRichTextPilot = renderConfig.type === 'richtext' && Boolean(disclosure)
  const isStepperPilot =
    renderConfig.type === 'number' && renderConfig.control === 'stepper' && Boolean(disclosure)
  const isComboboxPilot = renderConfig.type === 'combobox' && Boolean(disclosure)
  const comboboxConfig =
    renderConfig.type === 'combobox' ? (renderConfig as ComboboxFieldConfig) : null

  const textClearValue = useCallback(() => {
    if (!isTextPilot) return
    progressiveField.onChange('')
  }, [isTextPilot, progressiveField])

  const textSeedValue = useCallback(() => {
    /* scalar string opens empty — no seed write */
  }, [])

  const textareaClearValue = useCallback(() => {
    if (!isTextareaPilot) return
    progressiveField.onChange('')
  }, [isTextareaPilot, progressiveField])

  const richTextClearValue = useCallback(() => {
    if (!isRichTextPilot) return
    progressiveField.onChange('')
  }, [isRichTextPilot, progressiveField])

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

  const comboboxClearValue = useCallback(() => {
    if (!isComboboxPilot || !comboboxConfig) return
    progressiveField.onChange(comboboxConfig.multiple ? [] : '')
  }, [comboboxConfig, isComboboxPilot, progressiveField])

  const scalarStringSeedValue = textSeedValue

  const textWritePort = useScalarFieldPresenceWritePort({
    fullName,
    disclosure: disclosure ?? inertDisclosure,
    watchedValue: progressiveField.value,
    isPopulated: isTextPilot ? defaultTextFieldPopulated(progressiveField.value) : false,
    seedValue: scalarStringSeedValue,
    clearValue: textClearValue,
  })

  const textareaWritePort = useScalarFieldPresenceWritePort({
    fullName,
    disclosure: disclosure ?? inertDisclosure,
    watchedValue: progressiveField.value,
    isPopulated: isTextareaPilot ? defaultTextFieldPopulated(progressiveField.value) : false,
    seedValue: scalarStringSeedValue,
    clearValue: textareaClearValue,
  })

  const richTextWritePort = useScalarFieldPresenceWritePort({
    fullName,
    disclosure: disclosure ?? inertDisclosure,
    watchedValue: progressiveField.value,
    isPopulated: isRichTextPilot ? defaultRichTextFieldPopulated(progressiveField.value) : false,
    seedValue: scalarStringSeedValue,
    clearValue: richTextClearValue,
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

  const comboboxWritePort = useScalarFieldPresenceWritePort({
    fullName,
    disclosure: disclosure ?? inertDisclosure,
    watchedValue: progressiveField.value,
    isPopulated: isComboboxPilot
      ? defaultComboboxFieldPopulated(progressiveField.value, comboboxConfig?.multiple)
      : false,
    seedValue: scalarStringSeedValue,
    clearValue: comboboxClearValue,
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
  if (isTextareaPilot) {
    return {
      disclosure,
      namePrefix,
      fullName,
      openPolicy: 'manual-or-populated',
      seedWhenOpening: false,
      writePort: textareaWritePort,
    }
  }
  if (isRichTextPilot) {
    return {
      disclosure,
      namePrefix,
      fullName,
      openPolicy: 'rich-text',
      seedWhenOpening: false,
      writePort: richTextWritePort,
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
  if (isComboboxPilot) {
    return {
      disclosure,
      namePrefix,
      fullName,
      openPolicy: 'manual-or-populated',
      seedWhenOpening: false,
      writePort: comboboxWritePort,
    }
  }
  return undefined
}
