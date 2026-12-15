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
import { resolveFieldPresentation, type FieldLabelLayout } from './field-row-presentation.lib'
import {
  fieldInlineCheckboxControlColumnClasses,
  fieldInlineToggleRowClasses,
  fieldLabelHintStackClasses,
} from './field.variants'
import { cn } from '../../lib/utils'
import { FieldLayoutLabelRegionContent } from './field-layout-label-region.client'
import { FieldLayoutMessageRegionContent } from './field-layout-message-region.client'
import { useOwnedLabelVisibility } from './owned-label-visibility.lib'
import { resolveFieldLayoutRecommendation } from './field-recommendation.lib'
import type { FieldLayoutRecommendation } from './field-recommendation.types'
import {
  assertValidControlRegionParticipation,
  fieldControlParticipationDataAttribute,
  resolveFieldControlRegionParticipation,
  type FieldControlRegionParticipation,
} from './field-region-participation.lib'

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
  /** Declared control-region participation; defaults to interactive + `controlBand`. */
  controlParticipation?: FieldControlRegionParticipation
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
  /** Inline toggles — label + control share one band (checkbox / switch slots). */
  labelLayout?: FieldLabelLayout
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
  controlParticipation,
  labelVisibility,
  showMessageRegion = true,
  layoutMessage,
  labelLayout = 'stacked',
}: FieldLayoutProps) {
  const {
    hintPosition,
    controlSize: contextControlSize,
    autoRowIntrinsicSizing,
    hasError,
    hasHint,
    hasDerivedMeta,
    reserveDerivedMetaSpace,
    preserveEmptyAnatomyRegions,
  } = useFieldRootContext('FieldLayout')
  const resolvedControlSize = controlSize ?? contextControlSize
  const visibility = useOwnedLabelVisibility(labelVisibility)
  const resolvedRecommendation = resolveFieldLayoutRecommendation(hintPosition, recommendation)
  const showVisibleLabel = Boolean(label) && visibility !== 'srOnly'
  const accessibleLabel = visibility === 'srOnly' ? label : null
  const resolvedControlParticipation = resolveFieldControlRegionParticipation({
    participation: controlParticipation,
    controlBand,
  })
  assertValidControlRegionParticipation(resolvedControlParticipation)
  const interactiveBand =
    resolvedControlParticipation.kind === 'interactive'
      ? (resolvedControlParticipation.band ?? controlBand)
      : controlBand
  const resolvedLabelLayout: FieldLabelLayout =
    labelLayout === 'inline' && showVisibleLabel
      ? 'inline'
      : showVisibleLabel
        ? 'stacked'
        : 'hidden'
  const presentation = resolveFieldPresentation({
    size,
    controlSize: resolvedControlSize,
    labelLayout: resolvedLabelLayout,
    controlBand: interactiveBand,
  })

  const controlNode = wrapControl ? (
    <Field.Control>{control as ReactElement}</Field.Control>
  ) : (
    control
  )

  const participationAttr = fieldControlParticipationDataAttribute(resolvedControlParticipation)

  const inlineToggleControl =
    resolvedLabelLayout === 'inline' ? (
      <div className={presentation.controlBandClassName}>
        <div className={fieldInlineToggleRowClasses}>
          <div className={fieldInlineCheckboxControlColumnClasses}>{controlNode}</div>
          <div className={cn(fieldLabelHintStackClasses, 'min-w-0 flex-1')}>
            {label}
            {hintPosition === 'below-label' ? <Field.Hint /> : null}
          </div>
        </div>
      </div>
    ) : null

  const bandedControl =
    resolvedControlParticipation.kind === 'interactive' ? (
      resolvedLabelLayout === 'inline' ? (
        inlineToggleControl
      ) : (
        <div className={presentation.controlBandClassName}>
          {accessibleLabel}
          {controlNode}
        </div>
      )
    ) : null

  const controlRegionChild =
    resolvedControlParticipation.kind === 'absent'
      ? null
      : resolvedControlParticipation.kind === 'copyOnly'
        ? resolvedControlParticipation.node
        : resolvedControlParticipation.kind === 'semanticOnly'
          ? resolvedControlParticipation.node
          : bandedControl

  const showHeadingRegion =
    resolvedLabelLayout !== 'inline' &&
    resolveFieldHeadingRegionVisible({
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
      reserveDerivedMetaSpace,
    })
  const controlLeadsAnatomy =
    !showHeadingRegion && controlRegionChild != null && showMessageRegionNode

  const headingRegionContent = (
    <FieldLayoutLabelRegionContent
      hintPosition={hintPosition}
      showVisibleLabel={showVisibleLabel}
      label={showVisibleLabel ? label : null}
      recommendation={resolvedRecommendation}
      autoRowIntrinsicSizing={autoRowIntrinsicSizing}
    />
  )

  const regions = (
    <>
      {showHeadingRegion ? (
        <FieldLabelRegion size={size}>{headingRegionContent}</FieldLabelRegion>
      ) : null}
      {controlRegionChild != null ? (
        <FieldControlRegion data-field-region-participation={participationAttr}>
          {controlRegionChild}
        </FieldControlRegion>
      ) : null}
      {showMessageRegionNode ? (
        <FieldMessageRegion size={size} controlLeadingEdge={controlLeadsAnatomy}>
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
