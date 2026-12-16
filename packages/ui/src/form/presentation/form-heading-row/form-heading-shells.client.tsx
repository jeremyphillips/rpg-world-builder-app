'use client'

import type { ReactNode } from 'react'

import {
  FieldLabelContent,
  FieldLabelLine,
} from '../../../components/field/anatomy/field-label-content'
import { fieldPresentationSizeProps } from '../../../components/field/anatomy/field-presentation.lib'
import { resolveOwnedLabelPolicy } from '../../../components/field/anatomy/field-required.lib'
import {
  fieldGroupLegendDisclosureTriggerVariants,
  fieldLabelVariants,
  type FieldRhythm,
  type FormHeadingScale,
} from '../../../components/field/anatomy/field.variants'
import type { FieldSize } from '../../../components/field/anatomy/field.client'
import { Icon } from '../../../components/ui/icon/icon'
import { cn } from '../../../lib/utils'
import { resolveFormHeaderStackTypography } from '../form-header-stack-typography.lib'
import { FormHeadingRow } from './form-heading-row.client'
import { formHeadingRowNameAccessoryRowClasses } from './form-heading-row.variants'

export type FormFieldsetVisibleHeadingBoxProps = {
  children: ReactNode
  className?: string
}

/** Ownership boundary for fieldset row layout and name→hint spacing (D1 visible box). */
export function FormFieldsetVisibleHeadingBox({
  children,
  className,
}: FormFieldsetVisibleHeadingBoxProps) {
  return <div className={cn('ui-field-group__heading', className)}>{children}</div>
}

export type FormFieldsetNamingLegendProps = {
  children: ReactNode
  className?: string
}

export function FormFieldsetNamingLegend({ children, className }: FormFieldsetNamingLegendProps) {
  return <legend className={cn('sr-only', className)}>{children}</legend>
}

export type FormFieldsetHeadingRowShellProps = {
  label: string
  required?: boolean
  showVisibleName?: boolean
  ariaHiddenVisibleName?: boolean
  labelAccessory?: ReactNode
  labelChrome?: ReactNode
  actions?: ReactNode
  hint?: ReactNode
  headingScale: FormHeadingScale
  rhythm?: FieldRhythm
  size?: FieldSize
  headingBoxClassName?: string
}

/** D1 split-legend visible row — caller renders {@link FormFieldsetNamingLegend} separately. */
export function FormFieldsetHeadingRowShell({
  label,
  required,
  showVisibleName = true,
  ariaHiddenVisibleName = true,
  labelAccessory,
  labelChrome,
  actions,
  hint,
  headingScale,
  rhythm = 'comfortable',
  size = 'md',
  headingBoxClassName,
}: FormFieldsetHeadingRowShellProps) {
  const { showRequiredMarker } = resolveOwnedLabelPolicy(required, 'visible')
  const stackTypography = resolveFormHeaderStackTypography({ headingScale, rhythm, size })

  const namingContent = <FieldLabelContent label={label} showRequiredMarker={showRequiredMarker} />

  const visibleName =
    showVisibleName && headingScale === 'field' ? (
      <FieldLabelLine label={label}>
        <span
          {...fieldPresentationSizeProps(size)}
          className={fieldLabelVariants({ copy: true })}
          {...(ariaHiddenVisibleName ? { 'aria-hidden': true as const } : {})}
        >
          {namingContent}
        </span>
      </FieldLabelLine>
    ) : showVisibleName ? (
      <span
        className={stackTypography.labelClass}
        {...(ariaHiddenVisibleName ? { 'aria-hidden': true as const } : {})}
      >
        {label}
        {showRequiredMarker ? ' *' : null}
      </span>
    ) : null

  const nameCluster =
    labelAccessory || labelChrome ? (
      <div className={formHeadingRowNameAccessoryRowClasses}>
        {visibleName}
        {labelChrome}
        {labelAccessory}
      </div>
    ) : (
      visibleName
    )

  if (!nameCluster && !actions && !hint) {
    return null
  }

  return (
    <FormFieldsetVisibleHeadingBox className={headingBoxClassName}>
      <FormHeadingRow
        headingScale={headingScale}
        rhythm={rhythm}
        nameCluster={nameCluster}
        actions={actions}
        hint={hint}
      />
    </FormFieldsetVisibleHeadingBox>
  )
}

export type FormCollapsibleLegendTriggerShellProps = {
  label: string
  headingScale: FormHeadingScale
  rhythm?: FieldRhythm
  size?: FieldSize
  open?: boolean
  onToggle?: () => void
  hint?: ReactNode
  actions?: ReactNode
}

export function FormCollapsibleLegendTriggerShell({
  label,
  headingScale,
  rhythm = 'comfortable',
  open,
  onToggle,
  hint,
  actions,
}: FormCollapsibleLegendTriggerShellProps) {
  const trigger = (
    <button
      type="button"
      aria-expanded={open}
      onClick={onToggle}
      className={fieldGroupLegendDisclosureTriggerVariants({ rhythm })}
    >
      <span className="min-w-0 text-left">{label}</span>
      <Icon
        name="chevron-down"
        size="lg"
        className={cn('shrink-0 text-muted-foreground transition-transform', open && 'rotate-180')}
      />
    </button>
  )

  return (
    <FormFieldsetVisibleHeadingBox>
      <FormHeadingRow
        headingScale={headingScale}
        rhythm={rhythm}
        nameCluster={trigger}
        actions={actions}
        hint={hint}
      />
    </FormFieldsetVisibleHeadingBox>
  )
}
