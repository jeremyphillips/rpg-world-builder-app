import {
  formatContentListLoadErrorMessage,
  formatContentLoadErrorMessage,
  getContentTypeMidSentenceLabel,
} from '@/features/content/lib/content-type-labels'

export const MONSTER_LOADING_EQUIPMENT = `Loading ${getContentTypeMidSentenceLabel('equipment')}…`
export const MONSTER_LOADING_SPELLS = `Loading ${getContentTypeMidSentenceLabel('spells')}…`
export const MONSTER_EQUIPMENT_CATALOG_ERROR = formatContentLoadErrorMessage('equipment')
export const MONSTER_SPELL_CATALOG_ERROR = formatContentLoadErrorMessage('spells')
export const MONSTER_SKILL_LOADING = `Loading ${getContentTypeMidSentenceLabel('skill-proficiencies', { plural: true })}…`
export const MONSTER_SKILL_ERROR = formatContentListLoadErrorMessage('skill-proficiencies')
export const MONSTER_BLANK_CHALLENGE_HINT =
  'Required to publish. Values that use proficiency bonus show "—" until set.'
