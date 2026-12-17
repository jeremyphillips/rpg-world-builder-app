'use client'

import type { ReactNode } from 'react'

import { FieldLabelContent } from '../../components/field/anatomy/field-label-content'
import { renderFieldsetLegendHintSibling } from '../../components/field/groups/fieldset-legend-cluster.lib'
import type { FieldSize } from '../../components/field/anatomy/field.client'
import { fieldPresentationSizeProps } from '../../components/field/anatomy/field-presentation.lib'
import { resolveOwnedLabelPolicy } from '../../components/field/anatomy/field-required.lib'
import { fieldLabelVariants, type FieldRhythm } from '../../components/field/anatomy/field.variants'
import type { FieldHintConfig } from '../field-config'
import { normalizeFieldHint } from '../field-config'
import {
  FormCollapsibleLegendTriggerShell,
  FormFieldsetHeadingRowShell,
  FormFieldsetNamingLegend,
  type FormFieldsetNaming,
} from './form-heading-row'
import { type FormSectionLegendNamingProps } from './form-section-header.client'
import { formHeadingRowActionSlotClasses } from './form-heading-row/form-heading-row.variants'

/** Props that render inside the naming `<legend>` only. */
export type FieldsetLegendNamingProps = Pick<
  FormSectionLegendNamingProps,
  'label' | 'required' | 'showVisibleLabel' | 'omitLabel' | 'labelAccessory'
> & {
  headingScale: FormSectionLegendNamingProps['headingScale']
  rhythm: FormSectionLegendNamingProps['rhythm']
  size: FieldSize
  labelId?: string
  headingClassName?: string
}

/** Hint, actions, and disclosure chrome — visible heading box siblings, never inside `<legend>`. */
export type FieldsetLegendChromeProps = {
  hint?: string | FieldHintConfig
  hintId?: string
  action?: ReactNode
  legendLabelChrome?: ReactNode
  inFlowLegend?: boolean
  collapsible?: boolean
  open?: boolean
  onToggle?: () => void
  legendSrOnly?: boolean
  naming?: FormFieldsetNaming
}

export type FieldsetLegendHeaderCompositionProps = FieldsetLegendNamingProps &
  FieldsetLegendChromeProps

export function FieldLegendActionSibling({ children }: { children: ReactNode }) {
  return (
    <div data-field-legend-action className={formHeadingRowActionSlotClasses}>
      {children}
    </div>
  )
}

export function FieldLegendLabelChromeSibling({ children }: { children: ReactNode }) {
  return (
    <span data-field-legend-label-chrome className="shrink-0 self-center pt-0.5">
      {children}
    </span>
  )
}

function resolveNamingMode(props: FieldsetLegendHeaderCompositionProps): FormFieldsetNaming {
  if (props.naming) return props.naming
  if (props.omitLabel && props.showVisibleLabel === false) return 'anonymous'
  return props.legendSrOnly || props.showVisibleLabel === false ? 'srOnly' : 'visible'
}

function renderSrOnlyLegendName(label: string, required?: boolean): ReactNode {
  return (
    <>
      <FieldLabelContent
        label={label}
        showRequiredMarker={resolveOwnedLabelPolicy(required, 'visible').showRequiredMarker}
      />
    </>
  )
}

function renderNamingLegendChildren(
  label: string,
  required: boolean | undefined,
  headingScale: FieldsetLegendHeaderCompositionProps['headingScale'],
  size: FieldSize,
  showVisibleDuplicate: boolean,
): ReactNode {
  if (headingScale === 'field' && !showVisibleDuplicate) {
    return (
      <span {...fieldPresentationSizeProps(size)} className={fieldLabelVariants({ copy: true })}>
        {renderSrOnlyLegendName(label, required)}
      </span>
    )
  }
  return renderSrOnlyLegendName(label, required)
}

function renderHintSibling(
  props: Pick<
    FieldsetLegendHeaderCompositionProps,
    'hint' | 'hintId' | 'headingScale' | 'rhythm' | 'size'
  > & {
    rhythm: FieldRhythm
  },
): ReactNode {
  const hintText = normalizeFieldHint(props.hint).text
  if (!hintText || !props.hintId) return null
  return renderFieldsetLegendHintSibling({
    hintText,
    hintId: props.hintId,
    headingScale: props.headingScale,
    rhythm: props.rhythm,
    size: props.size,
  })
}

/**
 * Shared fieldset legend header (D1): sr-only naming `<legend>` plus visible heading box.
 */
export function FieldsetLegendHeaderComposition(props: FieldsetLegendHeaderCompositionProps) {
  const {
    label,
    headingScale,
    rhythm,
    size,
    action,
    labelAccessory,
    legendLabelChrome,
    required,
    showVisibleLabel = true,
    omitLabel = false,
    inFlowLegend: _inFlowLegend = false,
    collapsible = false,
    open,
    onToggle,
    legendSrOnly = false,
    headingClassName,
  } = props

  const hintNode = renderHintSibling({ ...props, rhythm: props.rhythm ?? 'comfortable' })
  const naming = resolveNamingMode(props)
  const showVisibleDuplicate = naming === 'visible' && !omitLabel && showVisibleLabel

  if (collapsible) {
    const collapsibleVisibleDisclosure = !legendSrOnly
    return (
      <>
        <FormFieldsetNamingLegend>
          {label}
          {required ? ' (required)' : null}
        </FormFieldsetNamingLegend>
        {collapsibleVisibleDisclosure ? (
          <FormCollapsibleLegendTriggerShell
            label={label}
            headingScale={headingScale}
            rhythm={rhythm}
            size={size}
            open={open}
            onToggle={onToggle}
            hint={hintNode}
            actions={
              action || labelAccessory ? (
                <>
                  {labelAccessory}
                  {action}
                </>
              ) : undefined
            }
          />
        ) : null}
      </>
    )
  }

  if (naming === 'anonymous') {
    if (!hintNode && !action && !legendLabelChrome && !labelAccessory) {
      return null
    }
    return (
      <FormFieldsetHeadingRowShell
        label={label}
        showVisibleName={false}
        labelAccessory={labelAccessory}
        labelChrome={
          legendLabelChrome ? (
            <FieldLegendLabelChromeSibling>{legendLabelChrome}</FieldLegendLabelChromeSibling>
          ) : undefined
        }
        actions={action}
        hint={hintNode}
        headingScale={headingScale}
        rhythm={rhythm}
        size={size}
        headingBoxClassName={headingClassName}
        ariaHiddenVisibleName={false}
      />
    )
  }

  return (
    <>
      <FormFieldsetNamingLegend>
        {renderNamingLegendChildren(label, required, headingScale, size, showVisibleDuplicate)}
      </FormFieldsetNamingLegend>
      {(showVisibleDuplicate || hintNode || action || legendLabelChrome || labelAccessory) && (
        <FormFieldsetHeadingRowShell
          label={label}
          required={required}
          showVisibleName={showVisibleDuplicate}
          labelAccessory={labelAccessory}
          labelChrome={
            legendLabelChrome ? (
              <FieldLegendLabelChromeSibling>{legendLabelChrome}</FieldLegendLabelChromeSibling>
            ) : undefined
          }
          actions={action}
          hint={hintNode}
          headingScale={headingScale}
          rhythm={rhythm}
          size={size}
          headingBoxClassName={headingClassName}
        />
      )}
    </>
  )
}

/** Visible heading chrome when the naming `<legend>` is rendered by the caller. */
export function FieldsetLegendPresentationHeader(
  props: FieldsetLegendHeaderCompositionProps,
): ReactNode {
  const {
    label,
    headingScale,
    rhythm,
    size,
    action,
    labelAccessory,
    legendLabelChrome,
    required,
    showVisibleLabel = true,
    omitLabel = false,
    headingClassName,
  } = props

  const hintNode = renderHintSibling({ ...props, rhythm: props.rhythm ?? 'comfortable' })

  if (
    !hintNode &&
    !action &&
    !legendLabelChrome &&
    !labelAccessory &&
    (omitLabel || !showVisibleLabel)
  ) {
    return null
  }

  return (
    <FormFieldsetHeadingRowShell
      label={label}
      required={required}
      showVisibleName={showVisibleLabel && !omitLabel}
      labelAccessory={labelAccessory}
      labelChrome={legendLabelChrome}
      actions={action}
      hint={hintNode}
      headingScale={headingScale}
      rhythm={rhythm}
      size={size}
      headingBoxClassName={headingClassName}
      ariaHiddenVisibleName={false}
    />
  )
}
