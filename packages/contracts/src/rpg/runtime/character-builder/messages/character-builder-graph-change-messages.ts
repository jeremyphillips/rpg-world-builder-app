import { defineMessage } from '../../../../validation/define-message'

/** User-visible copy when a graph-owned draft change cannot be applied. */
export const characterBuilderGraphChangeMessages = {
  reconciliationFailedTitle: defineMessage(
    'validation.characterBuilder.graphChange.reconciliationFailedTitle',
    () => 'Change could not be applied',
  ),
  reconciliationFailedDescription: defineMessage(
    'validation.characterBuilder.graphChange.reconciliationFailedDescription',
    () =>
      'Your character selections were not updated. Try a different choice or adjust related selections first.',
  ),
  resolutionUnavailableTitle: defineMessage(
    'validation.characterBuilder.graphChange.resolutionUnavailableTitle',
    () => 'Character rules unavailable',
  ),
  resolutionUnavailableDescription: defineMessage(
    'validation.characterBuilder.graphChange.resolutionUnavailableDescription',
    () => 'Builder rules could not be resolved right now. Your selections were not changed.',
  ),
  changeConfirmationDescription: defineMessage(
    'validation.characterBuilder.graphChange.changeConfirmationDescription',
    () => 'These selections will be removed.',
  ),
  changeClassHeadline: defineMessage<{ nextClassName: string }>(
    'validation.characterBuilder.graphChange.changeClassHeadline',
    ({ nextClassName }) => `Change class to ${nextClassName}?`,
  ),
  keepClassLabel: defineMessage<{ className: string }>(
    'validation.characterBuilder.graphChange.keepClassLabel',
    ({ className }) => `Keep ${className}`,
  ),
  changeClassLabel: defineMessage(
    'validation.characterBuilder.graphChange.changeClassLabel',
    () => 'Change class',
  ),
  changeLevelHeadline: defineMessage<{ nextLevel: number }>(
    'validation.characterBuilder.graphChange.changeLevelHeadline',
    ({ nextLevel }) => `Change level to ${nextLevel}?`,
  ),
  changeLevelHeadlineWithFrom: defineMessage<{ fromLevel: number; toLevel: number }>(
    'validation.characterBuilder.graphChange.changeLevelHeadlineWithFrom',
    ({ fromLevel, toLevel }) => `Change level from ${fromLevel} to ${toLevel}?`,
  ),
  keepCurrentLevelLabel: defineMessage(
    'validation.characterBuilder.graphChange.keepCurrentLevelLabel',
    () => 'Keep current level',
  ),
  changeLevelLabel: defineMessage(
    'validation.characterBuilder.graphChange.changeLevelLabel',
    () => 'Change level',
  ),
  changeSpeciesHeadline: defineMessage<{ nextSpeciesName: string }>(
    'validation.characterBuilder.graphChange.changeSpeciesHeadline',
    ({ nextSpeciesName }) => `Change species to ${nextSpeciesName}?`,
  ),
  keepCurrentSpeciesLabel: defineMessage<{ speciesName: string }>(
    'validation.characterBuilder.graphChange.keepCurrentSpeciesLabel',
    ({ speciesName }) => `Keep ${speciesName}`,
  ),
  changeSpeciesLabel: defineMessage(
    'validation.characterBuilder.graphChange.changeSpeciesLabel',
    () => 'Change species',
  ),
  changeHeritageHeadline: defineMessage(
    'validation.characterBuilder.graphChange.changeHeritageHeadline',
    () => 'Change heritage?',
  ),
  keepCurrentHeritageLabel: defineMessage<{ heritageName: string }>(
    'validation.characterBuilder.graphChange.keepCurrentHeritageLabel',
    ({ heritageName }) => `Keep ${heritageName}`,
  ),
  changeHeritageLabel: defineMessage(
    'validation.characterBuilder.graphChange.changeHeritageLabel',
    () => 'Change heritage',
  ),
  changeSubclassHeadline: defineMessage<{ nextSubclassName: string }>(
    'validation.characterBuilder.graphChange.changeSubclassHeadline',
    ({ nextSubclassName }) => `Change subclass to ${nextSubclassName}?`,
  ),
  removeSubclassHeadline: defineMessage(
    'validation.characterBuilder.graphChange.removeSubclassHeadline',
    () => 'Remove subclass?',
  ),
  keepSubclassLabel: defineMessage<{ subclassName: string }>(
    'validation.characterBuilder.graphChange.keepSubclassLabel',
    ({ subclassName }) => `Keep ${subclassName}`,
  ),
  changeSubclassLabel: defineMessage(
    'validation.characterBuilder.graphChange.changeSubclassLabel',
    () => 'Change subclass',
  ),
  removeSubclassLabel: defineMessage(
    'validation.characterBuilder.graphChange.removeSubclassLabel',
    () => 'Remove subclass',
  ),
  lossCategorySubclass: defineMessage(
    'validation.characterBuilder.graphChange.lossCategorySubclass',
    () => 'Subclass',
  ),
  lossCategorySkills: defineMessage(
    'validation.characterBuilder.graphChange.lossCategorySkills',
    () => 'Skills',
  ),
  lossCategoryFeats: defineMessage(
    'validation.characterBuilder.graphChange.lossCategoryFeats',
    () => 'Feats',
  ),
  lossCategoryLanguages: defineMessage(
    'validation.characterBuilder.graphChange.lossCategoryLanguages',
    () => 'Languages',
  ),
  lossCategoryProficiencies: defineMessage(
    'validation.characterBuilder.graphChange.lossCategoryProficiencies',
    () => 'Proficiencies',
  ),
  lossCategorySpells: defineMessage(
    'validation.characterBuilder.graphChange.lossCategorySpells',
    () => 'Spells',
  ),
  lossCategoryEquipment: defineMessage(
    'validation.characterBuilder.graphChange.lossCategoryEquipment',
    () => 'Equipment',
  ),
  lossCategoryImprovements: defineMessage(
    'validation.characterBuilder.graphChange.lossCategoryImprovements',
    () => 'Improvements',
  ),
  lossCategoryChoices: defineMessage(
    'validation.characterBuilder.graphChange.lossCategoryChoices',
    () => 'Choices',
  ),
  lossLineWithSource: defineMessage<{ label: string; source: string }>(
    'validation.characterBuilder.graphChange.lossLineWithSource',
    ({ label, source }) => `${label} (${source})`,
  ),
  missingContentLabel: defineMessage(
    'validation.characterBuilder.graphChange.missingContentLabel',
    () => 'Unavailable content',
  ),
  replaceFeatHeadline: defineMessage<{ committedFeatName: string; proposedFeatName: string }>(
    'validation.characterBuilder.graphChange.replaceFeatHeadline',
    ({ committedFeatName, proposedFeatName }) =>
      `Replace ${committedFeatName} with ${proposedFeatName}?`,
  ),
  removeFeatHeadline: defineMessage<{ featName: string }>(
    'validation.characterBuilder.graphChange.removeFeatHeadline',
    ({ featName }) => `Remove ${featName}?`,
  ),
  keepFeatLabel: defineMessage<{ featName: string }>(
    'validation.characterBuilder.graphChange.keepFeatLabel',
    ({ featName }) => `Keep ${featName}`,
  ),
  replaceFeatLabel: defineMessage(
    'validation.characterBuilder.graphChange.replaceFeatLabel',
    () => 'Replace feat',
  ),
  removeFeatLabel: defineMessage(
    'validation.characterBuilder.graphChange.removeFeatLabel',
    () => 'Remove feat',
  ),
  changeAbilityScoresHeadline: defineMessage(
    'validation.characterBuilder.graphChange.changeAbilityScoresHeadline',
    () => 'Change ability scores?',
  ),
  keepAbilityScoresLabel: defineMessage(
    'validation.characterBuilder.graphChange.keepAbilityScoresLabel',
    () => 'Keep current scores',
  ),
  changeAbilityScoresLabel: defineMessage(
    'validation.characterBuilder.graphChange.changeAbilityScoresLabel',
    () => 'Change ability scores',
  ),
  changeFeatBranchHeadline: defineMessage(
    'validation.characterBuilder.graphChange.changeFeatBranchHeadline',
    () => 'Change fighting style path?',
  ),
  keepFeatBranchLabel: defineMessage(
    'validation.characterBuilder.graphChange.keepFeatBranchLabel',
    () => 'Keep current path',
  ),
  changeFeatBranchLabel: defineMessage(
    'validation.characterBuilder.graphChange.changeFeatBranchLabel',
    () => 'Change path',
  ),
}
