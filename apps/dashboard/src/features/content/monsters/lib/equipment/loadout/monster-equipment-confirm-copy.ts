import { formatEquipmentRemovalInlineCount } from '../catalog/equipment-entry-customization.lib'
import { getContentTypeSentenceLabel } from '@/features/content/lib/content-type-labels'
import { MONSTER_REMOVE_EQUIPMENT_CONFIRM_LABEL } from '../monster-equipment-form-labels'

function formatRemoveEquipmentConfirmTitle(name: string): string {
  return `Remove ${name}?`
}

function formatRemoveEquipmentConfirmBody(actionSummary: string): string {
  return `This ${getContentTypeSentenceLabel('equipment', 1)} is used by ${actionSummary}. Those actions keep a missing weapon until you choose another or delete them.`
}

function formatRemoveEquipmentConfirmLabel(_actionCount: number): string {
  return MONSTER_REMOVE_EQUIPMENT_CONFIRM_LABEL
}

const EQUIPMENT_REMOVAL_CUSTOMIZED_BODY = `This ${getContentTypeSentenceLabel('equipment', 1)} has customizations that will be discarded.`

export type EquipmentRemovalConfirmCopyInput = {
  displayName: string
  reasons: readonly ('customized' | 'referenced')[]
  referencedActionCount: number
  referencedActionSummary?: string
  customizationSummary?: string
}

export const MONSTER_ARMOR_SLOT_REPLACEMENT_SCOPE = 'This replaces every piece in the slot.'

export function formatArmorSlotReplacementConfirmCopy(input: {
  flagged: readonly EquipmentRemovalConfirmCopyInput[]
}): {
  headline: string
  description: string
  confirmLabel: string
} {
  const flagged = input.flagged[0]
  if (input.flagged.length === 1 && flagged) {
    const copy = formatEquipmentRemovalConfirmCopy(flagged)
    return {
      headline: copy.headline,
      description: `${MONSTER_ARMOR_SLOT_REPLACEMENT_SCOPE} ${copy.description}`,
      confirmLabel: copy.confirmLabel,
    }
  }

  const details = input.flagged
    .map((entry) => {
      const copy = formatEquipmentRemovalConfirmCopy(entry)
      return `${entry.displayName}: ${copy.description}`
    })
    .join(' ')
  return {
    headline: 'Replace this slot?',
    description: `${MONSTER_ARMOR_SLOT_REPLACEMENT_SCOPE} ${details}`,
    confirmLabel: MONSTER_REMOVE_EQUIPMENT_CONFIRM_LABEL,
  }
}

export function formatEquipmentRemovalConfirmCopy({
  displayName,
  reasons,
  referencedActionCount,
  referencedActionSummary,
  customizationSummary,
}: EquipmentRemovalConfirmCopyInput): {
  headline: string
  description: string
  confirmLabel: string
} {
  const referencedOnly = reasons.includes('referenced') && !reasons.includes('customized')
  if (referencedOnly) {
    return {
      headline: formatRemoveEquipmentConfirmTitle(displayName),
      description: formatRemoveEquipmentConfirmBody(referencedActionSummary ?? ''),
      confirmLabel: formatRemoveEquipmentConfirmLabel(referencedActionCount),
    }
  }

  const customizedOnly = reasons.includes('customized') && !reasons.includes('referenced')
  const summarySuffix = customizationSummary ? ` ${customizationSummary}.` : ''

  if (customizedOnly) {
    return {
      headline: formatRemoveEquipmentConfirmTitle(displayName),
      description: `${EQUIPMENT_REMOVAL_CUSTOMIZED_BODY}${summarySuffix}`,
      confirmLabel: MONSTER_REMOVE_EQUIPMENT_CONFIRM_LABEL,
    }
  }

  const actionPhrase = formatEquipmentRemovalInlineCount(
    referencedActionCount,
    'linked action',
    'linked actions',
  )
  const equipmentPhrase = getContentTypeSentenceLabel('equipment', 1)
  return {
    headline: formatRemoveEquipmentConfirmTitle(displayName),
    description: `This ${equipmentPhrase} has customizations and is used by ${actionPhrase}. Removing it discards those customizations. The actions keep a missing weapon until you choose another or delete them.${summarySuffix}`,
    confirmLabel: MONSTER_REMOVE_EQUIPMENT_CONFIRM_LABEL,
  }
}
