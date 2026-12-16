'use client'

import type { ReactNode } from 'react'

import type { FieldSize } from '../../components/field/anatomy/field.client'
import { fieldPresentationSizeProps } from '../../components/field/anatomy/field-presentation.lib'
import {
  FieldLabelContent,
  FieldLabelLine,
} from '../../components/field/anatomy/field-label-content'
import { resolveOwnedLabelPolicy } from '../../components/field/anatomy/field-required.lib'
import {
  fieldLabelVariants,
  type FieldRhythm,
  type FormHeadingScale,
} from '../../components/field/anatomy/field.variants'
import { cn } from '../../lib/utils'
import type { FieldHintConfig } from '../field-config'
import { normalizeFieldHint } from '../field-config'
import { useFormSectionContext } from '../context/form-section.context'
import type { FormDensity } from '../form-density'
import { FormHeadingRow } from './form-heading-row'
import { resolveFormHeaderStackTypography } from './form-header-stack-typography.lib'
import { resolveFormSectionHeaderPresentation } from './resolve-form-section-header-presentation.lib'
import { formHeadingRowNameAccessoryRowClasses } from './form-heading-row/form-heading-row.variants'

export interface FormSectionHeaderProps {
  label: string
  hint?: string | FieldHintConfig
  headingScale: FormHeadingScale
  density?: FormDensity
  rhythm?: FieldRhythm
  size?: FieldSize
  action?: ReactNode
  /** Non-interactive label-line accessories (counts, badges). Not buttons or links. */
  labelAccessory?: ReactNode
  required?: boolean
  /** When false, omit the visible label line. Hint and accessories remain. */
  showVisibleLabel?: boolean
  /**
   * The accessible name is owned by another element (for example a fieldset legend).
   * Renders accessories and hint only — no second copy of the label text.
   */
  omitLabel?: boolean
  className?: string
  id?: string
}

/**
 * Label-line props safe to render **inside** a naming `<legend>`.
 * Hint and action must use {@link FieldsetLegendHeaderComposition} or leaf
 * {@link FieldsetChromeAnatomy} siblings instead.
 */
export type FormSectionLegendNamingProps = Omit<FormSectionHeaderProps, 'hint' | 'action'> & {
  hint?: never
  action?: never
}

function renderFormSectionHint(
  hint: string | FieldHintConfig | undefined,
  hintClass: string,
  id?: string,
): ReactNode {
  if (!hint) return null
  const normalized = normalizeFieldHint(hint)
  if (!normalized.text) return null
  return (
    <span id={id} className={hintClass}>
      {normalized.text}
    </span>
  )
}

function buildNameCluster(
  props: FormSectionHeaderProps & { rhythm: FieldRhythm; size: FieldSize },
): ReactNode {
  const {
    label,
    headingScale,
    labelAccessory,
    required,
    showVisibleLabel = true,
    omitLabel = false,
    size,
  } = props

  if (omitLabel) {
    return labelAccessory ? (
      <div className={formHeadingRowNameAccessoryRowClasses}>{labelAccessory}</div>
    ) : null
  }

  if (headingScale === 'field') {
    const fieldLabelVisibility = showVisibleLabel ? 'visible' : 'srOnly'
    const { showRequiredMarker, nameClassName } = resolveOwnedLabelPolicy(
      required,
      fieldLabelVisibility,
    )
    if (showVisibleLabel) {
      const nameLine = (
        <FieldLabelLine label={label}>
          <span
            {...fieldPresentationSizeProps(size)}
            className={fieldLabelVariants({ copy: true })}
          >
            <FieldLabelContent label={label} showRequiredMarker={showRequiredMarker} />
          </span>
        </FieldLabelLine>
      )
      return labelAccessory ? (
        <div className={formHeadingRowNameAccessoryRowClasses}>
          {nameLine}
          {labelAccessory}
        </div>
      ) : (
        nameLine
      )
    }
    const srOnlyLabel = (
      <FieldLabelLine label={label}>
        <span
          {...fieldPresentationSizeProps(size)}
          className={cn(fieldLabelVariants({ copy: true }), nameClassName)}
        >
          <FieldLabelContent label={label} showRequiredMarker={showRequiredMarker} />
        </span>
      </FieldLabelLine>
    )
    return labelAccessory ? (
      <div className={formHeadingRowNameAccessoryRowClasses}>
        {srOnlyLabel}
        {labelAccessory}
      </div>
    ) : (
      srOnlyLabel
    )
  }

  if (!showVisibleLabel) {
    return labelAccessory ? (
      <div className={formHeadingRowNameAccessoryRowClasses}>{labelAccessory}</div>
    ) : null
  }

  const stackTypography = resolveFormHeaderStackTypography({
    headingScale,
    rhythm: props.rhythm,
    size,
  })

  const structuralName = <span className={stackTypography.labelClass}>{label}</span>
  return labelAccessory ? (
    <div className={formHeadingRowNameAccessoryRowClasses}>
      {structuralName}
      {labelAccessory}
    </div>
  ) : (
    structuralName
  )
}

/**
 * Naming-only section heading for markup inside a `<legend>`.
 * For standalone section chrome (dashboard slots, modals), use {@link FormSectionHeader}.
 */
export function FormSectionLegendNamingHeader({
  label,
  headingScale,
  density,
  rhythm: rhythmOverride,
  size: sizeOverride,
  labelAccessory,
  required,
  showVisibleLabel = true,
  omitLabel = false,
  className,
  id,
}: FormSectionLegendNamingProps) {
  return (
    <FormSectionHeader
      label={label}
      headingScale={headingScale}
      density={density}
      rhythm={rhythmOverride}
      size={sizeOverride}
      labelAccessory={labelAccessory}
      required={required}
      showVisibleLabel={showVisibleLabel}
      omitLabel={omitLabel}
      className={className}
      id={id}
    />
  )
}

/** Form section heading — label + optional hint with an optional trailing action. */
export function FormSectionHeader({
  label,
  hint,
  headingScale,
  density,
  rhythm: rhythmOverride,
  size: sizeOverride,
  action,
  labelAccessory,
  required,
  showVisibleLabel = true,
  omitLabel = false,
  className,
  id,
}: FormSectionHeaderProps) {
  const { density: inheritedDensity } = useFormSectionContext()
  const { rhythm, size } = resolveFormSectionHeaderPresentation({
    density,
    rhythm: rhythmOverride,
    size: sizeOverride,
    inheritedDensity,
  })

  const stackTypography = resolveFormHeaderStackTypography({
    headingScale,
    rhythm,
    size,
  })

  const nameCluster = buildNameCluster({
    label,
    headingScale,
    labelAccessory,
    required,
    showVisibleLabel,
    omitLabel,
    rhythm,
    size,
  })

  const hintNode = renderFormSectionHint(hint, stackTypography.hintClass, id)

  if (!nameCluster && !hintNode && !action) {
    return null
  }

  return (
    <div className={className}>
      <FormHeadingRow
        headingScale={headingScale}
        rhythm={rhythm}
        nameCluster={nameCluster}
        actions={action}
        hint={hintNode}
      />
    </div>
  )
}
