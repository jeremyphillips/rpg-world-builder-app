import { defineMessage } from '../../../../validation/define-message'
import {
  getClassSubclassKindLabel,
  getClassSubclassSentenceForm,
} from '../../../vocab/class/subclass'
import {
  formatChangeSpeciesHeritageLabel,
  getSpeciesHeritageKindLabel,
  getSpeciesHeritageSentenceForm,
} from '../../../vocab/species/heritage'

/** Domain kind labels for dependent parent→child builder choices (not display synonyms). */
export const DEPENDENT_CHOICE_KINDS = {
  heritage: getSpeciesHeritageSentenceForm(1),
  subclass: getClassSubclassSentenceForm(1),
} as const

export type DependentChoiceKind =
  (typeof DEPENDENT_CHOICE_KINDS)[keyof typeof DEPENDENT_CHOICE_KINDS]

function capitalizeKindLabel(kind: string): string {
  if (kind === DEPENDENT_CHOICE_KINDS.heritage) return getSpeciesHeritageKindLabel()
  if (kind === DEPENDENT_CHOICE_KINDS.subclass) return getClassSubclassKindLabel()
  return kind.charAt(0).toUpperCase() + kind.slice(1)
}

export function resolveBuilderHeritageLabels(name?: string) {
  const group = name?.trim() || getSpeciesHeritageKindLabel()
  const noun = group.match(/(?:^|\s)(lineage|ancestry|legacy)$/i)?.[1]
  return {
    group,
    action:
      noun?.toLowerCase() ??
      (group === getSpeciesHeritageKindLabel() ? DEPENDENT_CHOICE_KINDS.heritage : group),
  }
}

/** Builder workflow copy for inline dependent-choice regions (heritage, subclass, …). */
export const characterBuilderDependentChoiceMessages = {
  multipleUnsupported: defineMessage<{ group: string }>(
    'validation.characterBuilder.dependentChoice.multipleUnsupported',
    ({ group }) => `The builder can’t yet handle multiple choices for ${group}.`,
  ),
  requiredStatus: defineMessage(
    'validation.characterBuilder.dependentChoice.requiredStatus',
    () => 'Required',
  ),
  helperText: defineMessage(
    'validation.characterBuilder.dependentChoice.helperText',
    () => 'Choose one option.',
  ),
  changeHeritage: defineMessage('validation.characterBuilder.dependentChoice.changeHeritage', () =>
    formatChangeSpeciesHeritageLabel(),
  ),
  changeSubclass: defineMessage(
    'validation.characterBuilder.dependentChoice.changeSubclass',
    () => `Change ${getClassSubclassSentenceForm(1)}`,
  ),
  parentChoiceRequired: defineMessage<{ kind: string }>(
    'validation.characterBuilder.dependentChoice.parentChoiceRequired',
    ({ kind }) => `${capitalizeKindLabel(kind)} required`,
  ),
  parentChoiceSelected: defineMessage<{ selectedOptionLabel: string; kind: string }>(
    'validation.characterBuilder.dependentChoice.parentChoiceSelected',
    ({ selectedOptionLabel, kind }) => `${selectedOptionLabel} ${kind}`,
  ),
  optionSelected: defineMessage<{ selectedOptionLabel: string }>(
    'validation.characterBuilder.dependentChoice.optionSelected',
    ({ selectedOptionLabel }) => `Selected: ${selectedOptionLabel}`,
  ),
}
