import { cloneElement, isValidElement, type ReactNode } from 'react'

import type { FieldsetLegendNamingElement } from './fieldset-legend-naming.types'

import { FieldGroupLegendHint } from './field-group-legend-hint.client'
import { cn } from '../../lib/utils'
import { fieldPresentationSizeProps } from './field-presentation.lib'
import {
  fieldLabelVariants,
  fieldSetInFlowLegendClasses,
  type FieldHintPosition,
  type FieldRhythm,
  type FormHeadingScale,
} from './field.variants'
import type { FieldSize } from './field.client'
import { FieldHintBelowLabel } from './field.client'

export function composeFieldsetLegendNamingCluster(
  legend: FieldsetLegendNamingElement,
  options: {
    size: FieldSize
    belowLabelHint: ReactNode
  },
): ReactNode {
  if (!isValidElement<{ className?: string; children?: ReactNode }>(legend)) {
    return (
      <>
        {legend}
        {options.belowLabelHint}
      </>
    )
  }

  const { className: legendClassName, children: labelContent, ...legendRest } = legend.props
  const isSrOnly =
    typeof legendClassName === 'string' &&
    legendClassName.split(/\s+/).some((token) => token === 'sr-only')

  if (isSrOnly) {
    return (
      <>
        {cloneElement(legend, {
          ...legendRest,
          className: cn('sr-only', legendClassName),
          children: labelContent,
        })}
        {options.belowLabelHint}
      </>
    )
  }

  const labelLine = (
    <div {...fieldPresentationSizeProps(options.size)} className={fieldLabelVariants()}>
      {labelContent}
    </div>
  )

  return (
    <>
      {cloneElement(legend, {
        ...legendRest,
        className: cn(fieldSetInFlowLegendClasses, legendClassName),
        children: labelLine,
      })}
      {options.belowLabelHint}
    </>
  )
}

export type FieldsetLegendBelowLabelHintProps = {
  size: FieldSize
  hintPosition?: FieldHintPosition
  hint?: string
  hintId: string
  renderBelowLabelHint: (props: { hint: string; hintId: string; size: FieldSize }) => ReactNode
}

export function fieldsetLegendBelowLabelHint({
  size,
  hintPosition = 'below-label',
  hint,
  hintId,
  renderBelowLabelHint,
}: FieldsetLegendBelowLabelHintProps): ReactNode {
  if (hintPosition !== 'below-label' || !hint) return null
  return renderBelowLabelHint({ hint, hintId, size })
}

/** Below-label hint fieldset sibling — shared by leaf cluster and structural legend headers. */
export function renderFieldsetLegendHintSibling({
  hintText,
  hintId,
  headingScale,
  rhythm,
  size,
}: {
  hintText: string
  hintId: string
  headingScale: FormHeadingScale
  rhythm: FieldRhythm
  size: FieldSize
}): ReactNode {
  if (headingScale === 'field') {
    return <FieldHintBelowLabel hint={hintText} hintId={hintId} size={size} />
  }

  return (
    <FieldGroupLegendHint
      hint={hintText}
      hintId={hintId}
      headingScale={headingScale}
      rhythm={rhythm}
      size={size}
    />
  )
}
