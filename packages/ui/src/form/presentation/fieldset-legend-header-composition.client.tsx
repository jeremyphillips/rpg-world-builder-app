'use client'

import type { ReactNode } from 'react'

import { Icon } from '../../components/ui/icon/icon'
import { renderFieldsetLegendHintSibling } from '../../components/ui/fieldset-legend-cluster.lib'
import type { FieldSize } from '../../components/ui/field.client'
import {
  fieldGroupLegendDisclosureTriggerVariants,
  fieldSetInFlowLegendClasses,
  type FieldRhythm,
  type FormHeadingScale,
} from '../../components/ui/field.variants'
import { cn } from '../../lib/utils'
import type { FieldHintConfig } from '../field-config'
import { normalizeFieldHint } from '../field-config'
import {
  FormSectionLegendNamingHeader,
  type FormSectionLegendNamingProps,
} from './form-section-header.client'
import {
  formSectionHeaderActionLayoutAlignSingleLineClasses,
  formSectionHeaderActionLayoutAlignWithHintClasses,
  formSectionHeaderActionSlotClasses,
  formSectionHeaderLabelRowClasses,
} from './form-section-header.variants'

/** Props that render inside the naming `<legend>` only. */
export type FieldsetLegendNamingProps = Pick<
  FormSectionLegendNamingProps,
  'label' | 'required' | 'showVisibleLabel' | 'omitLabel' | 'labelAccessory'
> & {
  headingScale: FormHeadingScale
  rhythm: FieldRhythm
  size: FieldSize
  /** Stable id for the visible label line (for example `aria-labelledby`). */
  labelId?: string
  headingClassName?: string
}

/** Hint, actions, and disclosure chrome — always fieldset siblings, never inside `<legend>`. */
export type FieldsetLegendChromeProps = {
  hint?: string | FieldHintConfig
  hintId?: string
  action?: ReactNode
  /** Interactive or focusable chrome on the label row — fieldset sibling, not inside `<legend>`. */
  legendLabelChrome?: ReactNode
  /** When true, apply in-flow `display: contents` legend classes (field-scale leaf fieldsets). */
  inFlowLegend?: boolean
  legendChromeClassName?: string
  /** Collapsible groups: disclosure trigger and legend action render outside the naming legend. */
  collapsible?: boolean
  open?: boolean
  onToggle?: () => void
  /** Visually hide the naming legend while keeping it in the accessibility tree. */
  legendSrOnly?: boolean
}

export type FieldsetLegendHeaderCompositionProps = FieldsetLegendNamingProps &
  FieldsetLegendChromeProps

const fieldsetLegendActionSiblingSelector = '[data-field-legend-action]'
const fieldsetLegendLabelChromeSiblingSelector = '[data-field-legend-label-chrome]'

function resolveFieldsetLegendChromeGridColumnClasses(options: {
  hasLegendAction: boolean
  hasLegendLabelChrome: boolean
}): string {
  if (options.hasLegendLabelChrome && options.hasLegendAction) {
    return 'grid-cols-[auto_auto_minmax(0,1fr)]'
  }
  if (options.hasLegendLabelChrome) {
    return 'grid-cols-[auto_auto]'
  }
  return 'grid-cols-[minmax(0,1fr)_auto]'
}

/** Grid row layout for a naming legend plus trailing legend chrome siblings. */
export function resolveFieldsetLegendChromeFieldsetClasses(options: {
  hasLegendAction: boolean
  hasLegendLabelChrome?: boolean
  hasStackedHint: boolean
}): string | undefined {
  const hasLegendLabelChrome = Boolean(options.hasLegendLabelChrome)
  if (!options.hasLegendAction && !hasLegendLabelChrome) return undefined
  return cn(
    'grid w-full min-w-0 gap-x-4',
    resolveFieldsetLegendChromeGridColumnClasses({
      hasLegendAction: options.hasLegendAction,
      hasLegendLabelChrome,
    }),
    options.hasStackedHint
      ? formSectionHeaderActionLayoutAlignWithHintClasses
      : formSectionHeaderActionLayoutAlignSingleLineClasses,
    options.hasLegendAction &&
      `[&>${fieldsetLegendActionSiblingSelector}]:col-start-[-1] [&>${fieldsetLegendActionSiblingSelector}]:justify-self-end`,
    `[&>:not(legend):not(${fieldsetLegendActionSiblingSelector}):not(${fieldsetLegendLabelChromeSiblingSelector})]:col-span-full`,
  )
}

export function FieldLegendActionSibling({ children }: { children: ReactNode }) {
  return (
    <div data-field-legend-action className={formSectionHeaderActionSlotClasses}>
      {children}
    </div>
  )
}

export function FieldLegendLabelChromeSibling({ children }: { children: ReactNode }) {
  return (
    <div
      data-field-legend-label-chrome
      className={cn(formSectionHeaderLabelRowClasses, 'shrink-0 self-center pt-0.5')}
    >
      {children}
    </div>
  )
}

function resolveLegendClassName(
  inFlowLegend: boolean,
  legendChromeClassName?: string,
  legendSrOnly?: boolean,
): string {
  return cn(
    legendSrOnly && 'sr-only',
    inFlowLegend && fieldSetInFlowLegendClasses,
    'w-full min-w-0',
    legendChromeClassName,
  )
}

function renderHintSibling({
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
  return renderFieldsetLegendHintSibling({ hintText, hintId, headingScale, rhythm, size })
}

function CollapsibleLegendDisclosureRow({
  label,
  headingScale,
  rhythm,
  size,
  open,
  onToggle,
}: {
  label: string
  headingScale: FormHeadingScale
  rhythm: FieldRhythm
  size: FieldSize
  open?: boolean
  onToggle?: () => void
}): ReactNode {
  const headingInTrigger = (
    <FormSectionLegendNamingHeader
      label={label}
      headingScale={headingScale}
      rhythm={rhythm}
      size={size}
      className="min-w-0 text-left"
    />
  )

  return (
    <div className={cn('flex w-full min-w-0 gap-2', 'items-center')}>
      <button
        type="button"
        aria-expanded={open}
        onClick={onToggle}
        className={fieldGroupLegendDisclosureTriggerVariants({ rhythm })}
      >
        <div className="min-w-0 flex-1">{headingInTrigger}</div>
        <Icon
          name="chevron-down"
          size="lg"
          className={cn(
            'shrink-0 text-muted-foreground transition-transform',
            open && 'rotate-180',
          )}
        />
      </button>
    </div>
  )
}

/**
 * Shared fieldset legend header — naming content in `<legend>`; hint and interactive chrome
 * as fieldset siblings (presentation layout outside the naming legend).
 */
export function FieldsetLegendHeaderComposition({
  label,
  hint,
  labelId,
  hintId,
  headingScale,
  rhythm,
  size,
  action,
  labelAccessory,
  legendLabelChrome,
  required,
  showVisibleLabel = true,
  omitLabel = false,
  inFlowLegend = false,
  legendChromeClassName,
  headingClassName,
  collapsible = false,
  open,
  onToggle,
  legendSrOnly = false,
}: FieldsetLegendHeaderCompositionProps) {
  const hintText = normalizeFieldHint(hint).text
  const hintSibling =
    hintText && hintId ? renderHintSibling({ hintText, hintId, headingScale, rhythm, size }) : null

  const collapsibleVisibleDisclosure = collapsible && !legendSrOnly

  const labelHeader = (
    <FormSectionLegendNamingHeader
      label={label}
      headingScale={headingScale}
      rhythm={rhythm}
      size={size}
      labelAccessory={collapsible ? undefined : labelAccessory}
      required={required}
      showVisibleLabel={showVisibleLabel}
      omitLabel={omitLabel}
      id={labelId}
      className={collapsible ? undefined : headingClassName}
    />
  )

  const hasChrome =
    collapsible ||
    Boolean(labelHeader) ||
    Boolean(hintSibling) ||
    Boolean(action) ||
    Boolean(labelAccessory) ||
    Boolean(legendLabelChrome)

  if (!hasChrome) {
    return null
  }

  const legendNode = (
    <legend className={resolveLegendClassName(inFlowLegend, legendChromeClassName, legendSrOnly)}>
      {collapsible ? (
        <>
          {collapsibleVisibleDisclosure ? <span className="sr-only">{label}</span> : label}
          {labelAccessory ? <span className="shrink-0 pt-0.5">{labelAccessory}</span> : null}
        </>
      ) : (
        labelHeader
      )}
    </legend>
  )

  const disclosureRow = collapsibleVisibleDisclosure ? (
    <div
      className={cn(
        'ui-field-group__heading flex min-w-0 flex-col',
        headingScale !== 'field' && !inFlowLegend && 'w-full',
      )}
    >
      <CollapsibleLegendDisclosureRow
        label={label}
        headingScale={headingScale}
        rhythm={rhythm}
        size={size}
        open={open}
        onToggle={onToggle}
      />
    </div>
  ) : null

  return (
    <>
      {legendNode}
      {disclosureRow}
      {legendLabelChrome ? (
        <FieldLegendLabelChromeSibling>{legendLabelChrome}</FieldLegendLabelChromeSibling>
      ) : null}
      {action ? <FieldLegendActionSibling>{action}</FieldLegendActionSibling> : null}
      {hintSibling}
    </>
  )
}

/** Presentation-only heading stack for sr-only legends (no `<legend>` — caller owns it). */
export function FieldsetLegendPresentationHeader({
  label,
  hint,
  labelId,
  hintId,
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
}: FieldsetLegendHeaderCompositionProps): ReactNode {
  const hintText = normalizeFieldHint(hint).text
  const hintSibling =
    hintText && hintId ? renderHintSibling({ hintText, hintId, headingScale, rhythm, size }) : null

  const labelHeader = (
    <FormSectionLegendNamingHeader
      label={label}
      headingScale={headingScale}
      rhythm={rhythm}
      size={size}
      labelAccessory={labelAccessory}
      required={required}
      showVisibleLabel={showVisibleLabel}
      omitLabel={omitLabel}
      id={labelId}
      className={headingClassName}
    />
  )

  if (!labelHeader && !hintSibling && !action && !legendLabelChrome) {
    return null
  }

  return (
    <>
      {labelHeader ? <div className="w-full min-w-0">{labelHeader}</div> : null}
      {legendLabelChrome ? (
        <FieldLegendLabelChromeSibling>{legendLabelChrome}</FieldLegendLabelChromeSibling>
      ) : null}
      {action ? <FieldLegendActionSibling>{action}</FieldLegendActionSibling> : null}
      {hintSibling}
    </>
  )
}
