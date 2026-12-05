export * from './stat-block/armor-class'
export * from './presentation/stat-block-prose'
export * from './presentation/format-monster-attack-action'
export * from './presentation/format-monster-multiattack'
export * from './presentation/format-monster-parry'
export * from './presentation/format-monster-bonus-action'
export * from './forms/format-monster-shape-shift'
export * from './presentation/format-monster-form-qualifier'
export * from './forms/form-availability'
export * from './forms/format-monster-speed-stat-row'
export * from './presentation/format-monster-preset-trait'
export * from './presentation/format-form-speech'
export * from './presentation/form-differences-presentation'
export * from './presentation/format-monster-save-action'
export { formatStatBlockDamageComponent } from '../creature/stat-block-text/format-stat-block-damage'
export * from './stat-block/stat-block'
export * from './action/resolve-monster-action-attack-profile'
export * from './action/resolve-monster-action-identity'
export {
  applyMonsterEntryHeadingQualifiers,
  formatMonsterEntryHeading,
  formatMonsterMissingFormLabel,
  MONSTER_UNTITLED_FORM_LABEL,
  type ResolvedMonsterEntryHeading,
  type ResolveMonsterEntryHeadingInput,
} from './presentation/format-monster-entry-heading'
export * from './action/monster-action-supplemental-prose'
export * from './action/reaction-trigger'
export * from './presentation/spell-entry-presentation'
export * from './presentation/spell-component-omission'
export * from './challenge/challenge-metadata'
export * from './challenge/format-cr-stat-row'
export * from './action/build-monster-authoring-save-dc-context'
export * from './forms/form-differences'

export {
  actionReferenceHeadings,
  buildSpellDisplayContext,
  MONSTER_UNRESOLVED_CATALOG_REFERENCE,
  resolveActionStatBlockRulesFacing,
  resolveActionStatBlockRulesFacingList,
  type MonsterActionRulesFacing,
  type MonsterCatalogLoadState,
  type SpellDisplayContext,
} from './presentation/resolve-action-stat-block-rules-facing'
export { presentActionReference } from './presentation/monster-action-reference-presentation'
