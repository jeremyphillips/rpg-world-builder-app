'use client'

import { useCallback, type ReactNode } from 'react'

import {
  Field,
  useFieldRootContext,
  useResolvedFieldControlSize,
  type FieldSize,
} from '../anatomy/field.client'
import {
  pickFieldChromeProps,
  resolveFieldAnatomyWidth,
  type FieldChrome,
} from '../anatomy/field-chrome.variants'
import type { FieldWidth } from '../anatomy/field-control.variants'
import { fieldAnatomyStackVariants, type FieldHintPosition } from '../anatomy/field.variants'
import { wrapFieldAnatomyChrome } from '../anatomy/field-chrome-shell'
import { FieldLayout } from '../anatomy/field-layout'
import {
  JoinedPairControlAdapter,
  type JoinedPairControlAdapterEndSelect,
  type JoinedPairControlAdapterStartNumber,
  type JoinedPairControlAdapterStartSelect,
} from '../../../form/renderers/control-adapters/joined-pair-control-adapter.client'
import type {
  JoinedPairEndOccupantConfig,
  JoinedPairStartOccupantConfig,
} from './joined-pair-field.types'
import { FormFieldLabel } from '../../../form/presentation/form-field-label.client'
import type { FieldLabelVisibility } from '../../../form/form-heading.lib'
import { FieldPresenceProvider } from '../../../form/renderers/presence/field-presence-context.client'
import { useFieldPresenceFrame } from '../../../form/renderers/presence/use-field-presence-frame.client'
import {
  FieldPresenceFrameEffects,
  useFieldPresenceState,
} from '../../../form/renderers/presence/use-field-presence-state.client'
import { buildFieldPresenceRegions } from '../../../form/renderers/presence/build-field-presence-regions'

export type JoinedPairFieldFormStartSelectControl = JoinedPairControlAdapterStartSelect
export type JoinedPairFieldFormStartNumberControl = JoinedPairControlAdapterStartNumber
export type JoinedPairFieldFormEndSelectControl = JoinedPairControlAdapterEndSelect

export interface JoinedPairFieldFormProps {
  id: string
  label: string
  labelVisibility?: FieldLabelVisibility
  error?: string
  hint?: string
  hintPosition?: FieldHintPosition
  info?: ReactNode
  required?: boolean
  disabled?: boolean
  size?: FieldSize
  controlSize?: FieldSize
  width?: FieldWidth
  chrome?: FieldChrome
  start: JoinedPairFieldFormStartSelectControl | JoinedPairFieldFormStartNumberControl
  end:
    | JoinedPairFieldFormEndSelectControl
    | {
        kind: 'label'
        text: string
        ariaLabel: string
      }
  startOccupant: JoinedPairStartOccupantConfig
  endOccupant: JoinedPairEndOccupantConfig
  showLayoutMessage?: boolean
}

function JoinedPairDescribedControl({
  labelId,
  disabled,
  required,
  start,
  end,
  startOccupant,
  endOccupant,
}: Pick<
  JoinedPairFieldFormProps,
  'disabled' | 'required' | 'start' | 'end' | 'startOccupant' | 'endOccupant'
> & { labelId: string }) {
  const { describedBy, hasError } = useFieldRootContext('JoinedPairFieldForm')
  const resolvedControlSize = useResolvedFieldControlSize()
  const describedStart = {
    ...start,
    describedBy: describedBy ?? start.describedBy,
    hasError: Boolean(hasError) || Boolean(start.hasError),
  }
  return (
    <JoinedPairControlAdapter
      labelId={labelId}
      controlSize={resolvedControlSize}
      disabled={disabled}
      required={required}
      invalid={Boolean(hasError) || Boolean(start.hasError)}
      start={describedStart}
      end={end}
      startOccupant={startOccupant}
      endOccupant={endOccupant}
    />
  )
}

/** Standalone joined-pair field shell — one `FieldLayout` return for standard and disclosed. */
export function JoinedPairFieldForm({
  id,
  label,
  labelVisibility = 'visible',
  error,
  hint,
  hintPosition,
  info,
  required,
  disabled,
  size = 'md',
  controlSize,
  width = 'full',
  chrome,
  start,
  end,
  startOccupant,
  endOccupant,
  showLayoutMessage = true,
}: JoinedPairFieldFormProps) {
  const frame = useFieldPresenceFrame()
  const presence = useFieldPresenceState(frame)
  const resetManualOpen = useCallback(() => {
    presence.closeManual()
  }, [presence.closeManual])
  const onRemoved = useCallback(() => {
    presence.closeManual()
    presence.holdClosed()
  }, [presence.closeManual, presence.holdClosed])
  const labelId = `${id}-label`
  const ownedLabel = <FormFieldLabel id={labelId} label={label} required={required} info={info} />
  const adapter = (
    <JoinedPairDescribedControl
      labelId={labelId}
      disabled={disabled}
      required={required}
      start={start}
      end={end}
      startOccupant={startOccupant}
      endOccupant={endOccupant}
    />
  )
  const regions = buildFieldPresenceRegions({
    label: ownedLabel,
    control: adapter,
    presence,
    controlId: id,
    presentationSize: size,
    actionSize: size,
  })
  const showMessage =
    showLayoutMessage && (!presence.active || presence.open || Boolean(presence.chrome?.labeled))
  const control = regions.sourcePreview ? (
    <div className={fieldAnatomyStackVariants({ size })}>
      {regions.sourcePreview}
      {regions.control}
    </div>
  ) : (
    regions.control
  )

  return (
    <FieldPresenceProvider value={undefined}>
      {frame ? (
        <FieldPresenceFrameEffects
          frame={frame}
          confirmRef={presence.confirmRef}
          onResetManualOpen={resetManualOpen}
          onRemoved={onRemoved}
        />
      ) : null}
      {wrapFieldAnatomyChrome({
        chrome,
        size,
        children: (
          <Field.Root
            id={id}
            error={showMessage ? error : undefined}
            hint={showMessage ? hint : undefined}
            hintPosition={hintPosition}
            required={required}
            width={resolveFieldAnatomyWidth(width, chrome)}
            size={size}
            controlSize={controlSize ?? size}
            labelVisibility={labelVisibility}
            {...pickFieldChromeProps({ chrome })}
            anatomy
          >
            <FieldLayout
              wrapControl={false}
              size={size}
              controlSize={controlSize ?? size}
              showMessageRegion={showMessage}
              label={regions.label}
              control={control}
            />
          </Field.Root>
        ),
      })}
    </FieldPresenceProvider>
  )
}
