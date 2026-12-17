'use client'

import type { ComponentProps, ReactNode } from 'react'

import type { FieldsetLegendNamingElement } from './fieldset-legend-naming.types'

import { cn } from '../../../lib/utils'
import { FieldMessageRegion } from '../anatomy/field-anatomy-regions'
import { FieldErrorText, FieldHintText, type FieldSize } from '../anatomy/field.client'
import { FieldDerivedMeta } from '../anatomy/field-derived-meta.client'
import { useFieldDerivedMetaContext } from '../anatomy/field-derived-meta-context.client'
import type { FieldChrome } from '../anatomy/field-chrome.variants'
import { FieldChromeShell } from '../anatomy/field-chrome-shell'
import type { FormFieldsetNaming } from '../../../form/presentation/form-heading-row/index'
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
} from '../anatomy/field.variants'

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

function FieldsetDerivedMetaInline({ id, size: _size = 'md' }: { id: string; size?: FieldSize }) {
  const { meta, reserveSpace } = useFieldDerivedMetaContext()
  if (!meta?.rows.length && !reserveSpace) return null
  return <FieldDerivedMeta id={`${id}-derived-meta`} />
}

function FieldsetFrameMessageRegion({
  hint,
  hintId,
  hintPosition = 'below-label',
  error,
  errorId,
  fieldsetId,
  size = 'md',
}: Pick<
  FieldsetChromeFrameProps,
  'hint' | 'hintId' | 'hintPosition' | 'error' | 'errorId' | 'size'
> & { fieldsetId?: string }) {
  const belowControlHint =
    hintPosition === 'below-control' && hint && hintId && !error ? (
      <FieldHintText id={hintId} size={size}>
        {hint}
      </FieldHintText>
    ) : null
  const errorNode = error ? (
    <FieldErrorText id={errorId} size={size}>
      {error}
    </FieldErrorText>
  ) : null

  const { meta, reserveSpace } = useFieldDerivedMetaContext()
  const hasDerivedMeta = Boolean(meta?.rows.length) || Boolean(reserveSpace)
  if (!hasDerivedMeta && !belowControlHint && !errorNode) {
    return null
  }

  return (
    <FieldMessageRegion size={size}>
      {hasDerivedMeta ? (
        <FieldsetDerivedMetaInline id={fieldsetId ?? 'fieldset'} size={size} />
      ) : null}
      {belowControlHint}
      {errorNode}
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

  const fieldsetId = restFieldsetProps.id ?? 'fieldset'

  return (
    <FieldChromeShell chrome={chrome} size={size} className={anatomyStack}>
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
        <FieldsetFrameMessageRegion
          hint={hint}
          hintId={hintId}
          hintPosition={hintPosition}
          error={error}
          errorId={errorId}
          fieldsetId={fieldsetId}
          size={size}
        />
      </fieldset>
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
