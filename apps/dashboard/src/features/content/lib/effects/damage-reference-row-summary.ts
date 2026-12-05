import {
  DAMAGE_APPLICATION_AMOUNT_PRESENTATION,
  formatRollValue,
  getDamageTypeLabel,
  joinInlineMetadata,
  type ResolutionApplicationAmount,
  type RollValue,
} from '@rpg/contracts'

import { EFFECT_DAMAGE_LABEL } from './effect-authoring-copy'

type LibraryDamageEffect = {
  roll?: { dice?: { count: number; faces: number }; flat?: number }
  damageType?: string
}

function isApplicationAmount(value: unknown): value is ResolutionApplicationAmount {
  return value === 'none' || value === 'half' || value === 'full'
}

function damageRollTypeSummary(effect: LibraryDamageEffect | undefined): string | undefined {
  if (!effect?.roll || !effect.damageType) return undefined
  return `${formatRollValue(effect.roll as RollValue)} ${getDamageTypeLabel(effect.damageType)}`
}

/** Card summary for a damage `effect-reference` row (amount omitted when `none`). */
export function formatDamageReferenceRowSummary(
  amount: unknown,
  effectId: unknown,
  library: unknown,
): string {
  const resolvedAmount = isApplicationAmount(amount) ? amount : 'full'

  if (resolvedAmount === 'none') return ''

  const amountLabel = DAMAGE_APPLICATION_AMOUNT_PRESENTATION[resolvedAmount]

  if (typeof effectId !== 'string' || !Array.isArray(library)) {
    return amountLabel
  }

  const effect = library.find(
    (entry) => entry && typeof entry === 'object' && (entry as { id?: unknown }).id === effectId,
  ) as LibraryDamageEffect | undefined

  const rollType = damageRollTypeSummary(effect)
  if (!rollType) return amountLabel || EFFECT_DAMAGE_LABEL

  return joinInlineMetadata([amountLabel, rollType])
}
