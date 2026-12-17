import { cloneElement, isValidElement, type ReactNode } from 'react'

import type { FieldsetLegendNamingElement } from './fieldset-legend-naming.types'

import { FieldGroupLegendHint } from './field-group-legend-hint.client'
import { FieldLabelContent, FieldLabelLine } from '../anatomy/field-label-content'
import { cn } from '../../../lib/utils'
import { fieldPresentationSizeProps } from '../anatomy/field-presentation.lib'
import {
  fieldLabelVariants,
  type FieldHintPosition,
  type FieldRhythm,
  type FormHeadingScale,
} from '../anatomy/field.variants'
import type { FieldSize } from '../anatomy/field.client'
import { FieldHintBelowLabel } from '../anatomy/field.client'
import type { FormFieldsetNaming } from '../../../form/presentation/form-heading-row/index'
import {
  FormFieldsetVisibleHeadingBox,
  FormFieldsetNamingLegend,
} from '../../../form/presentation/form-heading-row/index'
import { FormHeadingRow } from '../../../form/presentation/form-heading-row/form-heading-row.client'
import { formHeadingRowNameAccessoryRowClasses } from '../../../form/presentation/form-heading-row/form-heading-row.variants'

function resolveLegendNamingFromElement(legendProps: {
  label?: unknown
  required?: unknown
  children?: ReactNode
}): { label: string; showRequiredMarker: boolean } {
  if (typeof legendProps.label === 'string') {
    return {
      label: legendProps.label,
      showRequiredMarker: typeof legendProps.required === 'boolean' ? legendProps.required : false,
    }
  }

  const { children } = legendProps
  if (typeof children === 'string' || typeof children === 'number') {
    return { label: String(children), showRequiredMarker: false }
  }

  if (
    isValidElement<{ label?: string; showRequiredMarker?: boolean }>(children) &&
    typeof children.props.label === 'string'
  ) {
    return {
      label: children.props.label,
      showRequiredMarker: children.props.showRequiredMarker ?? false,
    }
  }

  return { label: '', showRequiredMarker: false }
}

function renderAccessibleLegendCopy(label: string, showRequiredMarker: boolean): ReactNode {
  if (!label) return null
  return <FieldLabelContent label={label} showRequiredMarker={showRequiredMarker} />
}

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

  const { className: legendClassName, ...legendRest } = legend.props
  const { label: resolvedLabelText, showRequiredMarker } = resolveLegendNamingFromElement(
    legend.props,
  )

  const accessibleLegend = renderAccessibleLegendCopy(resolvedLabelText, showRequiredMarker)

  if (options.naming === 'srOnly') {
    return (
      <>
        {cloneElement(legend, {
          ...legendRest,
          className: cn('sr-only', legendClassName),
          children: accessibleLegend,
        })}
        {options.belowLabelHint || options.labelChrome ? (
          <FormFieldsetVisibleHeadingBox>
            <FormHeadingRow
              headingScale="field"
              nameCluster={
                options.labelChrome ? (
                  <span className={cn(formHeadingRowNameAccessoryRowClasses)}>
                    {options.labelChrome}
                  </span>
                ) : null
              }
              hint={options.belowLabelHint}
            />
          </FormFieldsetVisibleHeadingBox>
        ) : null}
      </>
    )
  }

  const visibleNameCluster = (
    <FieldLabelLine label={resolvedLabelText}>
      <span
        {...fieldPresentationSizeProps(options.size)}
        className={fieldLabelVariants({ copy: true })}
        aria-hidden
      >
        <FieldLabelContent label={resolvedLabelText} showRequiredMarker={showRequiredMarker} />
      </span>
    </FieldLabelLine>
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
                {visibleNameCluster}
                {options.labelChrome}
              </div>
            ) : (
              visibleNameCluster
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
