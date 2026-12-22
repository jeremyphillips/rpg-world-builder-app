import { formatFieldMessage } from '../../../../validation/define-message'
import type { MessageDef, MessageParams } from '../../../../validation/define-message'
import {
  characterBuilderProficiencyChoiceEmptyMessages,
  characterBuilderSpellChoiceEmptyMessages,
} from '../messages/character-builder-messages'
import type { ChoiceSet } from '../choice-set'
import { areChoiceSetsBlocking, resolveChoiceSetStatuses } from '../resolution/choice-set-status'
import type { CharacterBuilderDraft } from '../draft/draft'
import { STEP_CHOICE_TYPES_BY_STEP } from '../steps'

export const BUILDER_STEP_READINESS_STEP_IDS = [
  'feats',
  'proficiencies',
  'equipment',
  'spells',
] as const

export type BuilderStepReadinessStepId = (typeof BUILDER_STEP_READINESS_STEP_IDS)[number]

const PROFICIENCY_CHOICE_EMPTY_BY_TYPE = {
  language: characterBuilderProficiencyChoiceEmptyMessages.language,
  skillProficiency: characterBuilderProficiencyChoiceEmptyMessages.skillProficiency,
  toolProficiency: characterBuilderProficiencyChoiceEmptyMessages.toolProficiency,
  weaponProficiency: characterBuilderProficiencyChoiceEmptyMessages.weaponProficiency,
  armorTraining: characterBuilderProficiencyChoiceEmptyMessages.armorTraining,
} as const satisfies Partial<Record<ChoiceSet['choiceType'], MessageDef<void>>>

const PROFICIENCY_CHOICE_EMPTY_ADDITIONAL_BY_TYPE = {
  language: characterBuilderProficiencyChoiceEmptyMessages.languageAdditional,
  skillProficiency: characterBuilderProficiencyChoiceEmptyMessages.skillProficiencyAdditional,
  toolProficiency: characterBuilderProficiencyChoiceEmptyMessages.toolProficiencyAdditional,
  weaponProficiency: characterBuilderProficiencyChoiceEmptyMessages.weaponProficiencyAdditional,
  armorTraining: characterBuilderProficiencyChoiceEmptyMessages.armorTrainingAdditional,
} as const satisfies Partial<Record<ChoiceSet['choiceType'], MessageDef<void>>>

export type FormatProficiencyChoiceEmptyMessageOptions = {
  additional?: boolean
}

export function formatProficiencyChoiceEmptyMessage(
  choiceType: ChoiceSet['choiceType'],
  options: FormatProficiencyChoiceEmptyMessageOptions = {},
): string {
  const { additional = false } = options
  const byType = additional
    ? PROFICIENCY_CHOICE_EMPTY_ADDITIONAL_BY_TYPE
    : PROFICIENCY_CHOICE_EMPTY_BY_TYPE
  const message =
    byType[choiceType as keyof typeof byType] ??
    characterBuilderProficiencyChoiceEmptyMessages.fallback
  return formatStepReadinessMessage(message)
}

const SPELL_CHOICE_EMPTY_BY_TYPE = {
  cantrip: characterBuilderSpellChoiceEmptyMessages.cantrip,
  spell: characterBuilderSpellChoiceEmptyMessages.spell,
} as const satisfies Partial<Record<ChoiceSet['choiceType'], MessageDef<void>>>

const SPELL_CHOICE_EMPTY_ADDITIONAL_BY_TYPE = {
  cantrip: characterBuilderSpellChoiceEmptyMessages.cantripAdditional,
  spell: characterBuilderSpellChoiceEmptyMessages.spellAdditional,
} as const satisfies Partial<Record<ChoiceSet['choiceType'], MessageDef<void>>>

export type FormatSpellChoiceEmptyMessageOptions = {
  additional?: boolean
}

export function formatSpellChoiceEmptyMessage(
  choiceType: 'cantrip' | 'spell',
  options: FormatSpellChoiceEmptyMessageOptions = {},
): string {
  const { additional = false } = options
  const byType = additional ? SPELL_CHOICE_EMPTY_ADDITIONAL_BY_TYPE : SPELL_CHOICE_EMPTY_BY_TYPE
  const message = byType[choiceType] ?? characterBuilderSpellChoiceEmptyMessages.fallback
  return formatStepReadinessMessage(message)
}

export function formatStepReadinessMessage<P extends MessageParams | void = void>(
  message: MessageDef<P>,
  params?: P,
): string {
  const raw =
    params === undefined ? (message as () => string)() : (message as (params: P) => string)(params)
  return formatFieldMessage(raw)
}

export function choiceSetsForStep(
  stepId: BuilderStepReadinessStepId,
  choiceSets: readonly ChoiceSet[],
): ChoiceSet[] {
  const types = STEP_CHOICE_TYPES_BY_STEP[stepId]
  if (!types) return []
  return choiceSets.filter((choiceSet) => types.has(choiceSet.choiceType))
}

export function isStepChoiceWorkComplete(
  stepChoiceSets: readonly ChoiceSet[],
  draft: CharacterBuilderDraft,
): boolean {
  const statuses = resolveChoiceSetStatuses(stepChoiceSets, draft.choiceSelections)
  return !areChoiceSetsBlocking(stepChoiceSets, statuses)
}
