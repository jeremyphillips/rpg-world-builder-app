import type { ContentTypeKey } from '@rpg/contracts'

/** Content-type keys that participate in system overlay customization (top-level catalog types). */
const OVERLAY_PARTICIPANT_CONTENT_TYPES = new Set<ContentTypeKey>([
  'classes',
  'monsters',
  'spells',
  'species',
  'feats',
  'equipment',
  'skill-proficiencies',
])

export function isContentTypeOverlayParticipant(contentType: ContentTypeKey): boolean {
  return OVERLAY_PARTICIPANT_CONTENT_TYPES.has(contentType)
}
