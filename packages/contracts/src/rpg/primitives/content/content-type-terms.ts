/**
 * Presentation vocabulary for catalog content types — exhaustive against
 * `ContentTypeKey` from [`content-type-keys.ts`](./content-type-keys.ts).
 * Domain admission stays on `CONTENT_TYPE_KEYS`; adding a term alone does not
 * register API routes or capabilities. See docs/content-types.md.
 */
import { type ContentTypeKey } from './content-type-keys'
import { SKILL_PROFICIENCY_SENTENCE } from '../../vocab/proficiency-sentence'
import { getSpeciesHeritageSentenceForm } from '../../vocab/species/heritage'
import { getTermSentenceForm, type VocabularyTerm } from '../../vocab/types'

export const CONTENT_TYPE_TERMS = {
  classes: {
    label: 'Class',
    description: 'Character class defining progression, proficiencies, and features.',
    sentence: {
      singular: 'class',
      plural: 'classes',
    },
  },
  spells: {
    label: 'Spell',
    description: 'Magic spell available in the ruleset catalog.',
    sentence: {
      singular: 'spell',
      plural: 'spells',
    },
  },
  species: {
    label: 'Species',
    description: `Playable character species with traits and ${getSpeciesHeritageSentenceForm(1)} options.`,
    sentence: {
      singular: 'species',
      plural: 'species',
    },
  },
  feats: {
    label: 'Feat',
    description: 'Optional character ability or training.',
    sentence: {
      singular: 'feat',
      plural: 'feats',
    },
  },
  equipment: {
    label: 'Equipment',
    description: 'Weapons, armor, gear, and other items in the catalog.',
    sentence: {
      singular: 'equipment',
      plural: 'equipment',
    },
  },
  'skill-proficiencies': {
    label: 'Skill Proficiency',
    description: 'Training with a specific skill in the catalog.',
    sentence: SKILL_PROFICIENCY_SENTENCE,
  },
  organizations: {
    label: 'Organization',
    description: 'A campaign-authored group, institution, faction, or association.',
    sentence: {
      singular: 'organization',
      plural: 'organizations',
    },
  },
  locations: {
    label: 'Location',
    description: 'A campaign-authored place in the world hierarchy.',
    sentence: {
      singular: 'location',
      plural: 'locations',
    },
  },
  monsters: {
    label: 'Monster',
    description: 'A creature stat block for encounters and reference.',
    sentence: {
      singular: 'monster',
      plural: 'monsters',
    },
  },
} as const satisfies Record<ContentTypeKey, VocabularyTerm>

/** Returns the catalog content-type term for a collection key. */
export function getContentTypeTerm(key: ContentTypeKey): VocabularyTerm {
  return CONTENT_TYPE_TERMS[key]
}

/** Counted noun phrase for generated prose (e.g. "species", "classes"). */
export function getContentTypeSentenceForm(key: ContentTypeKey, count = 1): string {
  return getTermSentenceForm(getContentTypeTerm(key), count)
}

/** Sentence-case noun phrase with leading capital for messages and errors. */
export function getContentTypeCapitalizedSentenceLabel(
  key: ContentTypeKey,
  options?: { plural?: boolean },
): string {
  const phrase = getContentTypeSentenceForm(key, options?.plural ? 2 : 1)
  return phrase.charAt(0).toUpperCase() + phrase.slice(1)
}

export const CLASS_CONTENT_TYPE_TERM = CONTENT_TYPE_TERMS.classes
export const SPELL_CONTENT_TYPE_TERM = CONTENT_TYPE_TERMS.spells
export const SPECIES_CONTENT_TYPE_TERM = CONTENT_TYPE_TERMS.species
export const FEAT_CONTENT_TYPE_TERM = CONTENT_TYPE_TERMS.feats
export const EQUIPMENT_CONTENT_TYPE_TERM = CONTENT_TYPE_TERMS.equipment
export const SKILL_PROFICIENCY_CONTENT_TYPE_TERM = CONTENT_TYPE_TERMS['skill-proficiencies']
export const ORGANIZATION_CONTENT_TYPE_TERM = CONTENT_TYPE_TERMS.organizations
export const LOCATION_CONTENT_TYPE_TERM = CONTENT_TYPE_TERMS.locations
export const MONSTER_CONTENT_TYPE_TERM = CONTENT_TYPE_TERMS.monsters
