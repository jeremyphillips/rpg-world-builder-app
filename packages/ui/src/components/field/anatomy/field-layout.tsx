'use client'

import type { ReactElement, ReactNode } from 'react'

import type { FieldLabelVisibility } from '../../../form/form-heading.lib'
import { Field, type FieldSize, useFieldRootContext } from './field.client'
import type { FieldControlBand } from './field-control-band.variants'
import { FieldLabelRegion, FieldMessageRegion } from './field-anatomy-regions'
import {
  resolveFieldHeadingRegionVisible,
  resolveFieldMessageRegionVisible,
} from './field-anatomy-region-visibility.lib'
import {
  resolveFieldPresentation,
  type FieldLabelLayout,
} from '../groups/field-row-presentation.lib'
import { resolveFieldControlRegionParticipationRender } from './field-control-region-participation.client'
import { FieldControlRegion } from './field-anatomy-regions'
import { FieldLayoutLabelRegionContent } from './field-layout-label-region.client'
import { FieldLayoutMessageRegionContent } from './field-layout-message-region.client'
import { useOwnedLabelVisibility } from './owned-label-visibility.lib'
import { resolveFieldLayoutRecommendation } from './field-recommendation.lib'
import type { FieldLayoutRecommendation } from './field-recommendation.types'
import type { FieldControlRegionParticipation } from './field-region-participation.lib'
import { resolveFieldControlRegionParticipation } from './field-region-participation.lib'

export interface FieldLayoutProps {
  label: ReactNode
  recommendation?: FieldLayoutRecommendation | null
  control: ReactElement | ReactNode
  /**
   * When false, `control` is rendered as-is (e.g. Select with an internal
   * `Field.Control`, or a grouped shell that wires aria manually). Default true.
   */
  wrapControl?: boolean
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
  size = 'md',
  controlSize,
  controlBand = 'single-line',
  controlParticipation,
  labelVisibility,
  showMessageRegion = true,
  labelLayout = 'stacked',
}: FieldLayoutProps) {
  const {
    hintPosition,
    controlSize: contextControlSize,
    autoRowIntrinsicSizing,
    hasErrorMessage,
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

  const controlRegionResolved = resolveFieldControlRegionParticipationRender({
    participation: controlParticipation,
    controlBand,
    control,
    wrapControl,
    controlBandClassName: presentation.controlBandClassName,
    accessibleLabel,
    inlineToggle:
      resolvedLabelLayout === 'inline'
        ? {
            label,
            hintBelowLabel: hintPosition === 'below-label' ? <Field.Hint /> : null,
          }
        : undefined,
  })
  const controlRegionMount = controlRegionResolved ? (
    <FieldControlRegion data-field-region-participation={controlRegionResolved.participationAttr}>
      {controlRegionResolved.content}
    </FieldControlRegion>
  ) : null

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
  const showMessageRegionNode = resolveFieldMessageRegionVisible({
    preserveEmptyRegions: preserveEmptyAnatomyRegions,
    showMessageRegion,
    hintPosition,
    hasHint,
    hasErrorMessage,
    hasDerivedMeta,
    reserveDerivedMetaSpace,
  })
  const controlLeadsAnatomy =
    !showHeadingRegion && controlRegionMount != null && showMessageRegionNode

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
      {controlRegionMount}
      {showMessageRegionNode ? (
        <FieldMessageRegion size={size} controlLeadingEdge={controlLeadsAnatomy}>
          <FieldLayoutMessageRegionContent
            hintPosition={hintPosition}
            autoRowIntrinsicSizing={autoRowIntrinsicSizing}
          />
        </FieldMessageRegion>
      ) : null}
    </>
  )

  return regions
}
