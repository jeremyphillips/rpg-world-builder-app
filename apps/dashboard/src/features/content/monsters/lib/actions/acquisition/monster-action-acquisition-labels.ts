import type { LegendaryActionCategory } from '../legendary/legendary-action-category'
import { getMonsterActionKindLabel, joinNaturalList } from '@rpg/contracts'

export const MONSTER_SHAPE_SHIFT_ACQUISITION_DESCRIPTION = 'Change into an alternate form.'
export const MONSTER_SHAPE_SHIFT_REQUIRES_ALTERNATE_FORM_NOTE =
  'Add a form other than the true form before adding Shape-Shift.'

export function formatMonsterFormsRemovalSummary(summary: {
  unrestricted: readonly { name?: string }[]
  deletedShapeShifts: readonly { hadPrerequisite: boolean; hadDescription: boolean }[]
  strippedReferences: readonly { name?: string }[]
  indirectlyAffectedReferences: readonly { name?: string }[]
  deletedNotes: readonly string[]
}): string {
  const sentences: string[] = []
  if (summary.unrestricted.length > 0) {
    sentences.push(
      `Become unrestricted: ${summary.unrestricted.map((row) => row.name || 'Untitled row').join(', ')}.`,
    )
  }
  if (summary.deletedShapeShifts.length > 0) {
    sentences.push(
      `Deleted Shape-Shift action${summary.deletedShapeShifts.length === 1 ? '' : 's'}: ${summary.deletedShapeShifts.length}.`,
    )
  }
  if (summary.strippedReferences.length > 0) {
    sentences.push(`References removed: ${summary.strippedReferences.length}.`)
  }
  if (summary.indirectlyAffectedReferences.length > 0) {
    sentences.push(`Also affected: ${summary.indirectlyAffectedReferences.length} referenced rows.`)
  }
  if (summary.deletedNotes.length > 0) {
    sentences.push(`Deleted notes: ${summary.deletedNotes.join(', ')}.`)
  }
  return sentences.join(' ') || 'This removes the forms configuration.'
}

export function formatMonsterDefinedFormRemovalSummary(summary: {
  removedForm: { name?: string }
  wasTrueForm: boolean
  deletedNote: boolean
  rowsLosingForm: readonly { name?: string; remainingFormNames: readonly string[] }[]
  indirectlyAffectedReferences: readonly { name?: string }[]
}): string {
  const formName = summary.removedForm.name?.trim() || 'Untitled form'
  const rowName = (name?: string) => name?.trim() || 'Untitled row'
  const sentences: string[] = []
  if (summary.wasTrueForm) sentences.push('The creature profile will become the true form.')
  if (summary.rowsLosingForm.length > 0) {
    const names = summary.rowsLosingForm.map((row) => rowName(row.name))
    const verb = names.length === 1 ? 'loses' : 'lose'
    sentences.push(`${joinNaturalList(names)} ${verb} ${formName}.`)
    for (const row of summary.rowsLosingForm) {
      const label = rowName(row.name)
      sentences.push(
        row.remainingFormNames.length === 0
          ? `${label} will have no forms selected.`
          : `${label} will then be available only in ${joinNaturalList(row.remainingFormNames, { conjunction: 'or' })} form.`,
      )
    }
    sentences.push('No row becomes unrestricted.')
  }
  if (summary.indirectlyAffectedReferences.length > 0) {
    sentences.push(
      `Also affected: ${joinNaturalList(summary.indirectlyAffectedReferences.map((row) => rowName(row.name)))}.`,
    )
  }
  if (summary.deletedNote) sentences.push(`${formName}'s notes will be deleted.`)
  return sentences.join(' ') || 'This removes the defined form.'
}

export const MONSTER_ACQUISITION_SPELL_PRIMARY_DESCRIPTION = 'Cast spells from a shared spell list.'
export const MONSTER_ACQUISITION_SPELL_STANDALONE_DESCRIPTION = 'Cast spells independently.'
export const MONSTER_ACQUISITION_ATTACK_DESCRIPTION = 'Make an attack against a target.'
export { CONTENT_CUSTOM_ACQUISITION_DESCRIPTION as MONSTER_ACQUISITION_SPECIAL_DESCRIPTION } from '@rpg/contracts'
export const MONSTER_ACQUISITION_MULTIATTACK_DESCRIPTION = 'Perform a combination of actions.'
export const MONSTER_ACQUISITION_SAVE_DESCRIPTION = 'Subject targets to a saving throw.'
export const MONSTER_ACQUISITION_LEAP_DESCRIPTION = 'Jump by spending movement.'
export const MONSTER_ACQUISITION_TELEPORT_DESCRIPTION = 'Move instantly to another location.'
export const MONSTER_ACQUISITION_TAKE_ACTIONS_DESCRIPTION =
  'Take the Dash, Disengage, or Hide action.'
export const MONSTER_ACQUISITION_WEAPON_DESCRIPTION = 'Attack with an equipped weapon.'
export const MONSTER_ACQUISITION_ADD_WEAPON_DESCRIPTION =
  'Add a weapon to this creature’s equipment.'
export const MONSTER_ACQUISITION_PARRY_DESCRIPTION = 'Increase AC against a melee attack.'

export const MONSTER_ACTION_REFERENCE_ACQUISITION_DESCRIPTION = 'Perform an existing action.'
export const MONSTER_CAST_SPELL_LABEL = 'Cast a spell'

export const MONSTER_MOVEMENT_LABEL = 'Movement'
export const MONSTER_MOVEMENT_PLACEHOLDER = 'No movement'
export const MONSTER_MOVEMENT_HINT = 'Optional movement before the action.'
export const MONSTER_MOVEMENT_OPPORTUNITY_LABEL = 'Without provoking Opportunity Attacks'

export const LEGENDARY_REFERENCE_DISABLED_NOTE = 'No attacks or abilities in Actions'
export const LEGENDARY_SPELLCASTING_DEFAULT_NAME = 'Use Spellcasting'
export const LEGENDARY_SPELLCASTING_DESCRIPTION = 'Cast a spell from an existing spell list.'
export const LEGENDARY_SPELLCASTING_DISABLED_NOTE = 'No Spellcasting action with spells'
export const LEGENDARY_CAST_SPELL_LABEL = 'Cast a spell'
export const LEGENDARY_CAST_SPELL_DEFAULT_NAME = 'Cast a spell'
export const LEGENDARY_CAST_SPELL_DESCRIPTION = 'Choose a spell from the catalog.'
export const LEGENDARY_CAST_SPELL_DISABLED_NOTE = 'Spell catalog is not ready'
export const LEGENDARY_CUSTOM_LABEL = 'Custom ability'
export const LEGENDARY_CUSTOM_DESCRIPTION = 'Add a legendary action with its own rules.'

export const LEGENDARY_ACTION_CATEGORY_LABELS = {
  reference: getMonsterActionKindLabel('action-reference'),
  spellcasting: LEGENDARY_SPELLCASTING_DEFAULT_NAME,
  'cast-spell': LEGENDARY_CAST_SPELL_LABEL,
  custom: LEGENDARY_CUSTOM_LABEL,
} as const satisfies Record<LegendaryActionCategory, string>

export const LEGENDARY_ACTION_DEFAULT_NAMES = {
  spellcasting: LEGENDARY_SPELLCASTING_DEFAULT_NAME,
  'cast-spell': LEGENDARY_CAST_SPELL_DEFAULT_NAME,
  custom: LEGENDARY_CUSTOM_LABEL,
} as const

export const MONSTER_REFERENCE_ACTION_LABEL = 'Source action'
export const MONSTER_REFERENCE_ACTION_HINT =
  'Choose an attack or ability from Actions. If you select several attacks, the creature makes one of them.'

export const MONSTER_REACTION_CAST_SPELL_DESCRIPTION = 'Cast a spell in response to a trigger.'
export const MONSTER_REACTION_CUSTOM_LABEL = 'Custom reaction'
