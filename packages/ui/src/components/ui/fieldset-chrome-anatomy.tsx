import type { ComponentProps, ReactNode } from 'react'

import type { FieldsetLegendNamingElement } from './fieldset-legend-naming.types'

import { cn } from '../../lib/utils'
import { FieldMessageRegion } from './field-anatomy-regions'
import { FieldErrorText, FieldHintText, type FieldSize } from './field.client'
import { FieldsetDerivedMetaRegion } from './fieldset-derived-meta-region.client'
import type { FieldChrome } from './field-chrome.variants'
import { FieldChromeShell } from './field-chrome-shell'
import type { FormFieldsetNaming } from '../../form/presentation/form-heading-row'
import {
  composeFieldsetLegendNamingCluster,
  fieldsetLegendBelowLabelHint,
  renderFieldsetLegendHintSibling,
} from './fieldset-legend-cluster.lib'
import {
  fieldAnatomyStackVariants,
  fieldSetChromeContainClasses,
  fieldSetResetClasses,
  type FieldHintPosition,
} from './field.variants'

export interface FieldsetChromeAnatomyProps {
  size?: FieldSize
  hintPosition?: FieldHintPosition
  hint?: string
  error?: string
  hintId: string
  errorId: string
  legend?: FieldsetLegendNamingElement
  legendNaming?: FormFieldsetNaming
  legendLabelChrome?: ReactNode
  children: ReactNode
}

export interface FieldsetChromeFrameProps {
  chrome?: FieldChrome
  size?: FieldSize
  hint?: string
  hintPosition?: FieldHintPosition
  hintId?: string
  error?: string
  errorId: string
  /** Omit header-to-body gap when the legend is out of flow. Body spacing stays. */
  legendSrOnly?: boolean
  fieldsetProps: ComponentProps<'fieldset'>
  children: ReactNode
}

/**
 * Border/padding for leaf fieldsets live on {@link FieldChromeShell} around a reset
 * `<fieldset>`, so UA `<legend>` cannot sit on the visible container border. Keep
 * `<legend>` a direct fieldset child. Render {@link FieldsetChromeError} via
 * {@link FieldsetChromeFrame}.
 */
export function FieldsetChromeAnatomy({
  size = 'md',
  hintPosition = 'below-label',
  hint,
  hintId,
  legend,
  legendNaming = 'visible',
  legendLabelChrome,
  children,
}: Omit<FieldsetChromeAnatomyProps, 'errorId' | 'error'>) {
  const belowLabelHint = fieldsetLegendBelowLabelHint({
    size,
    hintPosition,
    hint,
    hintId,
    renderBelowLabelHint: ({ hint: hintCopy, hintId: resolvedHintId, size: hintSize }) =>
      renderFieldsetLegendHintSibling({
        hintText: hintCopy,
        hintId: resolvedHintId,
        headingScale: 'field',
        rhythm: 'comfortable',
        size: hintSize,
      }),
  })
  return (
    <>
      {legend
        ? composeFieldsetLegendNamingCluster(legend, {
            size,
            belowLabelHint,
            naming: legendNaming,
            labelChrome: legendLabelChrome,
          })
        : belowLabelHint}
      {children}
    </>
  )
}

function FieldsetBelowControlHint({
  hint,
  hintId,
  hintPosition = 'below-label',
  error,
  size = 'md',
}: Pick<FieldsetChromeFrameProps, 'hint' | 'hintId' | 'hintPosition' | 'error' | 'size'>) {
  if (hintPosition !== 'below-control' || !hint || !hintId || error) return null

  return (
    <FieldMessageRegion size={size}>
      <FieldHintText id={hintId} size={size}>
        {hint}
      </FieldHintText>
    </FieldMessageRegion>
  )
}

/** Leaf fieldset + chrome shell; error is a sibling of the fieldset inside the shell. */
export function FieldsetChromeFrame({
  chrome,
  size = 'md',
  hint,
  hintPosition,
  hintId,
  error,
  errorId,
  legendSrOnly = false,
  fieldsetProps,
  children,
}: FieldsetChromeFrameProps) {
  const { className: fieldsetClassName, ...restFieldsetProps } = fieldsetProps
  const anatomyStack = fieldAnatomyStackVariants({ size })
  const legendOutOfFlow =
    legendSrOnly && !(hint && (hintPosition ?? 'below-label') !== 'below-control')
  const fieldsetStack = legendOutOfFlow ? 'flex flex-col' : anatomyStack

  return (
    <FieldChromeShell chrome={chrome} size={size} className={anatomyStack}>
      <div className="flex min-w-0 flex-col">
        <fieldset
          {...restFieldsetProps}
          className={cn(
            fieldSetResetClasses,
            fieldSetChromeContainClasses,
            fieldsetStack,
            fieldsetClassName,
          )}
        >
          {children}
        </fieldset>
        <FieldsetDerivedMetaRegion id={restFieldsetProps.id ?? 'fieldset'} size={size} />
        <FieldsetBelowControlHint
          hint={hint}
          hintId={hintId}
          hintPosition={hintPosition}
          error={error}
          size={size}
        />
      </div>
      <FieldsetChromeError error={error} errorId={errorId} size={size} />
    </FieldChromeShell>
  )
}

export function FieldsetChromeError({
  error,
  errorId,
  size = 'md',
}: Pick<FieldsetChromeAnatomyProps, 'error' | 'errorId' | 'size'>) {
  if (!error) return null
  return (
    <FieldErrorText id={errorId} size={size}>
      {error}
    </FieldErrorText>
  )
}
