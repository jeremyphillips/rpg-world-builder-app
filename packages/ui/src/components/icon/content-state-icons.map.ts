import type { IconName } from './icon-glyphs'

export const CONTENT_STATE_ICON_STATES = ['modified'] as const

export type ContentStateIconState = (typeof CONTENT_STATE_ICON_STATES)[number]

/** Closed content-state → glyph name. Not catalog identity and not an action verb. */
export const CONTENT_STATE_ICONS = {
  modified: 'file-pen',
} as const satisfies Record<ContentStateIconState, IconName>

export function contentStateIcon(state: ContentStateIconState): IconName {
  return CONTENT_STATE_ICONS[state]
}
