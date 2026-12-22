import type { OverlayChangeSetIdentityContext } from '@rpg/contracts'
import { projectContentRowDisplayTitle, resolvedDisplayName } from '@rpg/contracts'

import { resolveMasterDetailRowTitle } from '../master-detail/metadata/master-detail-row-title'
import type { MasterDetailItemNounTerm } from '../master-detail/master-detail-item-noun'
import type { ContentFormCtx } from '../forms/registry/content-form-registry'
import { createClassFeatureRowTitleConfig } from '../../classes/lib/class-feature-row-title'
import { CLASS_FEATURE_MASTER_DETAIL_ITEM_NOUN } from '../../classes/lib/class-feature-form-labels'
import { createMonsterActionRowTitleConfig } from '../../monsters/lib/actions/list/monster-action-row-title'
import { MONSTER_ACTION_ITEM_NOUN } from '../../monsters/lib/master-detail/monster-master-detail-labels'
import { resolveMonsterTraitRowTitleConfig } from '../../monsters/lib/traits/monster-trait-row-title'
import { MONSTER_TRAIT_ITEM_NOUN } from '../../monsters/lib/traits/monster-trait-form-fields'
import type { MonsterFormValues } from '../../monsters/lib/form/monster-form-values'
import type { MonsterActionSection } from '../../monsters/lib/actions/references/monster-action-equipment-references'
import type {
  ContentFormCustomizationConfig,
  CustomizationRowTitleSide,
} from './customization.types'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function genericAuthoredRowTitle(row: unknown): string | undefined {
  if (!isRecord(row)) return undefined
  for (const key of ['name', 'title', 'label']) {
    const value = row[key]
    if (typeof value === 'string' && value.trim().length > 0) return value.trim()
  }
  return undefined
}

function rowsForCollectionSide(
  identityContext: OverlayChangeSetIdentityContext | undefined,
  collectionPath: string,
  side: CustomizationRowTitleSide,
): readonly unknown[] {
  const collection = identityContext?.collections[collectionPath]
  if (!collection) return []
  return Object.entries(collection.rows)
    .map(([rowId, entry]) => {
      const row = side === 'seed' ? entry.seed : entry.campaign
      if (!row) return undefined
      return { ...row, id: row.id ?? rowId }
    })
    .filter((row): row is NonNullable<typeof row> => row !== undefined)
}

function rowForSide(
  identityContext: OverlayChangeSetIdentityContext | undefined,
  collectionPath: string,
  rowId: string,
  side: CustomizationRowTitleSide,
): unknown {
  const entry = identityContext?.collections[collectionPath]?.rows[rowId]
  if (!entry) return undefined
  return side === 'seed' ? entry.seed : entry.campaign
}

function monsterActionSectionForPath(collectionPath: string): MonsterActionSection | undefined {
  if (collectionPath === 'actions') return 'actions'
  if (collectionPath === 'reactions') return 'reactions'
  if (collectionPath === 'legendaryActions') return 'legendaryActions'
  return undefined
}

function buildMonsterFormValuesForIdentity(
  identityContext: OverlayChangeSetIdentityContext | undefined,
  side: CustomizationRowTitleSide,
): MonsterFormValues | undefined {
  const entityName =
    side === 'seed' ? identityContext?.seedEntityName : identityContext?.campaignEntityName
  if (!entityName) return undefined
  const equipment =
    side === 'seed' ? identityContext?.seedEquipment : identityContext?.campaignEquipment
  return {
    name: entityName,
    equipment: equipment as MonsterFormValues['equipment'],
    actions: rowsForCollectionSide(
      identityContext,
      'actions',
      side,
    ) as MonsterFormValues['actions'],
    reactions: rowsForCollectionSide(
      identityContext,
      'reactions',
      side,
    ) as MonsterFormValues['reactions'],
    legendaryActions: rowsForCollectionSide(
      identityContext,
      'legendaryActions',
      side,
    ) as unknown as MonsterFormValues['legendaryActions'],
  } as MonsterFormValues
}

function resolveBuiltinRowTitle(input: {
  collectionPath: string
  row: unknown
  rowIndex: number
  siblingRows: readonly unknown[]
  ctx: ContentFormCtx
  side: CustomizationRowTitleSide
  identityContext?: OverlayChangeSetIdentityContext
  itemNoun?: MasterDetailItemNounTerm
}): string | undefined {
  const section = monsterActionSectionForPath(input.collectionPath)
  if (section) {
    const values = buildMonsterFormValuesForIdentity(input.identityContext, input.side)
    const config = createMonsterActionRowTitleConfig({
      section,
      values,
      ctx: input.ctx,
    })
    return resolveMasterDetailRowTitle(config, {
      row: input.row,
      rows: input.siblingRows,
      index: input.rowIndex,
      fieldId:
        isRecord(input.row) && typeof input.row.id === 'string'
          ? input.row.id
          : `row-${input.rowIndex}`,
      lastAddedFieldId: null,
      itemNoun: MONSTER_ACTION_ITEM_NOUN,
      rowReady: true,
    }).displayTitle
  }

  if (input.collectionPath === 'traits') {
    const config = resolveMonsterTraitRowTitleConfig(
      typeof input.identityContext?.seedEntityName === 'string'
        ? input.identityContext.seedEntityName
        : 'Creature',
    )
    return resolveMasterDetailRowTitle(config, {
      row: input.row,
      rows: input.siblingRows,
      index: input.rowIndex,
      fieldId:
        isRecord(input.row) && typeof input.row.id === 'string'
          ? input.row.id
          : `row-${input.rowIndex}`,
      lastAddedFieldId: null,
      itemNoun: MONSTER_TRAIT_ITEM_NOUN,
      rowReady: true,
    }).displayTitle
  }

  if (input.collectionPath === 'features') {
    const className =
      input.identityContext?.campaignEntityName ?? input.identityContext?.seedEntityName ?? 'Class'
    const config = createClassFeatureRowTitleConfig(className)
    return resolveMasterDetailRowTitle(config, {
      row: input.row,
      rows: input.siblingRows,
      index: input.rowIndex,
      fieldId:
        isRecord(input.row) && typeof input.row.id === 'string'
          ? input.row.id
          : `row-${input.rowIndex}`,
      lastAddedFieldId: null,
      itemNoun: CLASS_FEATURE_MASTER_DETAIL_ITEM_NOUN,
      rowReady: true,
    }).displayTitle
  }

  if (input.itemNoun) {
    const title = genericAuthoredRowTitle(input.row)
    if (title) {
      return projectContentRowDisplayTitle({
        identity: resolvedDisplayName({ source: 'authored', name: title }),
        itemNoun: input.itemNoun.label,
      })
    }
  }

  return genericAuthoredRowTitle(input.row)
}

export function resolveCustomizationRowTitle(input: {
  collectionPath: string
  rowId: string
  kind: 'changed' | 'added' | 'removed'
  side?: CustomizationRowTitleSide
  identityContext?: OverlayChangeSetIdentityContext
  ctx: ContentFormCtx
  customization?: ContentFormCustomizationConfig
  collectionLabel: string
}): string | undefined {
  const preferredSide: CustomizationRowTitleSide =
    input.side ??
    (input.kind === 'removed' ? 'seed' : input.kind === 'added' ? 'campaign' : 'campaign')

  const row = rowForSide(input.identityContext, input.collectionPath, input.rowId, preferredSide)
  if (!row) return undefined

  const siblingRows = rowsForCollectionSide(
    input.identityContext,
    input.collectionPath,
    preferredSide,
  )
  const rowIndex = siblingRows.findIndex(
    (candidate) => isRecord(candidate) && candidate.id === input.rowId,
  )

  const custom = input.customization?.resolveRowTitle?.({
    collectionPath: input.collectionPath,
    row,
    rowId: input.rowId,
    siblingRows,
    rowIndex: rowIndex >= 0 ? rowIndex : 0,
    ctx: input.ctx,
    side: preferredSide,
    identityContext: input.identityContext,
    collectionLabel: input.collectionLabel,
  })
  if (custom) return custom

  return resolveBuiltinRowTitle({
    collectionPath: input.collectionPath,
    row,
    rowIndex: rowIndex >= 0 ? rowIndex : 0,
    siblingRows,
    ctx: input.ctx,
    side: preferredSide,
    identityContext: input.identityContext,
  })
}

export function resolveCustomizationRowTitleForOrder(input: {
  collectionPath: string
  rowId: string
  side: CustomizationRowTitleSide
  identityContext?: OverlayChangeSetIdentityContext
  ctx: ContentFormCtx
  customization?: ContentFormCustomizationConfig
  collectionLabel: string
}): string | undefined {
  return resolveCustomizationRowTitle({
    collectionPath: input.collectionPath,
    rowId: input.rowId,
    kind: 'changed',
    side: input.side,
    identityContext: input.identityContext,
    ctx: input.ctx,
    customization: input.customization,
    collectionLabel: input.collectionLabel,
  })
}
