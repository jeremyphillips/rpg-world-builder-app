import type { CharacterBuildCatalog, SystemRulesetId } from '@rpg/contracts'
import type { CharacterClass } from '@rpg/contracts'

import { loadResolvedSeedSubclasses } from '@rpg/catalog/classes'

import { listRulesetLanguageOptions, listSystemContentForRuleset } from '../../ruleset'

const BUILDER_CONTENT_TYPES = [
  'species',
  'classes',
  'spells',
  'equipment',
  'skill-proficiencies',
  'organizations',
  'feats',
] as const

/** System-seed catalog lists for standalone PC server finalization. */
export function loadRulesetCharacterBuildCatalog(
  rulesetId: SystemRulesetId,
): CharacterBuildCatalog {
  const [species, classes, spells, equipment, skillProficiencies, organizations, feats] =
    BUILDER_CONTENT_TYPES.map((contentType) =>
      listSystemContentForRuleset(contentType, rulesetId),
    ) as [
      CharacterBuildCatalog['species'],
      CharacterClass[],
      CharacterBuildCatalog['spells'],
      CharacterBuildCatalog['equipment'],
      CharacterBuildCatalog['skillProficiencies'],
      CharacterBuildCatalog['organizations'],
      CharacterBuildCatalog['feats'],
    ]

  return {
    species,
    classes,
    subclasses: loadResolvedSeedSubclasses(rulesetId),
    spells,
    equipment,
    skillProficiencies,
    organizations,
    feats,
    languages: listRulesetLanguageOptions(rulesetId),
  }
}
