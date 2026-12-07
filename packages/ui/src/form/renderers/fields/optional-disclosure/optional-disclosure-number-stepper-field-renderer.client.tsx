'use client'

import { useMemo } from 'react'
import { useController, useFormContext, useWatch } from 'react-hook-form'

import { NumberStepperControlAdapter } from '../../control-adapters/number-stepper-control-adapter.client'
import { OptionalDisclosureControlSurface } from '../../optional-disclosure/optional-disclosure-control-surface.client'
import { resolveOptionalDisclosureOpenControlFeedback } from '../../optional-disclosure/optional-disclosure-open-control-feedback.lib'
import { useOptionalDisclosureLeafClear } from '../../optional-disclosure/optional-disclosure-leaf-presence.client'
import { OptionalFieldDisclosure } from '../../../../components/ui/optional-field-disclosure.client'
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
  const feedback = resolveOptionalDisclosureOpenControlFeedback({
    open,
    controlId: resolved.id,
    error: validation.error,
    invalid: validation.invalid,
    hint: resolved.hint,
    hintPosition: resolved.hintPosition,
    describedBy: validation.describedBy,
  })
  const { attemptClear, confirmDialog } = useOptionalDisclosureLeafClear({
    disclosure,
    clearingFields: [config],
    onClearValue: clear,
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
        hint={feedback.disclosureHint}
        error={feedback.disclosureError}
      >
        {open ? (
          <NumberStepperFieldBody
            config={leafConfig}
            fullName={resolved.fullName}
            id={resolved.id}
            controlSize={resolved.controlSize}
            presentationSize={resolved.presentationSize}
            feedback={feedback}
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
  controlSize,
  presentationSize,
  feedback,
}: {
  config: NumberFieldConfig
  fullName: string
  id: string
  controlSize: FieldSize
  presentationSize: FieldSize
  feedback: ReturnType<typeof resolveOptionalDisclosureOpenControlFeedback>
}) {
  const { field } = useController({ name: fullName })

  return (
    <OptionalDisclosureControlSurface
      width={config.width}
      chrome={config.chrome}
      presentationSize={presentationSize}
    >
      <NumberStepperControlAdapter
        id={id}
        fieldValue={field.value}
        controlSize={controlSize}
        disabled={config.disabled}
        invalid={feedback.controlInvalid}
        describedBy={feedback.controlDescribedBy}
        stepperLabel={config.label}
        emptySeed={config.emptySeed}
        min={config.min}
        max={config.max}
        step={config.step}
        digits={config.digits}
        defaultValue={config.defaultValue}
        onChange={field.onChange}
        onBlur={field.onBlur}
      />
    </OptionalDisclosureControlSurface>
  )
}
