'use client'

import {
  FieldsetLegendHeaderComposition,
  FieldsetLegendPresentationHeader,
} from '../../form/presentation/fieldset-legend-header-composition.client'
import { resolveEffectiveFormHeaderScaleFromLegendSize } from '../../form/presentation/form-header-stack-typography.lib'
import type { FieldSize } from './field.client'
import type { FieldGroupLegendSize, FieldRhythm, FormHeadingScale } from './field.variants'

export type FieldGroupLegendProps = {
  legend: string
  legendSrOnly?: boolean
  hint?: string
  hintId?: string
  /** Non-interactive status/decoration beside the legend label (group headings only). */
  legendAccessory?: React.ReactNode
  /** Trailing compact inline action on the legend row end. */
  legendAction?: React.ReactNode
  legendSize: FieldGroupLegendSize
  fieldSize?: FieldSize
  headingScale?: FormHeadingScale
  legendChromeClassName: string
  collapsible: boolean
  rhythm?: FieldRhythm
  open?: boolean
  onToggle?: () => void
}

export function FieldGroupLegend({
  legend,
  legendSrOnly = false,
  hint,
  hintId,
  legendAccessory,
  legendAction,
  legendSize,
  fieldSize = 'md',
  headingScale,
  legendChromeClassName,
  collapsible,
  rhythm = 'comfortable',
  open,
  onToggle,
}: FieldGroupLegendProps) {
  const presentationScale = resolveEffectiveFormHeaderScaleFromLegendSize({
    legendSize,
    headingScale,
  })

  if (legendSrOnly && !collapsible) {
    return (
      <>
        <legend className="sr-only">{legend}</legend>
        <FieldsetLegendPresentationHeader
          label={legend}
          hint={hint}
          hintId={hintId}
          headingScale={presentationScale}
          rhythm={rhythm}
          size={fieldSize}
          action={legendAction}
          labelAccessory={legendAccessory}
          omitLabel
          headingClassName="ui-field-group__heading"
        />
      </>
    )
  }

  return (
    <FieldsetLegendHeaderComposition
      label={legend}
      hint={hint}
      hintId={hintId}
      headingScale={presentationScale}
      rhythm={rhythm}
      size={fieldSize}
      labelAccessory={legendAccessory}
      action={legendAction}
      inFlowLegend={presentationScale === 'field'}
      legendChromeClassName={legendChromeClassName}
      headingClassName="ui-field-group__heading"
      collapsible={collapsible}
      open={open}
      onToggle={onToggle}
      legendSrOnly={legendSrOnly}
    />
  )
}
