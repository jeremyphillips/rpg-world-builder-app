import type {
  AuthoringSpellCatalogStatus,
  CharacterClass,
  GrantRulesProseContext,
  ResolvedSpellcastingProgressionConfig,
  Spell,
  Spellcasting,
} from '@rpg/contracts'

export type ClassFacingHostContext = Pick<
  GrantRulesProseContext,
  'equipmentReferences' | 'resolveSkillName'
> & {
  className: string
  rulesetId: CharacterClass['rulesetId']
  spellcasting?: Spellcasting
  spellcastingProgression?: ResolvedSpellcastingProgressionConfig
  spellCatalogStatus?: AuthoringSpellCatalogStatus
  spellsById?: ReadonlyMap<string, Spell>
}
