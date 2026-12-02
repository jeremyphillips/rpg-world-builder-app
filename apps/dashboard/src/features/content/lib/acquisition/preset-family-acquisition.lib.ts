import {
  getRegisteredPresetFamilyHandle,
  getRegisteredPresetFamilyRegistration,
  type AcquisitionSelection,
  type PresetFamilyHandle,
} from '@rpg/contracts'

import type { AcquisitionFamilyOption, AcquisitionOption } from './acquisition.types'
import { presentAcquisitionLabel } from './present-acquisition-label'

const FAMILY_ID_PREFIX = 'family:'
const FAMILY_NAV_PREFIX = 'family-nav:'

export function familyNavigationItemId(familyId: string): string {
  return `${FAMILY_NAV_PREFIX}${familyId}`
}

export function familyAcquisitionItemId(
  familyId: string,
  leaf: 'generic' | { presetId: string },
): string {
  return leaf === 'generic'
    ? `${FAMILY_ID_PREFIX}${familyId}:generic`
    : `${FAMILY_ID_PREFIX}${familyId}:preset:${leaf.presetId}`
}

export function parseFamilyAcquisitionItemId(
  id: string,
):
  | { familyId: string; generic: true }
  | { familyId: string; generic: false; presetId: string }
  | undefined {
  if (!id.startsWith(FAMILY_ID_PREFIX)) return undefined
  const segments = id.slice(FAMILY_ID_PREFIX.length).split(':')
  if (segments.length < 2) return undefined
  const [familyId, kind, presetId] = segments
  if (!familyId || !kind) return undefined
  if (kind === 'generic') return { familyId, generic: true }
  if (kind === 'preset' && presetId) return { familyId, generic: false, presetId }
  return undefined
}

export function resolvePresetFamilyAcquisitionSelection(
  familyId: string,
  leaf: 'generic' | { presetId: string },
): AcquisitionSelection | undefined {
  const family = getRegisteredPresetFamilyHandle(familyId)
  if (!family) return undefined
  if (leaf === 'generic') return family.generic()
  try {
    return family.preset(leaf.presetId)
  } catch {
    return undefined
  }
}

export function acquisitionSelectionFromItemId(id: string): AcquisitionSelection | undefined {
  const parsed = parseFamilyAcquisitionItemId(id)
  if (!parsed) return undefined
  return resolvePresetFamilyAcquisitionSelection(
    parsed.familyId,
    parsed.generic ? 'generic' : { presetId: parsed.presetId },
  )
}

export function buildPresetFamilyNestedOption(input: {
  family: PresetFamilyHandle<string>
  groupId: string
  presetIds: readonly string[]
  availability?: AcquisitionOption['availability']
}): AcquisitionFamilyOption {
  return {
    kind: 'family',
    familyId: input.family.id,
    label: input.family.label,
    groupId: input.groupId,
    availability: input.availability ?? { status: 'available' as const },
    children: buildPresetFamilyFlatOptions(input),
  }
}

export function buildPresetFamilyFlatOptions(input: {
  family: PresetFamilyHandle<string>
  groupId: string
  presetIds: readonly string[]
  availability?: AcquisitionOption['availability']
}): AcquisitionOption[] {
  const registration = getRegisteredPresetFamilyRegistration(input.family.id)
  if (!registration) return []

  const sharedAvailability = input.availability ?? { status: 'available' as const }
  const genericPresentation = presentAcquisitionLabel({
    familyLabel: input.family.label,
    genericDescription: registration.generic.description,
    genericSearchTerms: registration.generic.searchTerms,
    viewContext: 'insideDrillDown',
  })

  const genericRow: AcquisitionOption = {
    id: familyAcquisitionItemId(input.family.id, 'generic'),
    label: genericPresentation.label,
    externalLabel: genericPresentation.externalLabel,
    groupId: input.groupId,
    description: { status: 'ready', text: genericPresentation.supportingDescription },
    search: { includeSupporting: false },
    searchTerms: [...genericPresentation.searchTerms],
    availability: sharedAvailability,
  }

  const presetRows = input.presetIds.map((presetId) => {
    const registrationPreset = registration.presets.find((row) => row.id === presetId)
    const label = input.family.getPresetLabel(presetId) ?? registrationPreset?.label ?? presetId
    const presetSearchTerms = registrationPreset?.searchTerms ?? []
    const description =
      registrationPreset?.description !== undefined
        ? { status: 'ready' as const, text: registrationPreset.description }
        : undefined

    return {
      id: familyAcquisitionItemId(input.family.id, { presetId }),
      label,
      groupId: input.groupId,
      ...(description ? { description } : {}),
      search: { includeSupporting: false as const },
      searchTerms: [...presetSearchTerms, presetId, label],
      availability: sharedAvailability,
    }
  })

  return [genericRow, ...presetRows]
}

export function createDraftRowFromAcquisitionId(
  id: string,
  rowId: string,
): Record<string, unknown> | undefined {
  const selection = acquisitionSelectionFromItemId(id)
  if (!selection) return undefined
  return selection.createDraft(rowId)
}
