import {
  resolveClassFeatureName,
  type AuthoringSpellCatalogStatus,
  type CharacterClass,
  type ClassFeature,
  type FacingResolution,
  type ResolvedSpellcastingProgressionConfig,
  type Spell,
  type GrantRulesProseContext,
} from '@rpg/contracts'

import { resolveFacing } from '../../facing/resolve-facing'

export function resolveClassFeatureDetailFacing(
  feature: ClassFeature,
  options?: {
    characterClass?: CharacterClass
    spellcastingProgression?: ResolvedSpellcastingProgressionConfig
    equipmentReferences?: GrantRulesProseContext['equipmentReferences']
    resolveSkillName?: GrantRulesProseContext['resolveSkillName']
    spellCatalogStatus?: AuthoringSpellCatalogStatus
    spellsById?: ReadonlyMap<string, Spell>
  },
): FacingResolution {
  const characterClass = options?.characterClass
  if (!characterClass?.rulesetId) {
    return { status: 'incomplete', reason: { code: 'unresolvable-record' } }
  }
  return resolveFacing({
    domain: 'classFeature',
    source: 'persisted',
    feature,
    host: {
      className: characterClass?.name ?? '',
      rulesetId: characterClass.rulesetId,
      spellcasting: characterClass?.spellcasting,
      spellcastingProgression: options?.spellcastingProgression,
      spellCatalogStatus: options?.spellCatalogStatus,
      equipmentReferences: options?.equipmentReferences,
      resolveSkillName: options?.resolveSkillName,
      spellsById: options?.spellsById,
    },
  })
}

export function classFeatureDetailTitle(
  feature: ClassFeature,
  facing: FacingResolution,
  className = '',
): string {
  const fallbackTitle = resolveClassFeatureName(feature, className)
  if ('document' in facing) {
    return facing.document?.heading ?? fallbackTitle
  }
  return fallbackTitle
}
