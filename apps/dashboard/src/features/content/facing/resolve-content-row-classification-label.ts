import {
  CLASS_FEATURE_KIND_ENTRIES,
  classFeatureKindSchema,
  contentTraitKindSchema,
  getMonsterActionKindLabel,
  grantTraitDefaultLabel,
  isGrantGroupsEligible,
  isPrimarySpellcastingAction,
  monsterActionKindSchema,
  readRegisteredIdentity,
  resolveTraitDisplayName,
  type ClassFeatureKind,
  type ContentTraitKind,
} from '@rpg/contracts'

import type { ContentFormCtx } from '../lib/forms/registry/content-form-registry'
import type { MasterDetailItemNounTerm } from '../lib/master-detail/master-detail-item-noun'
import type { MonsterFormValues } from '../monsters/lib/form/monster-form-values'
import type { MonsterActionDraftRow } from '../monsters/lib/actions/draft/monster-action-presets'
import { formRowsToGrantGroups } from '../lib/forms/grants/grant-form-values'
import type { ContentRowIdentityKey } from './content-row-identity.types'
import {
  resolveContentRowIdentity,
  type ContentRowIdentityEnv,
} from './resolve-content-row-identity'

function isRecord(row: unknown): row is Record<string, unknown> {
  return typeof row === 'object' && row !== null
}

function isPresetTraitRow(row: unknown): row is Record<string, unknown> & { definitionId: string } {
  return isRecord(row) && typeof row.definitionId === 'string' && typeof row.templateId !== 'string'
}

function isTemplateTraitRow(row: unknown): row is Record<string, unknown> & { templateId: string } {
  return isRecord(row) && typeof row.templateId === 'string'
}

function resolveMonsterPresetTraitClassificationLabel(
  row: Record<string, unknown>,
): string | undefined {
  const definitionId = row.definitionId
  if (typeof definitionId !== 'string') return undefined
  const registered = readRegisteredIdentity(
    { namespace: 'creature-trait', definitionId },
    {
      familyId: typeof row.familyId === 'string' ? row.familyId : undefined,
      recognizedPresetId:
        typeof row.recognizedPresetId === 'string' ? row.recognizedPresetId : undefined,
    },
  )
  if (registered.source === 'unresolved-definition') return undefined
  if (registered.defaultLabel.trim()) return registered.defaultLabel
  return undefined
}

function resolveSpeciesTraitClassificationLabel(row: unknown): string | undefined {
  if (!isRecord(row)) return undefined
  const kindParse = contentTraitKindSchema.safeParse(row.kind)
  if (!kindParse.success) return undefined

  const kind = kindParse.data as ContentTraitKind
  if (kind === 'custom') return 'Custom'
  if (kind === 'save') return 'Saving throw'

  if (kind === 'grant' && Array.isArray(row.grants)) {
    const grantGroups = formRowsToGrantGroups(row.grants)
    if (!isGrantGroupsEligible(grantGroups)) return undefined
    return grantTraitDefaultLabel(grantGroups)
  }

  if (kind === 'template' && isTemplateTraitRow(row)) {
    if (typeof row.familyId === 'string') {
      const familyRegistered = readRegisteredIdentity(
        { namespace: 'creature-trait', definitionId: row.templateId },
        { familyId: row.familyId, recognizedPresetId: undefined },
      )
      if (
        familyRegistered.source !== 'unresolved-definition' &&
        familyRegistered.source !== 'unresolved-family' &&
        familyRegistered.defaultLabel.trim()
      ) {
        return familyRegistered.defaultLabel
      }
    }
    const registered = readRegisteredIdentity(
      { namespace: 'creature-trait', definitionId: row.templateId },
      {
        familyId: typeof row.familyId === 'string' ? row.familyId : undefined,
        recognizedPresetId:
          typeof row.recognizedPresetId === 'string' ? row.recognizedPresetId : undefined,
      },
    )
    if (registered.source === 'unresolved-definition') return undefined
    const identity = resolveTraitDisplayName({
      kind: 'template',
      id: typeof row.id === 'string' ? row.id : 'row',
      templateId: row.templateId,
      familyId: typeof row.familyId === 'string' ? row.familyId : undefined,
      recognizedPresetId:
        typeof row.recognizedPresetId === 'string' ? row.recognizedPresetId : undefined,
      config: 'config' in row ? row.config : undefined,
      nameOverride: typeof row.nameOverride === 'string' ? row.nameOverride : undefined,
    })
    const label = registered.defaultLabel.trim()
    return label || undefined
  }

  return undefined
}

function resolveMonsterActionClassificationLabel(
  row: MonsterActionDraftRow,
  env: {
    values: MonsterFormValues | undefined
    ctx: ContentFormCtx
    section?: ContentRowIdentityEnv['section']
    itemNoun: MasterDetailItemNounTerm
  },
): string | undefined {
  if (!row?.kind) return undefined

  const binding = resolveContentRowIdentity({
    contentKey: 'monster-actions',
    row,
    index: 0,
    rows: [row],
    itemNoun: env.itemNoun,
    env: {
      values: env.values,
      ctx: env.ctx,
      section: env.section,
    },
  })

  if (
    binding.identity.source === 'unresolved-reference' ||
    binding.identity.source === 'pending-reference'
  ) {
    return undefined
  }

  const kindParse = monsterActionKindSchema.safeParse(row.kind)
  if (!kindParse.success) return undefined
  const kind = kindParse.data

  if (kind === 'custom') return 'Custom'
  if (kind === 'spell') {
    return isPrimarySpellcastingAction(row) ? 'Spellcasting' : getMonsterActionKindLabel('spell')
  }
  if (kind === 'weapon') {
    return binding.identity.source === 'reference' ? 'Weapon' : undefined
  }
  if (kind === 'natural-weapon') {
    return getMonsterActionKindLabel('natural-weapon')
  }

  const registered = readRegisteredIdentity(
    { namespace: 'monster-action', definitionId: kind },
    {
      familyId: row.familyId,
      recognizedPresetId: row.familyId ? undefined : row.recognizedPresetId,
    },
  )
  if (registered.source === 'unresolved-definition') return undefined

  if (row.familyId) {
    if (registered.source === 'unresolved-family') return undefined
    return registered.defaultLabel
  }

  if (row.recognizedPresetId) {
    return getMonsterActionKindLabel(kind)
  }

  return getMonsterActionKindLabel(kind)
}

function resolveClassFeatureClassificationLabel(row: unknown): string | undefined {
  if (!isRecord(row)) return undefined
  const kindParse = classFeatureKindSchema.safeParse(row.kind)
  if (!kindParse.success) return undefined
  const kind = kindParse.data as ClassFeatureKind
  if (kind === 'custom') return 'Custom'
  return CLASS_FEATURE_KIND_ENTRIES[kind].label
}

/** List/detail caption classification from content row identity (not kind enum labels). */
export function resolveContentRowClassificationLabel(input: {
  contentKey: ContentRowIdentityKey
  row: unknown
  env: ContentRowIdentityEnv
  itemNoun: MasterDetailItemNounTerm
}): string | undefined {
  switch (input.contentKey) {
    case 'species-traits':
    case 'species-heritage-options':
      return resolveSpeciesTraitClassificationLabel(input.row)
    case 'monster-traits': {
      if (isPresetTraitRow(input.row)) {
        return resolveMonsterPresetTraitClassificationLabel(input.row)
      }
      return resolveSpeciesTraitClassificationLabel(input.row)
    }
    case 'monster-actions':
      return resolveMonsterActionClassificationLabel(input.row as MonsterActionDraftRow, {
        values: input.env.values,
        ctx: input.env.ctx!,
        section: input.env.section,
        itemNoun: input.itemNoun,
      })
    case 'class-features':
      return resolveClassFeatureClassificationLabel(input.row)
    case 'class-starting-equipment-options':
    case 'monster-defined-forms':
      return undefined
    default: {
      const _exhaustive: never = input.contentKey
      return _exhaustive
    }
  }
}
