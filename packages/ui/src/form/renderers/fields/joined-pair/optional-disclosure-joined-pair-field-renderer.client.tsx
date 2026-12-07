'use client'

import { useMemo } from 'react'
import { useFormContext, useWatch } from 'react-hook-form'

import { OptionalFieldDisclosure } from '../../../../components/ui/optional-field-disclosure.client'
import { useFieldRowParticipation } from '../../../../components/ui/field-row-anatomy.context'
import type { JoinedPairFieldConfig, OptionalDisclosureConfig } from '../../../field-config'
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
import { JoinedPairControlAdapter } from '../../control-adapters/joined-pair-control-adapter.client'
import { OptionalDisclosureControlSurface } from '../../optional-disclosure/optional-disclosure-control-surface.client'
import { resolveOptionalDisclosureOpenControlFeedback } from '../../optional-disclosure/optional-disclosure-open-control-feedback.lib'
import {
  useOptionalDisclosureLeafClear,
  useOptionalDisclosureManualOpen,
} from '../../optional-disclosure/optional-disclosure-leaf-presence.client'
import type { ResolvedFieldRender } from '../../field-resolved-render.types'
import { useJoinedPairFieldRendererState } from './joined-pair-field-renderer-state.client'
import { resolveJoinedPairBoundPaths } from './joined-pair-field-renderer.lib'

function defaultOptionalJoinedPairPopulated(value: unknown): boolean {
  return typeof value === 'number' && Number.isFinite(value)
}

type OptionalDisclosureJoinedPairFieldRendererProps = {
  config: JoinedPairFieldConfig
  disclosure: OptionalDisclosureConfig
  resolved: ResolvedFieldRender
}

/** Optional-disclosure wrapper for schema-driven joined-pair fields. */
export function OptionalDisclosureJoinedPairFieldRenderer({
  config,
  disclosure,
  resolved,
}: OptionalDisclosureJoinedPairFieldRendererProps) {
  assertOptionalDisclosureFieldConfig(config)
  const { setValue, unregister } = useFormContext()
  const inAnatomyRow = useFieldRowParticipation()
  const { startPath } = resolveJoinedPairBoundPaths(config, resolved.namePrefix)
  const watchedStart = useWatch({ name: startPath })
  const populated =
    disclosure.populatedWhen?.(watchedStart) ?? defaultOptionalJoinedPairPopulated(watchedStart)
  const { open, setManualOpen } = useOptionalDisclosureManualOpen({
    disclosure,
    hasValue: populated,
  })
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
  const { controlSize, startOccupant, endOccupant, controls, validation, hintPresentation } =
    useJoinedPairFieldRendererState(leafConfig, resolved.id, resolved.namePrefix, {
      rowAwareHints: inAnatomyRow,
    })

  const clear = () => {
    unregister(startPath, { keepDefaultValue: true, keepDirty: false })
    setTimeout(() => {
      setValue(startPath, undefined, {
        shouldDirty: true,
        shouldTouch: true,
        shouldValidate: true,
      })
    }, 0)
  }

  const { attemptClear, confirmDialog } = useOptionalDisclosureLeafClear({
    disclosure,
    clearingFields: [config],
    onClearValue: clear,
    onAfterClear: () => setManualOpen(false),
  })

  const feedback = resolveOptionalDisclosureOpenControlFeedback({
    open,
    controlId: resolved.id,
    error: validation.error,
    invalid: validation.invalid,
    hint: hintPresentation.text ?? resolved.hint,
    hintPosition: hintPresentation.position ?? resolved.hintPosition,
    describedBy: validation.describedBy,
  })

  const controlStart = useMemo(
    () => ({
      ...controls.start,
      hasError: feedback.controlInvalid || controls.start.hasError,
      describedBy: feedback.controlDescribedBy ?? controls.start.describedBy,
    }),
    [controls.start, feedback.controlDescribedBy, feedback.controlInvalid],
  )

  const handleOpenChange = (nextOpen: boolean) => {
    if (nextOpen && addDisabled) return
    setManualOpen(nextOpen)
  }

  return (
    <>
      <OptionalFieldDisclosure
        controlId={resolved.id}
        fieldLabel={config.label}
        {...optionalDisclosureShellProps(
          optionalDisclosureLeafActions({ label: config.label, optionalDisclosure: disclosure }),
        )}
        open={open}
        onOpenChange={handleOpenChange}
        onRemove={attemptClear}
        size={resolved.presentationSize}
        controlSize={resolved.controlSize}
        labeled={disclosure.labeled}
        summary={summary ?? collapsedSummary}
        addDisabled={addDisabled}
        hint={feedback.disclosureHint}
        error={feedback.disclosureError}
      >
        {open ? (
          <OptionalDisclosureControlSurface
            width={leafConfig.width}
            chrome={leafConfig.chrome}
            presentationSize={resolved.presentationSize}
          >
            <JoinedPairControlAdapter
              labelId={`${resolved.id}-label`}
              controlSize={controlSize}
              disabled={leafConfig.disabled}
              required={leafConfig.required}
              invalid={feedback.controlInvalid}
              start={controlStart}
              end={controls.end}
              startOccupant={startOccupant}
              endOccupant={endOccupant}
            />
          </OptionalDisclosureControlSurface>
        ) : null}
      </OptionalFieldDisclosure>
      {confirmDialog}
    </>
  )
}
