import {
  AcquisitionSelection,
  creatureTraitTemplateSenseId,
  defaultCreatureTraitPresetConfig,
  defaultCreatureTraitTemplateConfig,
  getCreatureTraitTemplate,
  getRegisteredMechanicalDefinition,
  getRegisteredPresetFamilyHandle,
  getRegisteredPresetFamilyRegistration,
} from '@rpg/contracts'

import {
  acquisitionSelectionFromItemId,
  parseFamilyAcquisitionItemId,
} from './preset-family-acquisition.lib'

function resolveTraitTemplateAcquisitionSelection(
  templateId: string,
): AcquisitionSelection | undefined {
  if (!getCreatureTraitTemplate(templateId)) return undefined
  const draftConfig = defaultCreatureTraitTemplateConfig(templateId) ?? {}
  return new AcquisitionSelection({
    target: { definition: 'trait-template', templateId },
    draftConfig,
  })
}

function resolveMonsterTraitPresetAcquisitionSelection(
  definitionId: string,
): AcquisitionSelection | undefined {
  const family = getRegisteredPresetFamilyHandle(definitionId)
  const registration = getRegisteredPresetFamilyRegistration(definitionId)
  if (family && registration && registration.presets.length === 0) {
    return family.generic()
  }

  const definition = getRegisteredMechanicalDefinition('creature-trait', definitionId)
  if (!definition || definition.acquisitionTarget.definition !== 'monster-trait') {
    return undefined
  }

  return new AcquisitionSelection({
    target: definition.acquisitionTarget,
    draftConfig: defaultCreatureTraitPresetConfig(definitionId) ?? {},
  })
}

/**
 * Resolves an `AcquisitionSelection` for ids emitted by `projectCreatureTraitAcquisition`
 * (`family:…`, `template:…`, `preset:…`). Custom and save ids are host-handled and return
 * undefined here.
 */
export function resolveCreatureTraitAcquisitionSelection(
  acquisitionItemId: string,
): AcquisitionSelection | undefined {
  if (parseFamilyAcquisitionItemId(acquisitionItemId)) {
    return acquisitionSelectionFromItemId(acquisitionItemId)
  }

  if (acquisitionItemId.startsWith('template:')) {
    const templateId = acquisitionItemId.slice('template:'.length)
    return templateId ? resolveTraitTemplateAcquisitionSelection(templateId) : undefined
  }

  if (acquisitionItemId.startsWith('preset:')) {
    const definitionId = acquisitionItemId.slice('preset:'.length)
    return definitionId ? resolveMonsterTraitPresetAcquisitionSelection(definitionId) : undefined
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
