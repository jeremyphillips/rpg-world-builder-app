import { defineMessage } from '../../../../validation/define-message'
import { getContentTypeSentenceForm } from '../../../primitives/content/content-type-terms'
import { getSpellCollectionKindSentenceForm } from '../../../vocab/spell/spell-collection-kind'
import { getProficiencyDomainCompactLabel } from '../../../vocab/proficiency'
import {
  formatProficienciesChooseClassPromptDescription,
  formatProficienciesChooseClassPromptHeading,
} from '../resolvers/proficiency/format-proficiencies-choose-class-prompt'
import { formatSpellsChooseClassPromptHeading } from '../resolvers/spellcasting/format-spells-choose-class-prompt'

// ---------------------------------------------------------------------------
// Character builder validation messages (surface catalog).
// Wizard workflow/state copy only — incomplete steps, pending draft choices.
// Rules describing valid character data stay in characterValidationMessages
// (validation.character.*); this catalog may reuse that one but never the
// reverse. See docs/validation-messages.md.
// ---------------------------------------------------------------------------

export const characterBuilderValidationMessages = {
  stepIncomplete: defineMessage(
    'validation.characterBuilder.stepIncomplete',
    () => 'Complete this step before continuing.',
  ),
  completeRequiredFields: defineMessage(
    'validation.characterBuilder.completeRequiredFields',
    () => 'Complete the required fields',
  ),
  nameRequired: defineMessage(
    'validation.characterBuilder.nameRequired',
    () => 'Enter a character name.',
  ),
  alignmentRequired: defineMessage(
    'validation.characterBuilder.alignmentRequired',
    () => 'Choose an alignment.',
  ),
  genderRequired: defineMessage(
    'validation.characterBuilder.genderRequired',
    () => 'Choose a gender.',
  ),
  speciesRequired: defineMessage(
    'validation.characterBuilder.speciesRequired',
    () => `Choose a ${getContentTypeSentenceForm('species')}.`,
  ),
  classRequired: defineMessage(
    'validation.characterBuilder.classRequired',
    () => `Choose a ${getContentTypeSentenceForm('classes')}.`,
  ),
  abilityMethodRequired: defineMessage(
    'validation.characterBuilder.abilityMethodRequired',
    () => 'Choose how to generate ability scores.',
  ),
  abilitiesIncomplete: defineMessage(
    'validation.characterBuilder.abilitiesIncomplete',
    () => 'Assign a score to every ability.',
  ),
  standardArrayExactAssignment: defineMessage(
    'validation.characterBuilder.standardArrayExactAssignment',
    () => 'Assign each standard array value to exactly one ability.',
  ),
  choiceSetUnsatisfied: defineMessage<{ label: string; min: number }>(
    'validation.characterBuilder.choiceSetUnsatisfied',
    ({ label, min }) =>
      min === 1 ? `Choose an option for ${label}.` : `Choose at least ${min} options for ${label}.`,
  ),
  startingChoiceIncomplete: defineMessage(
    'validation.characterBuilder.startingChoiceIncomplete',
    () => 'Choose the required number of starting choices before creating this NPC.',
  ),
  choiceSetTooMany: defineMessage<{ label: string; max: number }>(
    'validation.characterBuilder.choiceSetTooMany',
    ({ label, max }) =>
      max === 1
        ? `Choose only one option for ${label}.`
        : `Choose at most ${max} options for ${label}.`,
  ),
  choiceSetsLoading: defineMessage(
    'validation.characterBuilder.choiceSetsLoading',
    () => 'Character options are still loading. Try again in a moment.',
  ),
  featDecisionIncomplete: defineMessage(
    'validation.characterBuilder.featDecisionIncomplete',
    () => 'Choose how to satisfy each feat opportunity.',
  ),
  featConfigurationIncomplete: defineMessage(
    'validation.characterBuilder.featConfigurationIncomplete',
    () => 'Finish configuring each chosen feat or improvement.',
  ),
  classNotInCatalog: defineMessage(
    'validation.characterBuilder.classNotInCatalog',
    () => `Selected ${getContentTypeSentenceForm('classes')} is no longer available.`,
  ),
  heritageUnavailable: defineMessage(
    'validation.characterBuilder.heritageUnavailable',
    () => 'This selection is unavailable. Remove it or choose another option.',
  ),
  speciesNotInCatalog: defineMessage(
    'validation.characterBuilder.speciesNotInCatalog',
    () => `Selected ${getContentTypeSentenceForm('species')} is no longer available.`,
  ),
  subclassNotInCatalog: defineMessage(
    'validation.characterBuilder.subclassNotInCatalog',
    () => 'Selected subclass is no longer available.',
  ),
  subclassWrongParent: defineMessage(
    'validation.characterBuilder.subclassWrongParent',
    () => 'Selected subclass does not belong to the current class.',
  ),
  subclassNotAvailableAtLevel: defineMessage(
    'validation.characterBuilder.subclassNotAvailableAtLevel',
    () => 'Subclass is not available at this level.',
  ),
  subclassChoicesDisabled: defineMessage(
    'validation.characterBuilder.subclassChoicesDisabled',
    () => 'Subclass selection is disabled for this campaign.',
  ),
  subclassUnavailable: defineMessage(
    'validation.characterBuilder.subclassUnavailable',
    () => 'Subclass unavailable',
  ),
  subclassCatalogLookupFailed: defineMessage(
    'validation.characterBuilder.subclassCatalogLookupFailed',
    () => 'Subclass catalog could not be loaded. Retry or clear your subclass selection.',
  ),
  chooseCantrips: defineMessage<{ count: number }>(
    'validation.characterBuilder.chooseCantrips',
    ({ count }) => (count === 1 ? 'Choose 1 more cantrip.' : `Choose ${count} more cantrips.`),
  ),
  chooseSpells: defineMessage<{ count: number }>(
    'validation.characterBuilder.chooseSpells',
    ({ count }) =>
      count === 1 ? 'Choose 1 more prepared spell.' : `Choose ${count} more prepared spells.`,
  ),
  removeCantrips: defineMessage<{ count: number }>(
    'validation.characterBuilder.removeCantrips',
    ({ count }) => (count === 1 ? 'Remove 1 cantrip.' : `Remove ${count} cantrips.`),
  ),
  removeSpells: defineMessage<{ count: number }>(
    'validation.characterBuilder.removeSpells',
    ({ count }) => (count === 1 ? 'Remove 1 prepared spell.' : `Remove ${count} prepared spells.`),
  ),
  grantedSpellUnavailable: defineMessage(
    'validation.characterBuilder.grantedSpellUnavailable',
    () => 'A granted spell is not in the catalog.',
  ),
  spellNoLongerAvailable: defineMessage<{ spellLabel: string }>(
    'validation.characterBuilder.spellNoLongerAvailable',
    ({ spellLabel }) =>
      `${spellLabel} is no longer available for this ${getContentTypeSentenceForm('classes')}.`,
  ),
  spellNotSelectableAtLevel: defineMessage<{ spellLabel: string; maxLevel: number }>(
    'validation.characterBuilder.spellNotSelectableAtLevel',
    ({ spellLabel, maxLevel }) =>
      maxLevel === 1
        ? `${spellLabel} is not a level 1 spell.`
        : `${spellLabel} is above the highest spell level you can select.`,
  ),
  proficiencyNoLongerAvailable: defineMessage<{ proficiencyLabel: string }>(
    'validation.characterBuilder.proficiencyNoLongerAvailable',
    ({ proficiencyLabel }) => `${proficiencyLabel} is no longer available.`,
  ),
  choiceSelectionNoLongerApplies: defineMessage(
    'validation.characterBuilder.choiceSelectionNoLongerApplies',
    () => 'A previous choice no longer applies and must be cleared.',
  ),
  levelBelowAllowedMinimum: defineMessage(
    'validation.characterBuilder.levelBelowAllowedMinimum',
    () => 'Character level is below the allowed minimum.',
  ),
  levelZeroNotPermitted: defineMessage(
    'validation.characterBuilder.levelZeroNotPermitted',
    () => 'Level 0 characters are not permitted for this build.',
  ),
  classNotPermittedAtLevelZero: defineMessage(
    'validation.characterBuilder.classNotPermittedAtLevelZero',
    () => `A ${getContentTypeSentenceForm('classes')} cannot be assigned at level 0.`,
  ),
  levelExceedsCampaignMaximum: defineMessage<{ maxLevel: number }>(
    'validation.characterBuilder.levelExceedsCampaignMaximum',
    ({ maxLevel }) => `Character level cannot exceed ${maxLevel}.`,
  ),
  levelMustMatchStartingLevel: defineMessage<{ startingLevel: number }>(
    'validation.characterBuilder.levelMustMatchStartingLevel',
    ({ startingLevel }) => `Campaign characters must be created at level ${startingLevel}.`,
  ),
  speciesRequiredForLanguageRecommendations: defineMessage(
    'validation.characterBuilder.speciesRequiredForLanguageRecommendations',
    () =>
      `Choose a ${getContentTypeSentenceForm('species')} to see recommended languages for your ancestry.`,
  ),
  finalizationFailed: defineMessage(
    'validation.characterBuilder.finalizationFailed',
    () => 'Fix the highlighted issues before creating your character.',
  ),
  automaticResolutionStalled: defineMessage(
    'validation.characterBuilder.automaticResolutionStalled',
    () => 'Could not automatically complete this character build.',
  ),
  automaticConstraintUnsatisfiable: defineMessage<{ constraintLabel: string }>(
    'validation.characterBuilder.automaticConstraintUnsatisfiable',
    ({ constraintLabel }) => `Required ${constraintLabel} cannot be satisfied for this build.`,
  ),
  magicItemGrantIncomplete: defineMessage<{ rarityLabel: string; remaining: number }>(
    'validation.characterBuilder.magicItemGrantIncomplete',
    ({ rarityLabel, remaining }) =>
      remaining === 1
        ? `Choose 1 ${rarityLabel} magic item grant.`
        : `Choose ${remaining} ${rarityLabel} magic item grants.`,
  ),
  equipmentPurchaseInvalidItem: defineMessage(
    'validation.characterBuilder.equipmentPurchaseInvalidItem',
    () => 'Remove or replace a purchase that is not available for starting gold.',
  ),
  equipmentPurchaseInvalidQuantity: defineMessage(
    'validation.characterBuilder.equipmentPurchaseInvalidQuantity',
    () => 'Fix purchase quantities so each item has at least one.',
  ),
  equipmentPurchaseOverBudget: defineMessage(
    'validation.characterBuilder.equipmentPurchaseOverBudget',
    () => 'Reduce purchased equipment so it fits your starting gold.',
  ),
}

// ---------------------------------------------------------------------------
// Builder step readiness messages — empty/default/blocked copy for advanced
// steps (Equipment, Spells, Proficiencies). Distinct from validation messages.
// ---------------------------------------------------------------------------

export const characterBuilderStepReadinessMessages = {
  equipmentBlockedNoClass: defineMessage(
    'validation.characterBuilder.readiness.equipmentBlockedNoClass',
    () =>
      `Choose a ${getContentTypeSentenceForm('classes')} to see ${getContentTypeSentenceForm('equipment')} options.`,
  ),
  equipmentNoOptions: defineMessage(
    'validation.characterBuilder.readiness.equipmentNoOptions',
    () =>
      `No starting ${getContentTypeSentenceForm('equipment')} options are available for this ${getContentTypeSentenceForm('classes')}.`,
  ),
  equipmentReviewComplete: defineMessage(
    'validation.characterBuilder.readiness.equipmentReviewComplete',
    () => `Review your starting ${getContentTypeSentenceForm('equipment')}.`,
  ),
  equipmentContinuingWithout: defineMessage(
    'validation.characterBuilder.readiness.equipmentContinuingWithout',
    () => `Continuing without starting ${getContentTypeSentenceForm('equipment')}.`,
  ),
  equipmentPendingProficiencyLinked: defineMessage(
    'validation.characterBuilder.readiness.equipmentPendingProficiencyLinked',
    () => 'Complete Tool Proficiencies to resolve your included tool.',
  ),
  equipmentPendingIncludedTool: defineMessage(
    'validation.characterBuilder.readiness.equipmentPendingIncludedTool',
    () =>
      'Choose the tool included with this equipment package. This selection also completes your Tool Proficiency choice.',
  ),
  equipmentMagicItemGrantIncomplete: defineMessage<{ rarityLabel: string; remaining: number }>(
    'validation.characterBuilder.readiness.equipmentMagicItemGrantIncomplete',
    ({ rarityLabel, remaining }) =>
      remaining === 1
        ? `Choose 1 ${rarityLabel} magic item.`
        : `Choose ${remaining} ${rarityLabel} magic items.`,
  ),
  spellsBlockedNoClass: defineMessage(
    'validation.characterBuilder.readiness.spellsBlockedNoClass',
    () => formatSpellsChooseClassPromptHeading(),
  ),
  spellsNotApplicableNoSpellcasting: defineMessage<{ className: string }>(
    'validation.characterBuilder.readiness.spellsNotApplicableNoSpellcasting',
    ({ className }) => `${className} does not have spellcasting.`,
  ),
  spellsNotApplicableInactiveAtLevel: defineMessage<{ className: string; level: number }>(
    'validation.characterBuilder.readiness.spellsNotApplicableInactiveAtLevel',
    ({ className, level }) => `${className} does not have spellcasting at level ${level}.`,
  ),
  spellsReviewComplete: defineMessage(
    'validation.characterBuilder.readiness.spellsReviewComplete',
    () => `Review your starting ${getContentTypeSentenceForm('spells', 2)}.`,
  ),
  proficienciesBlockedNoClass: defineMessage(
    'validation.characterBuilder.readiness.proficienciesBlockedNoClass',
    () => formatProficienciesChooseClassPromptHeading(),
  ),
  proficienciesBlockedNoClassHelper: defineMessage(
    'validation.characterBuilder.readiness.proficienciesBlockedNoClassHelper',
    () => formatProficienciesChooseClassPromptDescription(),
  ),
  proficienciesNoChoicesRequired: defineMessage(
    'validation.characterBuilder.readiness.proficienciesNoChoicesRequired',
    () => 'No proficiency choices are required for this character.',
  ),
  featsReviewComplete: defineMessage(
    'validation.characterBuilder.readiness.featsReviewComplete',
    () => 'Review your feats and ability improvements.',
  ),
  featsChooseRemaining: defineMessage(
    'validation.characterBuilder.readiness.featsChooseRemaining',
    () => 'Choose and configure each earned feat or improvement.',
  ),
}

export const characterBuilderProficiencyChoiceEmptyMessages = {
  language: defineMessage(
    'validation.characterBuilder.proficiencyChoiceEmpty.language',
    () => 'No languages chosen yet.',
  ),
  languageAdditional: defineMessage(
    'validation.characterBuilder.proficiencyChoiceEmpty.languageAdditional',
    () => 'No additional languages chosen yet.',
  ),
  skillProficiency: defineMessage(
    'validation.characterBuilder.proficiencyChoiceEmpty.skillProficiency',
    () => `No ${getProficiencyDomainCompactLabel('skill').toLowerCase()} chosen yet.`,
  ),
  skillProficiencyAdditional: defineMessage(
    'validation.characterBuilder.proficiencyChoiceEmpty.skillProficiencyAdditional',
    () => `No additional ${getProficiencyDomainCompactLabel('skill').toLowerCase()} chosen yet.`,
  ),
  toolProficiency: defineMessage(
    'validation.characterBuilder.proficiencyChoiceEmpty.toolProficiency',
    () => 'No tools chosen yet.',
  ),
  toolProficiencyAdditional: defineMessage(
    'validation.characterBuilder.proficiencyChoiceEmpty.toolProficiencyAdditional',
    () => 'No additional tools chosen yet.',
  ),
  weaponProficiency: defineMessage(
    'validation.characterBuilder.proficiencyChoiceEmpty.weaponProficiency',
    () => 'No weapons chosen yet.',
  ),
  weaponProficiencyAdditional: defineMessage(
    'validation.characterBuilder.proficiencyChoiceEmpty.weaponProficiencyAdditional',
    () => 'No additional weapons chosen yet.',
  ),
  armorTraining: defineMessage(
    'validation.characterBuilder.proficiencyChoiceEmpty.armorTraining',
    () => 'No armor chosen yet.',
  ),
  armorTrainingAdditional: defineMessage(
    'validation.characterBuilder.proficiencyChoiceEmpty.armorTrainingAdditional',
    () => 'No additional armor chosen yet.',
  ),
  fallback: defineMessage(
    'validation.characterBuilder.proficiencyChoiceEmpty.fallback',
    () => 'No choices chosen yet.',
  ),
}

export const characterBuilderSpellChoiceEmptyMessages = {
  cantrip: defineMessage(
    'validation.characterBuilder.spellChoiceEmpty.cantrip',
    () => `No ${getSpellCollectionKindSentenceForm('cantrips', 2)} chosen yet.`,
  ),
  cantripAdditional: defineMessage(
    'validation.characterBuilder.spellChoiceEmpty.cantripAdditional',
    () => `No additional ${getSpellCollectionKindSentenceForm('cantrips', 2)} chosen yet.`,
  ),
  spell: defineMessage(
    'validation.characterBuilder.spellChoiceEmpty.spell',
    () => `No ${getContentTypeSentenceForm('spells', 2)} chosen yet.`,
  ),
  spellAdditional: defineMessage(
    'validation.characterBuilder.spellChoiceEmpty.spellAdditional',
    () => `No additional ${getContentTypeSentenceForm('spells', 2)} chosen yet.`,
  ),
  fallback: defineMessage(
    'validation.characterBuilder.spellChoiceEmpty.fallback',
    () => `No ${getContentTypeSentenceForm('spells', 2)} chosen yet.`,
  ),
}
