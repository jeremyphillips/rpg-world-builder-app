import { cn } from '../../lib/utils'
import { borderStrength } from '../border-strength/border-strength'
import { establishSurfaceCurrent } from './surface-current.lib'
import {
  fieldSurfaceRaisedShadowClasses,
  insetPanelSunkenShadowClasses,
} from '../field/anatomy/field-surface.lib'
import type {
  SemanticTone,
  SurfaceConfig,
  VisualEmphasis,
} from '../visual-vocabulary/visual-vocabulary.types'

export type SemanticSurfaceTone = Exclude<SemanticTone, 'neutral'>

export const SEMANTIC_SURFACE_TONES = [
  'info',
  'success',
  'warning',
  'destructive',
] as const satisfies readonly SemanticSurfaceTone[]

export type SurfaceChromeConfig = SurfaceConfig & {
  tone?: SemanticSurfaceTone
}

const SEMANTIC_SURFACE_SUBTLE_CLASSES: Record<SemanticSurfaceTone, string> = {
  info: 'border-info-muted bg-info-subtle',
  success: 'border-success-muted bg-success-subtle',
  warning: 'border-warning-muted bg-warning-subtle',
  destructive: 'border-destructive-muted bg-destructive-subtle',
}

const NEUTRAL_EMPHASIS_CLASSES: Record<Exclude<VisualEmphasis, 'faint'>, string> = {
  subtle: cn(borderStrength(), 'bg-surface-subtle', establishSurfaceCurrent('surface-subtle')),
  default: cn(borderStrength(), 'bg-surface-muted', establishSurfaceCurrent('surface-muted')),
  strong: cn(borderStrength(), 'bg-surface-strong', establishSurfaceCurrent('surface-strong')),
}

function resolveNeutralSurfaceClasses(config: SurfaceConfig): string {
  const { emphasis, elevation } = config

  if (elevation === 'raised') {
    return cn(
      borderStrength(),
      'bg-card',
      establishSurfaceCurrent('card'),
      fieldSurfaceRaisedShadowClasses,
    )
  }

  if (elevation === 'sunken') {
    return cn(
      borderStrength(),
      'bg-sunken',
      establishSurfaceCurrent('sunken'),
      insetPanelSunkenShadowClasses,
    )
  }

  if (elevation === 'canvas') {
    return cn(borderStrength(), 'bg-background', establishSurfaceCurrent('background'))
  }

  if (emphasis === 'faint') {
    return cn(borderStrength(), 'bg-surface-faint', establishSurfaceCurrent('surface-faint'))
  }

  if (emphasis) {
    return NEUTRAL_EMPHASIS_CLASSES[emphasis]
  }

  return cn(borderStrength(), 'bg-background', establishSurfaceCurrent('background'))
}

/** Resolves border/background classes for neutral and semantic surface planes. */
export function resolveSurfaceClasses(config: SurfaceChromeConfig = {}): string {
  const { tone } = config

  if (tone) {
    const semanticClasses = SEMANTIC_SURFACE_SUBTLE_CLASSES[tone]
    if (config.elevation === 'raised') {
      return cn(semanticClasses, fieldSurfaceRaisedShadowClasses)
    }
    return semanticClasses
  }

  return resolveNeutralSurfaceClasses(config)
}

/** Default neutral panel wash when chrome omits tone and emphasis. */
export const DEFAULT_PANEL_SURFACE: SurfaceConfig = { emphasis: 'subtle', elevation: 'flat' }

/** Collapsible array item header — subtle wash; disclosure body uses the canvas plane. */
export const DEFAULT_ARRAY_ITEM_SURFACE: SurfaceConfig = { emphasis: 'subtle', elevation: 'flat' }

/** Flat non-collapsible array item shell with a visible item header. */
export const DEFAULT_FLAT_ARRAY_ITEM_SURFACE: SurfaceConfig = DEFAULT_ARRAY_ITEM_SURFACE

/** Flat array item shell when item header chrome is suppressed (`flatNoHeader`). */
export const DEFAULT_FLAT_NO_HEADER_ARRAY_ITEM_SURFACE: SurfaceConfig = {
  emphasis: 'faint',
  elevation: 'flat',
}

/** Default dependent container wash. */
export const DEFAULT_DEPENDENT_SURFACE: SurfaceConfig = { emphasis: 'subtle', elevation: 'flat' }

/** Untreated page canvas — no neutral emphasis wash. */
export const CANVAS_SURFACE: SurfaceConfig = { elevation: 'canvas' }
