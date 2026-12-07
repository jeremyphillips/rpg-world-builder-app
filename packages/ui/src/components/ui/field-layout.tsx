'use client'

import type { ReactElement, ReactNode } from 'react'

import type { FieldLabelVisibility } from '../../form/form-heading.lib'
import { Field, type FieldSize, useFieldRootContext } from './field.client'
import type { FieldChrome } from './field-chrome.variants'
import { FieldChromeShell } from './field-chrome-shell'
import { hasActiveFieldChrome } from './field-chrome.variants'
import type { FieldControlBand } from './field-control-band.variants'
import { FieldControlRegion, FieldLabelRegion, FieldMessageRegion } from './field-anatomy-regions'
import {
  resolveFieldHeadingRegionVisible,
  resolveFieldMessageRegionVisible,
} from './field-anatomy-region-visibility.lib'
import { resolveFieldPresentation } from './field-row-presentation.lib'
import { cn } from '../../lib/utils'
import { FieldLayoutLabelRegionContent } from './field-layout-label-region.client'
import { FieldLayoutMessageRegionContent } from './field-layout-message-region.client'
import { useOwnedLabelVisibility } from './owned-label-visibility.lib'
import { resolveFieldLayoutRecommendation } from './field-recommendation.lib'
import type { FieldLayoutRecommendation } from './field-recommendation.types'

export interface FieldLayoutProps {
  label: ReactNode
  recommendation?: FieldLayoutRecommendation | null
  control: ReactElement | ReactNode
  /**
   * When false, `control` is rendered as-is (e.g. Select with an internal
   * `Field.Control`, or a grouped shell that wires aria manually). Default true.
   */
  wrapControl?: boolean
  chrome?: FieldChrome
  size?: FieldSize
  controlSize?: FieldSize
  /** Default `single-line`. Use `content-sized` for multiline / compound shells. */
  controlBand?: FieldControlBand
  /**
   * Explicit override for the owned label. Omitted values read `Field.Root`.
   * Do not default this to `'visible'` — that would shadow the root.
   */
  labelVisibility?: FieldLabelVisibility
  /**
   * When false, hint/error stay on {@link Field.Root} for `aria-describedby` but
   * render outside this layout (e.g. optional-disclosure row message track).
   */
  showMessageRegion?: boolean
  /** Custom message-track content (e.g. optional disclosure open guidance). */
  layoutMessage?: ReactNode
}

/**
 * Standard label / control / message ordering for `Field.Root` children.
 *
 * Emits a flat three-region anatomy (`data-field-label-region`,
 * `data-field-control-region`, `data-field-message-region`) so row subgrid can
 * align sibling fields. Pair with `Field.Root` `anatomy` so Root spacing is
 * region-owned (no stack gap).
 *
 * Hint placement comes from `Field.Root` `hintPosition`. Below-label hints sit in
 * the label region. Below-control hints and errors live in the message region.
 */
export function FieldLayout({
  label,
  recommendation,
  control,
  wrapControl = true,
  chrome,
  size = 'md',
  controlSize,
  controlBand = 'single-line',
  labelVisibility,
  showMessageRegion = true,
  layoutMessage,
}: FieldLayoutProps) {
  const {
    hintPosition,
    controlSize: contextControlSize,
    autoRowIntrinsicSizing,
    hasError,
    hasHint,
    hasDerivedMeta,
    preserveEmptyAnatomyRegions,
  } = useFieldRootContext('FieldLayout')
  const resolvedControlSize = controlSize ?? contextControlSize
  const visibility = useOwnedLabelVisibility(labelVisibility)
  const resolvedRecommendation = resolveFieldLayoutRecommendation(hintPosition, recommendation)
  const showVisibleLabel = Boolean(label) && visibility !== 'srOnly'
  const accessibleLabel = visibility === 'srOnly' ? label : null
  const presentation = resolveFieldPresentation({
    size,
    controlSize: resolvedControlSize,
    labelLayout: showVisibleLabel ? 'stacked' : 'hidden',
    controlBand,
  })

  const controlNode = wrapControl ? (
    <Field.Control>{control as ReactElement}</Field.Control>
  ) : (
    control
  )

  const bandedControl = (
    <div className={presentation.controlBandClassName}>
      {accessibleLabel}
      {controlNode}
    </div>
  )

  const showHeadingRegion = resolveFieldHeadingRegionVisible({
    preserveEmptyRegions: preserveEmptyAnatomyRegions,
    showVisibleLabel,
    hasLabel: Boolean(label),
    hintPosition,
    hasHint,
    hasRecommendation: Boolean(resolvedRecommendation),
  })
  const showMessageRegionNode =
    layoutMessage != null ||
    resolveFieldMessageRegionVisible({
      preserveEmptyRegions: preserveEmptyAnatomyRegions,
      showMessageRegion,
      hintPosition,
      hasHint,
      hasError,
      hasDerivedMeta,
    })

  const regions = (
    <>
      {showHeadingRegion ? (
        <FieldLabelRegion size={size}>
          <FieldLayoutLabelRegionContent
            hintPosition={hintPosition}
            showVisibleLabel={showVisibleLabel}
            label={showVisibleLabel ? label : null}
            recommendation={resolvedRecommendation}
            autoRowIntrinsicSizing={autoRowIntrinsicSizing}
          />
        </FieldLabelRegion>
      ) : null}
      <FieldControlRegion>{bandedControl}</FieldControlRegion>
      {showMessageRegionNode ? (
        <FieldMessageRegion size={size}>
          {layoutMessage ?? (
            <FieldLayoutMessageRegionContent
              hintPosition={hintPosition}
              autoRowIntrinsicSizing={autoRowIntrinsicSizing}
            />
          )}
        </FieldMessageRegion>
      ) : null}
    </>
  )

  if (hasActiveFieldChrome(chrome)) {
    return (
      <FieldChromeShell chrome={chrome} size={size} className={cn('flex flex-col')}>
        {regions}
      </FieldChromeShell>
    )
  }

  return regions
}
