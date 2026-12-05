import {
  type AcquisitionSelection,
  creatureTraitTemplateSenseId,
  defaultCreatureTraitPresetConfig,
  getDirectCreatureTraitOffer,
  getRegisteredMechanicalDefinition,
  type CreatureTraitTemplateHost,
} from '@rpg/contracts'

import {
  acquisitionSelectionFromItemId,
  parseFamilyAcquisitionItemId,
} from './preset-family-acquisition.lib'

/**
 * Resolves an `AcquisitionSelection` for ids emitted by `projectCreatureTraitAcquisition`
 * (`family:…`, `template:…`, `preset:…`). Custom and save ids are host-handled and return
 * undefined here.
 */
export function resolveCreatureTraitAcquisitionSelection(
  acquisitionItemId: string,
  host: CreatureTraitTemplateHost,
): AcquisitionSelection | undefined {
  const family = parseFamilyAcquisitionItemId(acquisitionItemId)
  if (family?.namespace === 'creature-trait') {
    const definition = getRegisteredMechanicalDefinition(family.namespace, family.definitionId)
    if (!definition?.hosts.includes(host)) return undefined
    return acquisitionSelectionFromItemId(acquisitionItemId)
  }

  if (acquisitionItemId.startsWith('template:')) {
    return getDirectCreatureTraitOffer(host, {
      kind: 'template',
      definitionId: acquisitionItemId.slice('template:'.length),
    })
  }

  if (acquisitionItemId.startsWith('preset:')) {
    return getDirectCreatureTraitOffer(host, {
      kind: 'monster-trait',
      definitionId: acquisitionItemId.slice('preset:'.length),
    })
  }

  return undefined
}

/** Stable species trait row id from a resolved selection (sense templates use sense ids). */
export function speciesHostRowIdForAcquisitionSelection(selection: AcquisitionSelection): string {
  const target = selection.payload.target
  if (target.definition === 'trait-template') {
    return creatureTraitTemplateSenseId(target.templateId) ?? target.templateId
  }
  return selection.payload.familyId ?? 'trait'
}

export function presetDefaultsForAcquisitionDraft(
  draft: Record<string, unknown>,
): Record<string, unknown> | undefined {
  const key =
    typeof draft.definitionId === 'string'
      ? draft.definitionId
      : typeof draft.familyId === 'string'
        ? draft.familyId
        : typeof draft.templateId === 'string'
          ? draft.templateId
          : undefined
  return key ? defaultCreatureTraitPresetConfig(key) : undefined
}
