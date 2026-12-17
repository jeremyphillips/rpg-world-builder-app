'use client'

import type { ReactElement, ReactNode } from 'react'

import { Field } from './field.client'
import type { FieldControlBand } from './field-control-band.variants'
import { FieldControlRegion } from './field-anatomy-regions'
import {
  fieldInlineCheckboxControlColumnClasses,
  fieldInlineSwitchControlColumnClasses,
  fieldInlineToggleRowClasses,
  fieldLabelHintStackClasses,
  type FieldLabelPlacement,
} from './field.variants'
import { cn } from '../../../lib/utils'
import {
  assertValidControlRegionParticipation,
  fieldControlParticipationDataAttribute,
  resolveFieldControlRegionParticipation,
  type FieldControlRegionParticipation,
} from './field-region-participation.lib'

export type FieldControlRegionParticipationRenderInput = {
  participation?: FieldControlRegionParticipation
  controlBand: FieldControlBand
  control: ReactElement | ReactNode
  wrapControl?: boolean
  controlBandClassName: string
  /** Sr-only owned label rendered above the control inside the interactive band. */
  accessibleLabel?: ReactNode
  /** Inline checkbox/switch — label + hint beside the control column. */
  inlineToggle?: {
    label: ReactNode
    hintBelowLabel?: ReactNode
    /** Control column height aligns the switch/checkbox on the name line. */
    placement?: Extract<FieldLabelPlacement, 'inlineSwitch' | 'inlineCheckbox'>
  }
}

export type FieldControlRegionParticipationRenderResult = {
  participationAttr: string
  content: ReactNode
}

function resolveControlRegionContent(
  input: FieldControlRegionParticipationRenderInput,
  resolved: FieldControlRegionParticipation,
): ReactNode | null {
  const controlNode =
    input.wrapControl !== false ? (
      <Field.Control>{input.control as ReactElement}</Field.Control>
    ) : (
      input.control
    )

  if (resolved.kind === 'absent') return null
  if (resolved.kind === 'copyOnly') return resolved.node
  if (resolved.kind === 'semanticOnly') return resolved.node

  if (input.inlineToggle) {
    const controlColumnClasses =
      input.inlineToggle.placement === 'inlineSwitch'
        ? fieldInlineSwitchControlColumnClasses
        : fieldInlineCheckboxControlColumnClasses
    return (
      <div className={input.controlBandClassName}>
        <div className={fieldInlineToggleRowClasses}>
          <div className={controlColumnClasses}>{controlNode}</div>
          <div className={cn(fieldLabelHintStackClasses, 'min-w-0 flex-1')}>
            {input.inlineToggle.label}
            {input.inlineToggle.hintBelowLabel}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className={input.controlBandClassName}>
      {input.accessibleLabel}
      {controlNode}
    </div>
  )
}

/** Resolves participation → band content and `data-field-region-participation` (does not mount). */
export function resolveFieldControlRegionParticipationRender(
  input: FieldControlRegionParticipationRenderInput,
): FieldControlRegionParticipationRenderResult | null {
  const resolved = resolveFieldControlRegionParticipation({
    participation: input.participation,
    controlBand: input.controlBand,
  })
  assertValidControlRegionParticipation(resolved)
  const content = resolveControlRegionContent(input, resolved)
  if (content == null) return null
  return {
    participationAttr: fieldControlParticipationDataAttribute(resolved),
    content,
  }
}

export type FieldControlRegionParticipationMountProps =
  FieldControlRegionParticipationRenderInput & {
    /** Anatomy three-region shell (`data-field-control-region`) vs settings/inline band only. */
    surface?: 'anatomyRegion' | 'band'
  }

/**
 * Shared control-region participation mount — FieldLayout, settings, and active inline.
 */
export function FieldControlRegionParticipationMount({
  surface = 'anatomyRegion',
  ...input
}: FieldControlRegionParticipationMountProps): ReactNode {
  const resolved = resolveFieldControlRegionParticipationRender(input)
  if (!resolved) return null

  if (surface === 'anatomyRegion') {
    return (
      <FieldControlRegion data-field-region-participation={resolved.participationAttr}>
        {resolved.content}
      </FieldControlRegion>
    )
  }

  return <div data-field-region-participation={resolved.participationAttr}>{resolved.content}</div>
}
