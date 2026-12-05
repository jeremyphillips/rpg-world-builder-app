import {
  getPresetFamilyOffer,
  getPresetFamily,
  familyAcquisitionItemId,
  parseFamilyAcquisitionItemId,
  type FamilyReference,
  type FamilyLeaf,
  type AcquisitionSelection,
  type PresetFamilyHandle,
} from '@rpg/contracts'

import type { AcquisitionFamilyOption, AcquisitionOption } from './acquisition.types'
import { presentAcquisitionLabel } from './present-acquisition-label'

const FAMILY_NAV_PREFIX = 'family-nav:'
const GROUP_NAV_PREFIX = 'group-nav:'

export function familyNavigationItemId(familyId: string): string {
  return `${FAMILY_NAV_PREFIX}${familyId}`
}

export function groupNavigationItemId(groupId: string): string {
  return `${GROUP_NAV_PREFIX}${groupId}`
}

export function resolvePresetFamilyAcquisitionSelection(
  reference: FamilyReference,
  leaf: FamilyLeaf,
): AcquisitionSelection | undefined {
  const { namespace, definitionId, familyId } = reference
  const family = getPresetFamilyOffer(namespace, definitionId, familyId)
  if (!family) return undefined
  if (leaf === 'generic') return family.generic()
  if (!family.getPresetLabel(leaf.presetId)) return undefined
  return family.preset(leaf.presetId)
}

export function acquisitionSelectionFromItemId(id: string): AcquisitionSelection | undefined {
  const parsed = parseFamilyAcquisitionItemId(id)
  if (!parsed) return undefined
  return resolvePresetFamilyAcquisitionSelection(
    parsed,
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
  const registration = getPresetFamily(
    input.family.scope.namespace,
    input.family.scope.definitionId,
    input.family.id,
  )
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
    id: familyAcquisitionItemId({ ...input.family.scope, familyId: input.family.id }, 'generic'),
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
      id: familyAcquisitionItemId(
        { ...input.family.scope, familyId: input.family.id },
        { presetId },
      ),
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
  const registration = getPresetFamily(
    input.family.scope.namespace,
    input.family.scope.definitionId,
    input.family.id,
  )
  if (!registration || registration.presets.length > 0) return undefined
  const presentation = presentAcquisitionLabel({
    familyLabel: input.family.label,
    genericDescription: registration.generic.description,
    genericSearchTerms: registration.generic.searchTerms,
    viewContext: 'outsideParent',
  })
  return {
    id: familyAcquisitionItemId({ ...input.family.scope, familyId: input.family.id }, 'generic'),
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
  const registration = getPresetFamily(
    input.family.scope.namespace,
    input.family.scope.definitionId,
    input.family.id,
  )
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

export { familyAcquisitionItemId, parseFamilyAcquisitionItemId } from '@rpg/contracts'
