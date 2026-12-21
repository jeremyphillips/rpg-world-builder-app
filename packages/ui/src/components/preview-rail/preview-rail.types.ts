import type { ReactNode } from 'react'

import type { AlertVariant } from '../alert/alert'
import type { SemanticTextTone } from '../typography/semantic-text/semantic-text.variants'
import type { StatusIconVariant } from '../status/status-icon.variants'

export type PreviewRailSectionMarker = StatusIconVariant

export type PreviewRailStatusTone = SemanticTextTone

export type PreviewRailFact = {
  label: string
  value: ReactNode
}

export type PreviewRailAvailability = {
  available: boolean
  statusLabel: string
  detail?: string
}

export type PreviewRailStatusPanelVariant = Extract<AlertVariant, 'default' | 'success' | 'warning'>

export type PreviewRailChrome = 'card' | 'plain'

/**
 * Call-site compatibility only. Fill lives on `.ui-preview-rail` (not a modifier).
 * Prefer omitting `layout`; `fill` / `default` do not change host classes.
 */
export type PreviewRailLayout = 'default' | 'fill'
