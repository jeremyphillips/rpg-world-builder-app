import {
  resolveContentCampaignAccess,
  type SpeciesHeritageDraft,
  type SpeciesHeritage,
  type SpeciesHeritageOption,
} from '@rpg/contracts'
import { buildItemDefaultValues } from '@rpg/ui/form'

import {
  applyStableIdsForTraitRows,
  applyStableIdsForUpdate,
} from '../../lib/forms/registry/content-form-key-helpers'
import {
  isDefaultCampaignAccessPatch,
  toCampaignAccessPatch,
} from '../../lib/campaign-access/campaign-access-state'
import type { ContentFormCtx } from '../../lib/forms/registry/content-form-registry'
import {
  type HeritageForm,
  type HeritageOptionRowForm,
  heritageScalarFields,
} from './species-heritage-form-fields'
import { heritageOptionItemFields } from './species-trait-form-fields'
import type { TraitRowForm } from './species-trait-form-schema'
import {
  heritageOptionItemDefaultValues,
  traitFromFormRow,
  traitRowNameForIdAssignment,
  traitToFormRow,
} from './species-trait-form-values'

function heritageCampaignAccessToForm(option: SpeciesHeritageOption) {
  const resolved = resolveContentCampaignAccess(option.campaignAccess)
  return {
    available: resolved.available,
    visibilityMode: resolved.visibilityMode,
    participantIds: [...resolved.participantIds, ...resolved.unavailableParticipantIds],
  }
}

export function heritageOptionToFormRow(
  option: SpeciesHeritage['options'][number],
): HeritageOptionRowForm {
  const campaignAccess = heritageCampaignAccessToForm(option)
  return { ...traitToFormRow(option), kind: option.kind, campaignAccess }
}

function heritageCampaignAccessFromForm(row: HeritageOptionRowForm) {
  const patch = toCampaignAccessPatch(row.campaignAccess)
  return isDefaultCampaignAccessPatch(patch, 'species') ? undefined : patch
}

function heritageOptionFromFormRow(
  row: HeritageOptionRowForm & { id: string },
): SpeciesHeritageDraft['options'][number] {
  const { campaignAccess: _campaignAccess, ...traitRow } = row
  const trait = traitFromFormRow({ ...traitRow, available: true } as TraitRowForm & { id: string })
  const campaignAccess = heritageCampaignAccessFromForm(row)
  return campaignAccess ? { ...trait, campaignAccess } : trait
}

export function heritageToFormRow(heritage: SpeciesHeritage): HeritageForm {
  return {
    id: heritage.id,
    name: heritage.name,
    description: heritage.description,
    choose: heritage.choose,
    options: heritage.options.map(heritageOptionToFormRow),
  }
}

export function heritageFromFormRow(
  row: HeritageForm & { id: string },
  existing?: SpeciesHeritage,
): SpeciesHeritageDraft {
  const options = applyStableIdsForTraitRows(
    row.options,
    (option, index) => traitRowNameForIdAssignment(option as unknown as TraitRowForm, index),
    existing?.options,
  ).map(heritageOptionFromFormRow)
  return {
    id: row.id,
    name: row.name,
    description: row.description || undefined,
    choose: row.choose ?? existing?.choose ?? 1,
    options,
  }
}

export function heritageFromFormValues(
  row: HeritageForm | undefined,
  existing?: SpeciesHeritage,
): SpeciesHeritageDraft | undefined {
  if (!row?.name?.trim()) return undefined

  const assigned = applyStableIdsForUpdate(
    [{ ...row, name: row.name.trim() }],
    existing ? [existing] : undefined,
  )
  const withId = assigned[0]
  if (!withId) return undefined
  return heritageFromFormRow(withId, existing)
}

export function heritageDefaultValues(ctx: ContentFormCtx): HeritageForm {
  return {
    ...(buildItemDefaultValues(heritageScalarFields(ctx)) as Pick<
      HeritageForm,
      'name' | 'description'
    >),
    choose: 1,
    options: [heritageOptionItemDefaultValues(heritageOptionItemFields(ctx))],
  }
}
