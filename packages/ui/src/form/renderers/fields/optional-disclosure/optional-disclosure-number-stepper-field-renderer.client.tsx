'use client'

import { useMemo } from 'react'
import { useController, useFormContext, useWatch } from 'react-hook-form'

import { FormField } from '../../../../components/ui/form-field'
import { NumberStepper } from '../../../../components/ui/number-stepper.client'
import { resolveNumberStepperSizeFromFieldSize } from '../../../../components/ui/number-stepper.variants'
import { OptionalFieldDisclosure } from '../../../../components/ui/optional-field-disclosure.client'
import type { FieldHintPosition } from '../../../../components/ui/field.variants'
import type { FieldSize } from '../../../../components/ui/field.client'
import { useDependsOnValues } from '../../../config/form-depends-on.client'
import {
  optionalDisclosureLeafActions,
  optionalDisclosureShellProps,
} from '../../../config/optional-disclosure-actions.lib'
import {
  assertOptionalDisclosureFieldConfig,
  optionalDisclosureDependsOnPaths,
  optionalDisclosureLeafFieldConfig,
} from '../../../config/optional-disclosure-config.lib'
import type { NumberFieldConfig, OptionalDisclosureConfig } from '../../../field-config'
import { useFieldErrorPresentation } from '../../../context/array-item-presentation.context'
import { useConfirmBeforeClear } from '../../../config/use-confirm-before-clear.client'
import { buildFieldShellProps } from '../../field-shell-props.lib'
import type { ResolvedFieldRender } from '../../field-resolved-render.types'

function defaultOptionalNumberPopulated(value: unknown): boolean {
  if (value === undefined || value === null || value === '') return false
  if (typeof value === 'number') return !Number.isNaN(value)
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value)
    return !Number.isNaN(parsed)
  }
  return false
}

function resolveNumberStepperBinding(
  fieldValue: unknown,
  config: { defaultValue?: number; min?: number },
): { value: number; unbound: boolean } {
  if (typeof fieldValue === 'number') return { value: fieldValue, unbound: false }
  if (config.defaultValue !== undefined) {
    return { value: config.defaultValue ?? config.min ?? 0, unbound: false }
  }
  return { value: 0, unbound: true }
}

type OptionalDisclosureNumberStepperFieldRendererProps = {
  config: NumberFieldConfig
  disclosure: OptionalDisclosureConfig
  resolved: ResolvedFieldRender
}

/** Optional-disclosure wrapper for schema-driven number stepper fields. */
export function OptionalDisclosureNumberStepperFieldRenderer({
  config,
  disclosure,
  resolved,
}: OptionalDisclosureNumberStepperFieldRendererProps) {
  assertOptionalDisclosureFieldConfig(config)
  const { setValue, unregister } = useFormContext()
  const validation = useFieldErrorPresentation(undefined, resolved.fullName)
  const watched = useWatch({ name: resolved.fullName })
  const expandWhenPopulated = disclosure.expandWhenPopulated !== false
  const populated =
    expandWhenPopulated &&
    (disclosure.populatedWhen?.(watched) ?? defaultOptionalNumberPopulated(watched))
  const open = populated
  const dependencyValues = useDependsOnValues(
    optionalDisclosureDependsOnPaths(disclosure),
    resolved.namePrefix,
  )
  const gateValues = useDependsOnValues(disclosure.addGate?.dependsOn ?? [], resolved.namePrefix)
  const addDisabled = useMemo(() => {
    if (disclosure.addDisabled) return true
    const gate = disclosure.addGate
    if (!gate) return false
    return gate.disabledWhen(gateValues)
  }, [disclosure.addDisabled, disclosure.addGate, gateValues])
  const collapsedSummary = useMemo(() => {
    const gate = disclosure.addGate
    if (!gate?.disabledReasonWhen) return undefined
    const reason = gate.disabledReasonWhen(gateValues)
    return reason && addDisabled ? reason : undefined
  }, [addDisabled, disclosure.addGate, gateValues])
  const summary = disclosure.summary?.resolve(dependencyValues, { open })
  const leafConfig = optionalDisclosureLeafFieldConfig(config)

  const seed = () => {
    if (addDisabled) return
    const next =
      disclosure.seedWhen?.(dependencyValues) ??
      config.emptySeed ??
      config.min ??
      config.defaultValue ??
      0
    setValue(resolved.fullName, next, {
      shouldDirty: true,
      shouldTouch: true,
      shouldValidate: true,
    })
  }

  const clear = () => {
    unregister(resolved.fullName, { keepDefaultValue: true, keepDirty: false })
    setTimeout(() => {
      setValue(resolved.fullName, undefined, {
        shouldDirty: true,
        shouldTouch: true,
        shouldValidate: true,
      })
    }, 0)
  }
  const { attemptClear, confirmDialog } = useConfirmBeforeClear({
    confirmBeforeClear: disclosure.confirmBeforeClear,
    clearingFields: [config],
    onClear: clear,
  })

  return (
    <>
      <OptionalFieldDisclosure
        controlId={resolved.id}
        fieldLabel={config.label}
        {...optionalDisclosureShellProps(
          optionalDisclosureLeafActions({ label: config.label, optionalDisclosure: disclosure }),
        )}
        open={open}
        labeled={disclosure.labeled}
        summary={summary ?? collapsedSummary}
        addDisabled={addDisabled}
        onOpenChange={(next) => {
          if (next) seed()
        }}
        onRemove={attemptClear}
        size={resolved.presentationSize}
        controlSize={resolved.controlSize}
      >
        {open ? (
          <NumberStepperFieldBody
            config={leafConfig}
            fullName={resolved.fullName}
            id={resolved.id}
            hint={resolved.hint}
            hintPosition={resolved.hintPosition}
            presentationSize={resolved.presentationSize}
            controlSize={resolved.controlSize}
            validation={validation}
          />
        ) : null}
      </OptionalFieldDisclosure>
      {confirmDialog}
    </>
  )
}

function NumberStepperFieldBody({
  config,
  fullName,
  id,
  hint,
  hintPosition,
  presentationSize,
  controlSize,
  validation,
}: {
  config: NumberFieldConfig
  fullName: string
  id: string
  hint?: string
  hintPosition?: FieldHintPosition
  presentationSize: FieldSize
  controlSize: FieldSize
  validation: { error?: string; invalid?: boolean; describedBy?: string }
}) {
  const { field } = useController({ name: fullName })
  const shell = buildFieldShellProps(
    {
      config,
      id,
      hint,
      hintPosition,
      presentationSize,
      controlSize,
    },
    validation,
    { sizes: 'both', label: 'visible' },
  )

  return (
    <FormField {...shell} labelPosition={config.labelPosition}>
      <NumberStepper
        id={id}
        {...resolveNumberStepperBinding(field.value, config)}
        onChange={field.onChange}
        emptySeed={config.emptySeed}
        min={config.min}
        max={config.max}
        step={config.step}
        digits={config.digits}
        size={resolveNumberStepperSizeFromFieldSize(controlSize)}
        disabled={config.disabled}
        stepperLabel={config.label}
        aria-invalid={validation.invalid || undefined}
        onBlur={field.onBlur}
      />
    </FormField>
  )
}
