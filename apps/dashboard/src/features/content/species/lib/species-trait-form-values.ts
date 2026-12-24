import {
  type ContentValidationIntent,
  type SpeciesBodyTrait,
  getCreatureTraitTemplate,
  normalizeSaveResolutionDraft,
  saveContentTraitDraftSchema,
  savingThrowResolutionDraftSchema,
} from '@rpg/contracts'
import { buildItemDefaultValues, type FormItem } from '@rpg/ui/form'

import { applyStableIdsForTraitRows } from '../../lib/forms/registry/content-form-key-helpers'
import {
  mapBodyRowAvailableFromForm,
  mapBodyRowAvailableToForm,
} from '../../lib/campaign-access/body-row-availability-form.lib'
import {
  createHeritageOptionCampaignAccessDefaults,
  type TraitRowForm,
} from './species-trait-form-schema'
import type { HeritageOptionRowForm } from './species-heritage-form-fields'

export function createTraitRowDefaultValues(): TraitRowForm {
  return {
    kind: 'custom',
    overrideDisplay: false,
    name: '',
    description: '',
    grantGroups: [],
    available: true,
  }
}

export function traitItemDefaultValues(itemFields: FormItem[]): TraitRowForm {
  return {
    ...buildItemDefaultValues(itemFields),
    ...createTraitRowDefaultValues(),
  }
}

export function heritageOptionItemDefaultValues(itemFields: FormItem[]): HeritageOptionRowForm {
  return {
    ...traitItemDefaultValues(itemFields),
    kind: 'custom',
    campaignAccess: createHeritageOptionCampaignAccessDefaults(),
  }
}

function readTraitAvailability(trait: SpeciesBodyTrait): boolean {
  return mapBodyRowAvailableToForm('available' in trait ? trait.available : undefined)
}

export function traitToFormRow(trait: SpeciesBodyTrait): TraitRowForm {
  const available = readTraitAvailability(trait)
  if (trait.kind === 'grant') {
    const hasOverrides = Boolean(trait.nameOverride || trait.details)
    return {
      id: trait.id,
      kind: 'grant',
      overrideDisplay: hasOverrides,
      nameOverride: trait.nameOverride,
      details: trait.details,
      grantGroups: trait.grantGroups,
      available,
    }
  }
  if (trait.kind === 'template') {
    return {
      id: trait.id,
      kind: 'template',
      templateId: trait.templateId,
      familyId: trait.familyId,
      recognizedPresetId: trait.recognizedPresetId,
      nameOverride: trait.nameOverride,
      config:
        trait.config && typeof trait.config === 'object'
          ? (trait.config as TraitRowForm['config'])
          : undefined,
      overrideDisplay: false,
      details: trait.details,
      grantGroups: [],
      available,
    }
  }
  if (trait.kind === 'save') {
    return {
      id: trait.id,
      kind: 'save',
      name: trait.name,
      resolution:
        trait.resolution && typeof trait.resolution === 'object'
          ? (trait.resolution as TraitRowForm['resolution'])
          : undefined,
      details: trait.details,
      overrideDisplay: false,
      grantGroups: [],
      available,
    }
  }
  return {
    id: trait.id,
    kind: 'custom',
    overrideDisplay: false,
    name: trait.name,
    description: trait.description,
    grantGroups: trait.grantGroups ?? [],
    available,
  }
}

function unavailableFlag(
  available: boolean | undefined,
): { available: false } | Record<string, never> {
  return available === false ? { available: false } : {}
}

function grantTraitFromFormRow(
  row: TraitRowForm & { id: string },
  available: boolean | undefined,
): SpeciesBodyTrait {
  return {
    kind: 'grant',
    id: row.id,
    grantGroups: row.grantGroups,
    nameOverride: row.nameOverride || undefined,
    details: row.details || undefined,
    ...unavailableFlag(available),
  }
}

function templateTraitFromFormRow(
  row: TraitRowForm & { id: string },
  available: boolean | undefined,
): SpeciesBodyTrait {
  const templateId = row.templateId ?? ''
  const template = getCreatureTraitTemplate(templateId)
  const parsedConfig = template?.configSchema.safeParse(row.config ?? {})

  return {
    kind: 'template',
    id: row.id,
    templateId,
    ...(row.nameOverride ? { nameOverride: row.nameOverride } : {}),
    ...(row.familyId ? { familyId: row.familyId } : {}),
    ...(row.recognizedPresetId ? { recognizedPresetId: row.recognizedPresetId } : {}),
    ...(parsedConfig?.success ? { config: parsedConfig.data } : {}),
    details: row.details || undefined,
    ...unavailableFlag(available),
  }
}

function customTraitFromFormRow(
  row: TraitRowForm & { id: string },
  available: boolean | undefined,
): SpeciesBodyTrait {
  const grantGroups = row.grantGroups
  return {
    kind: 'custom',
    id: row.id,
    name: row.name!,
    description: row.description || undefined,
    ...(grantGroups.length ? { grantGroups } : {}),
    ...unavailableFlag(available),
  }
}

/**
 * The mounted Save composer registers empty controls in nested objects and array
 * placeholders. Omit those empty values without completing or clearing authored
 * targeting, method, or effect data.
 */
function omitBlankSaveControls(value: unknown): unknown {
  if (value === undefined || value === '' || value === null) return undefined
  if (Array.isArray(value)) {
    const entries = value.map(omitBlankSaveControls).filter((entry) => entry !== undefined)
    return entries.length ? entries : undefined
  }
  if (typeof value !== 'object') return value
  const entries = Object.entries(value)
    .map(([key, entry]) => [key, omitBlankSaveControls(entry)] as const)
    .filter(([, entry]) => entry !== undefined)
  return entries.length ? Object.fromEntries(entries) : undefined
}

function saveTraitFromFormRow(
  row: TraitRowForm & { id: string },
  available: boolean | undefined,
  validationIntent: ContentValidationIntent = 'publish',
): SpeciesBodyTrait {
  const resolution = omitBlankSaveControls(
    row.resolution
      ? normalizeSaveResolutionDraft(
          row.resolution,
          { namespace: 'creature-trait', definitionId: 'save' },
          {
            completeGeometry: validationIntent !== 'draft',
            normalizeMethod: true,
            normalizeOutcomes: validationIntent !== 'draft',
          },
        )
      : undefined,
  )
  const trimmedName = row.name?.trim()
  if (validationIntent === 'draft') {
    const wireResolution =
      resolution === undefined
        ? undefined
        : savingThrowResolutionDraftSchema.safeParse(resolution).data
    const draftCandidate = {
      kind: 'save' as const,
      id: row.id,
      ...(trimmedName ? { name: trimmedName } : {}),
      ...(wireResolution ? { resolution: wireResolution } : {}),
      details: row.details || undefined,
      ...unavailableFlag(available),
    }
    return saveContentTraitDraftSchema.parse(draftCandidate) as unknown as SpeciesBodyTrait
  }
  return {
    kind: 'save',
    id: row.id,
    name: trimmedName!,
    ...(resolution === undefined ? {} : { resolution }),
    details: row.details || undefined,
    ...unavailableFlag(available),
  } as unknown as SpeciesBodyTrait
}

export function traitFromFormRow(
  row: TraitRowForm & { id: string },
  validationIntent: ContentValidationIntent = 'publish',
): SpeciesBodyTrait {
  const available = mapBodyRowAvailableFromForm(row.available)
  if (row.kind === 'grant') return grantTraitFromFormRow(row, available)
  if (row.kind === 'template') return templateTraitFromFormRow(row, available)
  if (row.kind === 'save') return saveTraitFromFormRow(row, available, validationIntent)
  return customTraitFromFormRow(row, available)
}

function traitRowIdSeed(row: TraitRowForm, index: number): string {
  const stableId = row.id?.trim()
  if (stableId) return stableId
  return `trait-row-${index}`
}

/** Id-seed only for `applyStableIdsForTraitRows`; never surfaces as display title. */
export function traitRowNameForIdAssignment(row: TraitRowForm, index: number): string {
  if (row.kind === 'save') {
    return row.name?.trim() ?? ''
  }
  if (row.kind === 'grant' || row.kind === 'template') {
    return row.nameOverride?.trim() || traitRowIdSeed(row, index)
  }
  return row.name?.trim() ?? ''
}

export function traitsFromFormValues(
  rows: TraitRowForm[],
  existing?: readonly SpeciesBodyTrait[],
  validationIntent: ContentValidationIntent = 'publish',
): SpeciesBodyTrait[] {
  return applyStableIdsForTraitRows(rows, traitRowNameForIdAssignment, existing).map((row) =>
    traitFromFormRow(row, validationIntent),
  )
}
