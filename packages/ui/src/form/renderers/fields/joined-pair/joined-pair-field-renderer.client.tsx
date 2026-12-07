'use client'

import { useMemo } from 'react'
import { useWatch } from 'react-hook-form'

import type { FieldSize } from '../../../../components/ui/field.client'
import { JoinedPairControlAdapter } from '../../control-adapters/joined-pair-control-adapter.client'
import { buildFieldShellProps } from '../../field-shell-props.lib'
import type { JoinedPairFieldConfig } from '../../../field-config'
import { optionalDisclosureLeafFieldConfig } from '../../../config/optional-disclosure-config.lib'
import {
  optionalDisclosureLeafActions,
  optionalDisclosureShellProps,
} from '../../../config/optional-disclosure-actions.lib'
import { JoinedPairFieldForm } from '../../../../components/ui/joined-pair-field-form.client'
import { resolveOptionalDisclosureOpenControlFeedback } from '../../optional-disclosure/optional-disclosure-open-control-feedback.lib'
import { useLeafFieldPresenceChrome } from '../../presence/use-leaf-field-presence-chrome.client'
import { useJoinedPairFieldRendererState } from './joined-pair-field-renderer-state.client'
import { resolveJoinedPairBoundPaths } from './joined-pair-field-renderer.lib'
import { useJoinedPairFieldPresenceWritePort } from './joined-pair-field-presence-write-port.client'

export interface JoinedPairFieldRendererProps {
  config: JoinedPairFieldConfig
  id: string
  namePrefix?: string
  presentationSize?: FieldSize
  controlSize?: FieldSize
  /** Hoist hint/error to a parent anatomy row message track (e.g. optional disclosure). */
  showLayoutMessage?: boolean
  rowAwareHints?: boolean
}

function JoinedPairStandardField({
  config,
  id,
  namePrefix,
  presentationSize,
  controlSize,
  showLayoutMessage,
  rowAwareHints,
}: JoinedPairFieldRendererProps) {
  const {
    controlSize: resolvedControlSize,
    startOccupant,
    endOccupant,
    controls,
    validation,
    hintPresentation,
    labelVisibility,
  } = useJoinedPairFieldRendererState(config, id, namePrefix, { rowAwareHints })

  return (
    <JoinedPairFieldForm
      {...buildFieldShellProps(
        {
          config,
          id,
          hint: hintPresentation.text,
          hintPosition: hintPresentation.position,
          presentationSize: presentationSize ?? resolvedControlSize,
          controlSize: controlSize ?? resolvedControlSize,
        },
        { error: validation.error },
        { sizes: 'none', label: 'visible' },
      )}
      labelVisibility={labelVisibility}
      size={resolvedControlSize}
      showLayoutMessage={showLayoutMessage}
      start={controls.start}
      end={controls.end}
      startOccupant={startOccupant}
      endOccupant={endOccupant}
    />
  )
}

function JoinedPairDisclosedField({
  config,
  id,
  namePrefix,
  presentationSize,
  controlSize,
  rowAwareHints,
}: JoinedPairFieldRendererProps) {
  const disclosure = config.optionalDisclosure!
  const { startPath } = resolveJoinedPairBoundPaths(config, namePrefix)
  const startValue = useWatch({ name: startPath })
  const writePort = useJoinedPairFieldPresenceWritePort({
    config,
    namePrefix,
    disclosure,
    startValue,
  })

  const leafConfig = optionalDisclosureLeafFieldConfig(config)
  const {
    controlSize: resolvedControlSize,
    startOccupant,
    endOccupant,
    controls,
    validation,
    hintPresentation,
    labelVisibility,
  } = useJoinedPairFieldRendererState(leafConfig, id, namePrefix, { rowAwareHints })

  const presence = useLeafFieldPresenceChrome({
    disclosure,
    config: leafConfig,
    namePrefix,
    fullName: startPath,
    writePort,
    openPolicy: 'manual-or-populated',
    seedWhenOpening: false,
  })

  const shell = buildFieldShellProps(
    {
      config: leafConfig,
      id,
      hint: hintPresentation.text,
      hintPosition: hintPresentation.position,
      presentationSize: presentationSize ?? resolvedControlSize,
      controlSize: controlSize ?? resolvedControlSize,
    },
    { error: validation.error },
    { sizes: 'none', label: 'visible' },
  )

  const labelId = `${id}-label`
  const feedback = resolveOptionalDisclosureOpenControlFeedback({
    open: presence.open,
    controlId: id,
    error: validation.error,
    invalid: Boolean(validation.error),
    hint: hintPresentation.text,
    hintPosition: hintPresentation.position,
    describedBy: undefined,
  })

  const controlStart = useMemo(
    () => ({
      ...controls.start,
      hasError: feedback.controlInvalid || controls.start.hasError,
      describedBy: feedback.controlDescribedBy ?? controls.start.describedBy,
    }),
    [controls.start, feedback.controlDescribedBy, feedback.controlInvalid],
  )

  const joinedPairControl = (
    <JoinedPairControlAdapter
      labelId={labelId}
      controlSize={resolvedControlSize}
      disabled={config.disabled}
      required={config.required}
      invalid={feedback.controlInvalid || Boolean(validation.error)}
      start={controlStart}
      end={controls.end}
      startOccupant={startOccupant}
      endOccupant={endOccupant}
    />
  )

  return (
    <JoinedPairFieldForm
      {...shell}
      labelVisibility={labelVisibility}
      size={resolvedControlSize}
      showLayoutMessage={false}
      start={controls.start}
      end={controls.end}
      startOccupant={startOccupant}
      endOccupant={endOccupant}
      leafPresence={{
        presence,
        disclosure,
        disclosureActions: optionalDisclosureShellProps(
          optionalDisclosureLeafActions({ label: config.label, optionalDisclosure: disclosure }),
        ),
        feedback,
        control: joinedPairControl,
      }}
    />
  )
}

/** RHF adapter for standalone `joinedPair` fields — one controller per bound occupant. */
export function JoinedPairFieldRenderer(props: JoinedPairFieldRendererProps) {
  if (props.config.optionalDisclosure) {
    return <JoinedPairDisclosedField {...props} />
  }

  return <JoinedPairStandardField {...props} />
}
