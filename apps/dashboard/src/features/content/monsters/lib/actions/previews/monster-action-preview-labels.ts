import { getTermSentenceForm, MONSTER_ACTION_KIND_ENTRIES } from '@rpg/contracts'

export const MONSTER_ACTION_ATTACK_PREVIEW_LABEL = 'Attack preview'
export const MONSTER_ACTION_SPELL_PREVIEW_LABEL = 'Spellcasting preview'
export const MONSTER_REACTION_PREVIEW_LABEL = 'Reaction preview'
export const MONSTER_ACTION_MULTIATTACK_PREVIEW_LABEL = 'Multiattack preview'
export const MONSTER_ACTION_ATTACK_PREVIEW_ATTACK_LABEL = 'Attack'
export function formatMonsterActionAttackPreviewConfigureHint(fieldLabel: string): string {
  return `Configure ${fieldLabel} to calculate this attack.`
}

export function formatMonsterActionSpellPreviewConfigureHint(fieldLabel: string): string {
  return `Configure ${fieldLabel} to preview this spellcasting action.`
}

export function formatMonsterActionMultiattackPreviewConfigureHint(fieldLabel: string): string {
  const kindNoun = getTermSentenceForm(MONSTER_ACTION_KIND_ENTRIES.multiattack, 1)
  return `Configure ${fieldLabel} to preview this ${kindNoun}.`
}
