'use client'

import { useDependsOnValues } from '../../../config/form-depends-on.client'
import { optionalDisclosureDependsOnPaths } from '../../../config/optional-disclosure-config.lib'
import type { FieldSize } from '../../../../components/ui/field.client'
import { buildFieldShellProps } from '../../field-shell-props.lib'
import type { JoinedPairFieldConfig } from '../../../field-config'
import { JoinedPairFieldForm } from '../../../../components/ui/joined-pair-field-form.client'
import { FieldPresenceProvider } from '../../presence/field-presence-context.client'
import { resolveLeafPresenceFrame } from '../../presence/resolve-leaf-presence-frame'
import {
  joinedPairRegistrationValue,
  projectJoinedPairControl,
} from '../../presence/standard-control-projections'
import { useValueCommands } from '../../presence/use-value-commands.client'
import { useJoinedPairFieldRendererState } from './joined-pair-field-renderer-state.client'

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

/** RHF adapter for standalone `joinedPair` fields — one controller per bound occupant. */
export function JoinedPairFieldRenderer({
  config,
  id,
  namePrefix,
  presentationSize,
  controlSize,
  showLayoutMessage,
  rowAwareHints,
}: JoinedPairFieldRendererProps) {
  const projected = projectJoinedPairControl(config)
  const {
    controlSize: resolvedControlSize,
    startOccupant,
    endOccupant,
    controls,
    validation,
    hintPresentation,
    labelVisibility,
    startValue,
    onStartChange,
  } = useJoinedPairFieldRendererState(
    { ...config, start: projected.start, end: projected.end },
    id,
    namePrefix,
    { rowAwareHints },
  )
  const binding = joinedPairRegistrationValue(config)
  const disclosure = config.optionalDisclosure
  const dependencyValues = useDependsOnValues(
    disclosure ? optionalDisclosureDependsOnPaths(disclosure) : [],
    namePrefix,
  )
  const gateValues = useDependsOnValues(disclosure?.addGate?.dependsOn ?? [], namePrefix)
  const commands = useValueCommands({ value: startValue, onChange: onStartChange }, binding, {
    disclosure,
    dependencyValues,
  })
  const frame = resolveLeafPresenceFrame({
    disclosure,
    label: projected.label,
    commands,
    dependencyValues,
    gateValues,
    binding,
    fullName: namePrefix ? `${namePrefix}.${config.start.name}` : config.start.name,
  })

  return (
    <FieldPresenceProvider value={frame}>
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
    </FieldPresenceProvider>
  )
}
