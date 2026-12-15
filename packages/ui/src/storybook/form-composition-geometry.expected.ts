import type { FormDensity } from '../form/form-density'

/**
 * Expected composition geometry (px) per form density — literals from the form anatomy
 * recovery contracts (`.cursor/plans/form_anatomy_recovery_c92de9b9.plan.md`, spec table).
 * Do not derive these from variants or tokens; they are the independent reference the
 * rendered tree is measured against.
 */
export type FormCompositionExpectedPx = {
  /** Heading → control, control → message, between messages, field-scale group heading → body. */
  regionGap: number
  /** Field-scale name line → below-label hint. */
  fieldNameToHint: number
  /** Structural name → description. */
  structuralNameToDescription: number
  /** Structural heading (last heading line) → body. */
  structuralHeadingToBody: number
  /** Peer fields, groups, and displays in one stack. */
  peerGap: number
  /** Field-scale name line minimum height (label band, D4). */
  labelBand: number
}

export const FORM_COMPOSITION_EXPECTED_PX: Record<FormDensity, FormCompositionExpectedPx> = {
  comfortable: {
    regionGap: 6,
    fieldNameToHint: 2,
    structuralNameToDescription: 8,
    structuralHeadingToBody: 16,
    peerGap: 24,
    labelBand: 22,
  },
  compact: {
    regionGap: 4,
    fieldNameToHint: 2,
    structuralNameToDescription: 4,
    structuralHeadingToBody: 12,
    peerGap: 16,
    labelBand: 16,
  },
}
