import type { ReactNode } from 'react'

import type { FieldGroupLegendSize } from '../components/field/anatomy/field.variants'
import type { FieldHintConfig } from './field-config'

/** Resolved typography tier — label and hint always share this tier. */
export type FormHeadingTier = 'section' | 'subsection'

/**
 * Feature-level heading — tier is never authored on dashboard form JSON.
 *
 * `accessory` is a **group-heading** slot only (wired through `GroupFieldSection` →
 * `FieldGroup`). Status/decorative content (badges, static text) — not buttons, links,
 * or other focusable controls inside `<legend>`.
 *
 * `action` is a trailing slot on group headings and leaf composite headings (slots
 * and rows). Use compact `sm` text/outline buttons — not nested inside `<legend>` text.
 */
export type FormHeading = {
  label: string
  hint?: string | FieldHintConfig
  /** Screen-reader-only group legends keep the accessible name without a visible heading. */
  labelVisibility?: FieldLabelVisibility
  accessory?: ReactNode
  action?: ReactNode
}

/** Label + hint slice shared by arrays and other section headings. */
export type FormHeadingContent = Pick<FormHeading, 'label' | 'hint'>

export type FieldLabelVisibility = 'visible' | 'srOnly'

type LabelVisibilitySource = {
  labelVisibility?: FieldLabelVisibility
}

/** Single resolver for visible vs screen-reader-only leaf labels. */
export function resolveFieldLabelVisibility(source: LabelVisibilitySource): FieldLabelVisibility {
  return source.labelVisibility ?? 'visible'
}

/** Maps named-group depth to structural section typography (capped at subsection). */
export function resolveGroupHeadingTier(namedGroupDepth: number): 'section' | 'subsection' {
  return namedGroupDepth === 0 ? 'section' : 'subsection'
}

/** Increments depth only when entering a named structural group or array. */
export function resolveNamedGroupDepthAfterEntering(
  hasNamedHeading: boolean,
  parentNamedGroupDepth: number,
): number {
  return hasNamedHeading ? parentNamedGroupDepth + 1 : parentNamedGroupDepth
}

/** Bridges structural tier to existing group legend size tokens. */
export function resolveGroupLegendSize(tier: FormHeadingTier): FieldGroupLegendSize {
  return tier === 'section' ? 'section' : 'subsection'
}

export function isNonWhitespaceLabel(label: string | undefined): label is string {
  return Boolean(label?.trim())
}
