import type { ChoiceSourceResolver } from './choice-source-resolver'
import { resolveLevelZeroBaselineGrantChoices } from '../campaign/resolve-level-zero-baseline-grant-choices'
import { resolveClassFeatureGrantChoices } from '../class/resolve-class-feature-grant-choices'
import { resolveClassSkillChoices } from '../class/resolve-class-skill-choices'
import { resolveClassToolChoices } from '../class/resolve-class-tool-choices'
import { resolveRulesetLanguageChoices } from '../ruleset/resolve-ruleset-language-choices'
import { resolveSpellcastingChoices } from '../spellcasting/resolve-spellcasting-choices'
import { resolveSpeciesHeritageChoices } from '../species/resolve-species-heritage-choices'
import { resolveSpeciesTraitGrantChoices } from '../species/resolve-species-trait-grant-choices'
import { resolveStartingEquipmentChoices } from '../../equipment/starting/resolve-starting-equipment-choices'
import { whenClassProgressionApplicable } from './when-class-progression-applicable'
import { isBuilderLevelZeroClassless } from '../../progression/character-level-policy'
import { resolveNpcTemplateRoleChoices } from '../../npc/resolve-npc-template-role-choices'
import { resolveFeatCreationSpellChoices } from '../feats/resolve-feat-creation-spell-choices'
import { resolveFeatCreationProficiencyChoices } from '../feats/resolve-feat-creation-proficiency-choices'

/**
 * Ordered registry of choice-source resolvers. `resolveAvailableChoices` iterates
 * this list and concatenates results. Subclass feature grants flow through
 * {@link resolveClassFeatureGrantChoices} via the active grant cohort.
 */
export const CHOICE_SOURCE_RESOLVERS: readonly ChoiceSourceResolver[] = [
  resolveRulesetLanguageChoices,
  resolveSpeciesHeritageChoices,
  resolveSpeciesTraitGrantChoices,
  (draft, context, catalogIndex) =>
    isBuilderLevelZeroClassless(draft, context)
      ? resolveLevelZeroBaselineGrantChoices(draft, context, catalogIndex)
      : [],
  resolveNpcTemplateRoleChoices,
  whenClassProgressionApplicable(resolveClassSkillChoices),
  whenClassProgressionApplicable(resolveClassToolChoices),
  whenClassProgressionApplicable(resolveClassFeatureGrantChoices),
  whenClassProgressionApplicable(resolveStartingEquipmentChoices),
  whenClassProgressionApplicable(resolveSpellcastingChoices),
  resolveFeatCreationSpellChoices,
  resolveFeatCreationProficiencyChoices,
]
