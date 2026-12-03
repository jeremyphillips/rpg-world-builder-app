import {
  monsterActionDraftSchema,
  monsterActionMoveDataLoss,
  monsterActionSectionMoveEligibility,
  monsterBonusActionDraftSchema,
  monsterLegendaryActionDraftSchema,
  monsterReactionDraftSchema,
} from '@rpg/contracts'

import type { MonsterActionSection } from '../references/monster-action-equipment-references'
import type { MonsterActionDraftRow } from '../draft/monster-action-presets'

function variantKeys(schema: object, kind: string): readonly string[] {
  const options = (schema as { options?: readonly { shape: { kind: { value?: unknown } } }[] })
    .options
  const option = options?.find((entry) => entry.shape.kind.value === kind)
  if (!option) return []
  return Object.keys(option.shape)
}

/** Active-kind keys from the draft variant, including `trigger` on reactions. */
export function monsterActionActiveKeys(
  kind: string,
  section: MonsterActionSection,
): readonly string[] {
  const schema =
    section === 'reactions'
      ? monsterReactionDraftSchema
      : section === 'legendaryActions'
        ? monsterLegendaryActionDraftSchema
        : section === 'bonusActions'
          ? monsterBonusActionDraftSchema
          : monsterActionDraftSchema
  const keys = variantKeys(schema, kind)
  if (kind === 'multiattack') return keys.filter((key) => key !== 'onceUntilNextTurn')
  return keys
}

/** Authored reaction trigger prose, or undefined when the field is blank. */
export function monsterActionTriggerText(trigger: unknown): string | undefined {
  if (typeof trigger === 'string') {
    const text = trigger.trim()
    return text.length > 0 ? text : undefined
  }
  if (typeof trigger === 'object' && trigger !== null && 'text' in trigger) {
    const text = trigger.text
    if (typeof text !== 'string') return undefined
    const trimmed = text.trim()
    return trimmed.length > 0 ? trimmed : undefined
  }
  return undefined
}

export function actionMoveDropsTrigger(
  action: MonsterActionDraftRow,
  from: MonsterActionSection,
  to: MonsterActionSection,
): boolean {
  const trigger = 'trigger' in action ? action.trigger : undefined
  return monsterActionMoveDataLoss({ trigger }, from, to).dropsTrigger
}

/** Whether Move to may place this row in `to`. Primary Spellcasting stays in Actions. */
export function monsterActionSectionMoveAllowed(
  action: { kind?: string; profile?: string },
  from: MonsterActionSection,
  to: MonsterActionSection,
): boolean {
  return monsterActionSectionMoveEligibility(action, from, to).allowed
}

export function actionAfterSectionMove(
  action: MonsterActionDraftRow,
  to: MonsterActionSection,
): MonsterActionDraftRow {
  if (to === 'reactions') return action
  if (!('trigger' in action)) return action
  const { trigger: _trigger, ...rest } = action
  return rest as MonsterActionDraftRow
}
