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
const GROUP_NAV_PREFIX = 'group-nav:'

export function familyNavigationItemId(familyId: string): string {
  return `${FAMILY_NAV_PREFIX}${familyId}`
}

export function groupNavigationItemId(groupId: string): string {
  return `${GROUP_NAV_PREFIX}${groupId}`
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

export function rollupPresetFamilyParentAvailability(
  children: readonly AcquisitionOption[],
): AcquisitionOption['availability'] {
  if (children.length === 0) return { status: 'available' }
  const unavailable = children.filter((child) => child.availability.status === 'unavailable')
  if (unavailable.length !== children.length) return { status: 'available' }
  const first = unavailable[0]!
  if (first.availability.status !== 'unavailable') return { status: 'available' }
  const firstUnavailable = first.availability
  const sameReason = unavailable.every((child) => {
    if (child.availability.status !== 'unavailable') return false
    return (
      child.availability.code === firstUnavailable.code &&
      child.availability.message === firstUnavailable.message
    )
  })
  return sameReason ? first.availability : { status: 'available' }
}

function buildPresetFamilyChildOptions(input: {
  family: PresetFamilyHandle<string>
  groupId: string
  resolveChildAvailability?: (presetId: string | 'generic') => AcquisitionOption['availability']
}): AcquisitionOption[] {
  const registration = getRegisteredPresetFamilyRegistration(input.family.id)
  if (!registration) return []

  const genericPresentation = presentAcquisitionLabel({
    familyLabel: input.family.label,
    genericDescription: registration.generic.description,
    genericSearchTerms: registration.generic.searchTerms,
    viewContext: 'insideDrillDown',
  })
  const genericAvailability = input.resolveChildAvailability?.('generic') ?? {
    status: 'available' as const,
  }

  const genericRow: AcquisitionOption = {
    id: familyAcquisitionItemId(input.family.id, 'generic'),
    label: genericPresentation.label,
    externalLabel: genericPresentation.externalLabel,
    groupId: input.groupId,
    description: { status: 'ready', text: genericPresentation.supportingDescription },
    search: { includeSupporting: false },
    searchTerms: [...genericPresentation.searchTerms],
    availability: genericAvailability,
  }

  const presetRows = registration.presets.map((registrationPreset) => {
    const presetId = registrationPreset.id
    const label = input.family.getPresetLabel(presetId) ?? registrationPreset.label ?? presetId
    const presetSearchTerms = registrationPreset.searchTerms ?? []
    const description =
      registrationPreset.description !== undefined
        ? { status: 'ready' as const, text: registrationPreset.description }
        : undefined
    const availability = input.resolveChildAvailability?.(presetId) ?? {
      status: 'available' as const,
    }

    return {
      id: familyAcquisitionItemId(input.family.id, { presetId }),
      label,
      groupId: input.groupId,
      ...(description ? { description } : {}),
      search: { includeSupporting: false as const },
      searchTerms: [...presetSearchTerms, presetId, label],
      availability,
    }
  })

  return [genericRow, ...presetRows]
}

export function buildPresetFamilyZeroPresetLeaf(input: {
  family: PresetFamilyHandle<string>
  groupId: string
  availability?: AcquisitionOption['availability']
}): AcquisitionOption | undefined {
  const registration = getRegisteredPresetFamilyRegistration(input.family.id)
  if (!registration || registration.presets.length > 0) return undefined
  const presentation = presentAcquisitionLabel({
    familyLabel: input.family.label,
    genericDescription: registration.generic.description,
    genericSearchTerms: registration.generic.searchTerms,
    viewContext: 'outsideParent',
  })
  return {
    id: familyAcquisitionItemId(input.family.id, 'generic'),
    label: presentation.label,
    groupId: input.groupId,
    description: { status: 'ready', text: presentation.supportingDescription },
    search: { includeSupporting: false },
    searchTerms: [...presentation.searchTerms],
    availability: input.availability ?? { status: 'available' },
  }
}

export function buildPresetFamilyNestedOption(input: {
  family: PresetFamilyHandle<string>
  groupId: string
  availability?: AcquisitionOption['availability']
  resolveChildAvailability?: (presetId: string | 'generic') => AcquisitionOption['availability']
}): AcquisitionFamilyOption | undefined {
  const registration = getRegisteredPresetFamilyRegistration(input.family.id)
  if (!registration || registration.presets.length === 0) return undefined
  const children = buildPresetFamilyChildOptions(input)
  const rolledUp = rollupPresetFamilyParentAvailability(children)
  const availability = input.availability ?? rolledUp
  return {
    kind: 'family',
    familyId: input.family.id,
    label: input.family.label,
    groupId: input.groupId,
    availability,
    children,
  }
}

export function createDraftRowFromAcquisitionId(
  id: string,
  rowId: string,
): Record<string, unknown> | undefined {
  const selection = acquisitionSelectionFromItemId(id)
  if (!selection) return undefined
  return selection.createDraft(rowId)
}
