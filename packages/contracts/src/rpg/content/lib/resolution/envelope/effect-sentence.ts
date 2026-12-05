import { formatRollValue, type RollValue } from '../../../../primitives/mechanics/roll'
import { getDamageTypeLabel } from '../../../../vocab/damage/vocabulary'
import { HIT_POINTS_TERM } from '../../../../vocab/mechanics/hit-points'
import type {
  ResolutionApplicationAmount,
  ResolutionTargetKind,
} from '../../../../vocab/resolution'
import { vocabularyTermLabel } from '../../../../vocab/types'

/** Recipient wording for effect sentence formatters — not persisted on effects. */
export type EffectRecipient = 'generic' | 'self' | 'target' | 'area'

export type EffectSentenceRegister = 'authoring' | 'resolution-preview'

export type EffectRowFormatOptions = {
  recipient?: EffectRecipient
  targetKind?: ResolutionTargetKind
  /** Authoring rows vs player-facing resolution preview copy. */
  register?: EffectSentenceRegister
  applicationAmount?: ResolutionApplicationAmount
}

export type EffectRowParts = {
  kind: 'damage' | 'healing' | 'temporary-hit-points'
  roll: RollValue
  damageType?: string
}

/** Formats a damage roll with type label (e.g. "8d6 Fire damage"). */
export function formatDamageValue(roll: RollValue, damageTypeId: string): string {
  return `${formatRollValue(roll)} ${getDamageTypeLabel(damageTypeId)} damage`
}

function formatDamageRoll(roll: RollValue, damageTypeId: string, lowercaseType = false): string {
  const typeLabel = lowercaseType
    ? getDamageTypeLabel(damageTypeId).toLowerCase()
    : getDamageTypeLabel(damageTypeId)
  return `${formatRollValue(roll)} ${typeLabel} damage`
}

function hitPointsLabel(register: EffectSentenceRegister, plural: boolean): string {
  const number = plural ? 'plural' : 'singular'
  if (register === 'resolution-preview') {
    return vocabularyTermLabel(HIT_POINTS_TERM, { number, casing: 'sentence' }).toLowerCase()
  }
  return vocabularyTermLabel(HIT_POINTS_TERM, { number, casing: 'title' })
}

function previewSubject(recipient: EffectRecipient): string {
  if (recipient === 'self') return 'You'
  if (recipient === 'target') return 'Target'
  if (recipient === 'area') return 'Each creature or object in the area'
  return 'The target'
}

function recipientVerb(
  recipient: EffectRecipient,
  verb: 'heal' | 'gain',
  targetKind?: ResolutionTargetKind,
): string {
  if (recipient === 'self') {
    return verb === 'heal' ? 'You heal' : 'You gain'
  }
  if (recipient === 'target') {
    const subject = targetKind === 'creature' ? ' creature' : ''
    return verb === 'heal' ? `Target${subject} heals` : `Target${subject} gains`
  }
  if (recipient === 'area') {
    return verb === 'heal'
      ? 'Each creature or object in the area heals'
      : 'Each creature or object in the area gains'
  }
  return verb === 'heal' ? 'Character heals' : 'Character gains'
}

function formatAuthoringDamageSentence(parts: EffectRowParts): string {
  if (!parts.damageType) return ''
  return `Inflicts ${formatDamageRoll(parts.roll, parts.damageType)}.`
}

function formatPreviewDamageSentence(
  parts: EffectRowParts,
  recipient: EffectRecipient,
  applicationAmount?: ResolutionApplicationAmount,
): string {
  if (!parts.damageType) return ''
  if (applicationAmount === 'none') return ''
  if (applicationAmount === 'half') {
    return `${previewSubject(recipient)} takes half as much damage.`
  }
  return `${previewSubject(recipient)} takes ${formatDamageRoll(parts.roll, parts.damageType, true)}.`
}

function formatAuthoringHealingSentence(
  parts: EffectRowParts,
  recipient: EffectRecipient,
  targetKind?: ResolutionTargetKind,
): string {
  return `${recipientVerb(recipient, 'heal', targetKind)} ${formatRollValue(parts.roll)} ${hitPointsLabel('authoring', true)}.`
}

function formatPreviewHealingSentence(parts: EffectRowParts, recipient: EffectRecipient): string {
  if (recipient === 'self') {
    return `You regain ${formatRollValue(parts.roll)} ${hitPointsLabel('resolution-preview', true)}.`
  }
  if (recipient === 'area') {
    return `Each creature or object in the area regains ${formatRollValue(parts.roll)} ${hitPointsLabel('resolution-preview', true)}.`
  }
  return `${previewSubject(recipient)} regains ${formatRollValue(parts.roll)} ${hitPointsLabel('resolution-preview', true)}.`
}

function formatAuthoringTemporaryHitPointsSentence(
  parts: EffectRowParts,
  recipient: EffectRecipient,
  targetKind?: ResolutionTargetKind,
): string {
  return `${recipientVerb(recipient, 'gain', targetKind)} ${formatRollValue(parts.roll)} temporary ${hitPointsLabel('authoring', true)}.`
}

function formatPreviewTemporaryHitPointsSentence(
  parts: EffectRowParts,
  recipient: EffectRecipient,
): string {
  if (recipient === 'self') {
    return `You gain ${formatRollValue(parts.roll)} temporary ${hitPointsLabel('resolution-preview', true)}.`
  }
  if (recipient === 'area') {
    return `Each creature or object in the area gains ${formatRollValue(parts.roll)} temporary ${hitPointsLabel('resolution-preview', true)}.`
  }
  return `${previewSubject(recipient)} gains ${formatRollValue(parts.roll)} temporary ${hitPointsLabel('resolution-preview', true)}.`
}

/** Full sentence from effect parts with optional recipient-aware wording. */
export function formatEffectRowSentenceFromParts(
  parts: EffectRowParts,
  options: EffectRowFormatOptions = {},
): string {
  const recipient = options.recipient ?? 'generic'
  const register = options.register ?? 'authoring'

  switch (parts.kind) {
    case 'damage':
      if (register === 'resolution-preview') {
        return formatPreviewDamageSentence(parts, recipient, options.applicationAmount)
      }
      return formatAuthoringDamageSentence(parts)
    case 'healing':
      if (register === 'resolution-preview') {
        return formatPreviewHealingSentence(parts, recipient)
      }
      return formatAuthoringHealingSentence(parts, recipient, options.targetKind)
    case 'temporary-hit-points':
      if (register === 'resolution-preview') {
        return formatPreviewTemporaryHitPointsSentence(parts, recipient)
      }
      return formatAuthoringTemporaryHitPointsSentence(parts, recipient, options.targetKind)
    default:
      return ''
  }
}
