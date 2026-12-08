'use client'

import * as React from 'react'

import { cn } from '../../lib/utils'
import type { FieldSize } from '../../components/ui/field.client'
import { fieldAnatomyStackVariants } from '../../components/ui/field.variants'
import { normalizeFieldHint } from '../field-config'
import type { FormHeading } from '../form-heading.lib'
import {
  FieldsetLegendHeaderComposition,
  FieldsetLegendPresentationHeader,
  resolveFieldsetLegendChromeFieldsetClasses,
} from './fieldset-legend-header-composition.client'

export interface CompositeGroupProps {
  heading: FormHeading
  children: React.ReactNode
  className?: string
  id?: string
  size?: FieldSize
  /** When true, wraps content in `<fieldset>` with leaf-tier `<legend>`. */
  useFieldset?: boolean
}

/**
 * Leaf-tier labeled composite block. Uses native fieldset semantics when
 * `useFieldset` is true; otherwise `role="group"` + `aria-labelledby`.
 */
export function CompositeGroup({
  heading,
  children,
  className,
  id,
  size = 'md',
  useFieldset = true,
}: CompositeGroupProps) {
  const headingId = React.useId()
  const hintId = React.useId()
  const hintText = normalizeFieldHint(heading.hint).text
  const titleOnlyHidden = heading.labelVisibility === 'srOnly' && !hintText && !heading.action
  const showVisibleLabel = heading.labelVisibility !== 'srOnly'

  const describedBy = hintText ? hintId : undefined

  const stackClassName = cn(
    'min-w-0',
    titleOnlyHidden ? 'flex flex-col' : fieldAnatomyStackVariants({ size }),
    className,
  )

  if (useFieldset) {
    return (
      <fieldset
        id={id}
        className={cn(
          'border-0 p-0',
          stackClassName,
          resolveFieldsetLegendChromeFieldsetClasses({
            hasLegendAction: Boolean(heading.action),
            hasStackedHint: Boolean(hintText),
          }),
        )}
        aria-describedby={describedBy}
      >
        <FieldsetLegendHeaderComposition
          label={heading.label}
          hint={heading.hint}
          hintId={hintText ? hintId : undefined}
          headingScale="field"
          rhythm="comfortable"
          size={size}
          action={heading.action}
          showVisibleLabel={showVisibleLabel}
          inFlowLegend
          headingClassName="ui-field-group__heading"
        />
        {children}
      </fieldset>
    )
  }

  return (
    <div
      id={id}
      role="group"
      aria-labelledby={headingId}
      aria-describedby={describedBy}
      className={stackClassName}
    >
      <div className="min-w-0">
        <FieldsetLegendPresentationHeader
          label={heading.label}
          hint={heading.hint}
          labelId={headingId}
          hintId={hintText ? hintId : undefined}
          headingScale="field"
          rhythm="comfortable"
          size={size}
          action={heading.action}
          showVisibleLabel={showVisibleLabel}
          headingClassName="ui-field-group__heading"
        />
      </div>
      {children}
    </div>
  )
}
