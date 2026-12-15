import { cloneElement, isValidElement, type ReactNode } from 'react'

import type { FieldsetLegendNamingElement } from './fieldset-legend-naming.types'

import { FieldGroupLegendHint } from './field-group-legend-hint.client'
import { cn } from '../../lib/utils'
import { fieldPresentationSizeProps } from './field-presentation.lib'
import {
  fieldLabelVariants,
  type FieldHintPosition,
  type FieldRhythm,
  type FormHeadingScale,
} from './field.variants'
import type { FieldSize } from './field.client'
import { FieldHintBelowLabel } from './field.client'
import type { FormFieldsetNaming } from '../../form/presentation/form-heading-row'
import {
  FormFieldsetVisibleHeadingBox,
  FormFieldsetNamingLegend,
} from '../../form/presentation/form-heading-row'
import { FormHeadingRow } from '../../form/presentation/form-heading-row/form-heading-row.client'
import { formHeadingRowNameAccessoryRowClasses } from '../../form/presentation/form-heading-row/form-heading-row.variants'

export function composeFieldsetLegendNamingCluster(
  legend: FieldsetLegendNamingElement,
  options: {
    size: FieldSize
    belowLabelHint: ReactNode
    naming: FormFieldsetNaming
    labelChrome?: ReactNode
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

  const { className: legendClassName, children: legendChildren, ...legendRest } = legend.props
  const labelFromLegendProps =
    'label' in legend.props && typeof legend.props.label === 'string' ? legend.props.label : null
  const requiredFromLegendProps =
    'required' in legend.props && typeof legend.props.required === 'boolean'
      ? legend.props.required
      : false
  const labelContent = labelFromLegendProps ?? legendChildren
  const accessibleLegend = labelFromLegendProps ? (
    <>
      {labelFromLegendProps}
      {requiredFromLegendProps ? '*' : null}
    </>
  ) : (
    <div {...fieldPresentationSizeProps(options.size)} className={fieldLabelVariants()}>
      {labelContent}
    </div>
  )

  if (options.naming === 'srOnly') {
    return (
      <>
        {cloneElement(legend, {
          ...legendRest,
          className: cn('sr-only', legendClassName),
          children: accessibleLegend,
        })}
        {options.belowLabelHint ? (
          <FormFieldsetVisibleHeadingBox>
            <FormHeadingRow
              headingScale="field"
              nameCluster={
                <span className={cn(formHeadingRowNameAccessoryRowClasses)}>
                  <span className="sr-only">{labelFromLegendProps ?? legendChildren}</span>
                  {options.labelChrome}
                </span>
              }
              hint={options.belowLabelHint}
            />
          </FormFieldsetVisibleHeadingBox>
        ) : null}
      </>
    )
  }

  const visibleNameLine = (
    <div {...fieldPresentationSizeProps(options.size)} className={fieldLabelVariants()} aria-hidden>
      {accessibleLegend}
    </div>
  )

  return (
    <>
      <FormFieldsetNamingLegend className={legendClassName}>
        {accessibleLegend}
      </FormFieldsetNamingLegend>
      <FormFieldsetVisibleHeadingBox>
        <FormHeadingRow
          headingScale="field"
          nameCluster={
            options.labelChrome ? (
              <div className={formHeadingRowNameAccessoryRowClasses}>
                {visibleNameLine}
                {options.labelChrome}
              </div>
            ) : (
              visibleNameLine
            )
          }
          hint={options.belowLabelHint}
        />
      </FormFieldsetVisibleHeadingBox>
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
