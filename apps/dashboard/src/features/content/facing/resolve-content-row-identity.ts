import {
  getMonsterActionKindLabel,
  isPrimarySpellcastingAction,
  mergeCreatureTraitTemplateConfig,
  monsterActionAuthoring,
  MONSTER_SPELLCASTING_ACTION_NAME,
  resolveActionDisplayName,
  resolveMonsterPresetTraitDisplayName,
  resolveTraitDisplayName,
  subclassChoiceFeatureLabel,
  type ContentTrait,
  type ResolvedDisplayName,
} from '@rpg/contracts'

import type { ContentFormCtx } from '../lib/forms/registry/content-form-registry'
import { masterDetailUnnamedItemTitle } from '../lib/master-detail/master-detail-constants'
import type { MasterDetailItemNounTerm } from '../lib/master-detail/master-detail-item-noun'
import {
  MONSTER_DEFINED_FORM_DISPLAY_FALLBACK,
  MONSTER_USE_DEFAULT_NAME_LABEL,
  MONSTER_USE_FAMILY_NAME_LABEL,
} from '../monsters/lib/monster-form-labels'
import { rowRecognizedPresetDetachable } from './content-row-detach.lib'
import {
  monsterEquipmentCatalog,
  monsterMagicPropertyProvider,
} from '../monsters/lib/monster-form-derivation'
import { presentActionReference } from '../monsters/lib/actions/references/monster-action-reference-presentation'
import type { MonsterFormValues } from '../monsters/lib/monster-form-values'
import type { MonsterActionDraftRow } from '../monsters/lib/actions/monster-action-presets'
import type { MonsterActionSection } from '../monsters/lib/actions/references/monster-action-equipment-references'
import {
  monsterCustomTraitFallbacks,
  rowId,
  traitOrdinalLabel,
} from '../monsters/lib/traits/monster-trait-editor-title'
// traitOrdinalLabel shared for species + monster incomplete rows
import { traitItemTitle } from '../species/lib/species-trait-form-fields'
import type { ContentRowIdentityBinding, ContentRowIdentityKey } from './content-row-identity.types'

export type ContentRowIdentityEnv = {
  monsterName?: string
  values?: MonsterFormValues
  ctx?: ContentFormCtx
  section?: MonsterActionSection
  className?: string
}

function isRecord(row: unknown): row is Record<string, unknown> {
  return typeof row === 'object' && row !== null
}

function isTemplateRow(row: unknown): row is { templateId: string } {
  return isRecord(row) && typeof row.templateId === 'string'
}

function isPresetRow(row: unknown): row is { definitionId: string } {
  return isRecord(row) && typeof row.definitionId === 'string' && !isTemplateRow(row)
}

function authoredOrdinalName(ordinal: number, itemNoun: MasterDetailItemNounTerm): string {
  return masterDetailUnnamedItemTitle(itemNoun).replace(
    /^New /,
    `${itemNoun.sentence.singular} ${ordinal} `,
  )
}

function pilotFamilyDetachLabel(row: unknown): string | undefined {
  return rowRecognizedPresetDetachable(row) ? MONSTER_USE_FAMILY_NAME_LABEL : undefined
}

function monsterTraitBinding(
  row: unknown,
  env: {
    monsterName: string
    rows: readonly unknown[]
    index: number
    itemNoun: MasterDetailItemNounTerm
  },
): ContentRowIdentityBinding {
  if (isPresetRow(row)) {
    const identity = resolveMonsterPresetTraitDisplayName(row as never)
    const override = typeof row.nameOverride === 'string' ? row.nameOverride.trim() : ''
    const display =
      override && override !== identity.name
        ? ({ name: override, source: 'override' as const } satisfies ResolvedDisplayName)
        : identity
    return {
      identity: display,
      editField: 'nameOverride',
      resetLabel: MONSTER_USE_DEFAULT_NAME_LABEL,
    }
  }
  if (isTemplateRow(row)) {
    const trait = {
      kind: 'template' as const,
      id: typeof row.id === 'string' ? row.id : 'row',
      templateId: row.templateId,
      familyId: typeof row.familyId === 'string' ? row.familyId : undefined,
      recognizedPresetId:
        typeof row.recognizedPresetId === 'string' ? row.recognizedPresetId : undefined,
      config: mergeCreatureTraitTemplateConfig(
        row.templateId,
        'config' in row ? row.config : undefined,
      ),
      nameOverride: typeof row.nameOverride === 'string' ? row.nameOverride : undefined,
    } satisfies ContentTrait
    return {
      identity: resolveTraitDisplayName(trait),
      editField: 'nameOverride',
      resetLabel: MONSTER_USE_DEFAULT_NAME_LABEL,
      detachLabel: pilotFamilyDetachLabel(row),
    }
  }
  const storedName = isRecord(row) && typeof row.name === 'string' ? row.name.trim() : ''
  const identity: ResolvedDisplayName = storedName
    ? { name: storedName, source: 'authored' }
    : {
        name:
          monsterCustomTraitFallbacks(env.rows, env.monsterName).get(rowId(row, env.index)) ??
          traitOrdinalLabel(env.index + 1),
        source: 'incomplete',
      }
  return {
    identity,
    editField: 'name',
    allowInitialEditOnAdd: true,
  }
}

function referenceSourceTitlesForRow(env: {
  values: MonsterFormValues | undefined
  ctx: ContentFormCtx
  section?: MonsterActionSection
}): ReadonlyMap<string, string> {
  const titles = new Map<string, string>()
  if (env.section !== 'reactions' && env.section !== 'legendaryActions') return titles
  for (const action of (env.values?.actions ?? []) as MonsterActionDraftRow[]) {
    if (!action?.id) continue
    const label = resolveActionDisplayName({
      action,
      equipment: env.values?.equipment,
      equipmentCatalog: monsterEquipmentCatalog(env.ctx),
      magicPropertyProvider: monsterMagicPropertyProvider(env.ctx),
      equipmentCatalogStatus: env.ctx.equipmentCatalogStatus ?? 'pending',
    }).name
    if (label) titles.set(action.id, label)
  }
  return titles
}

function monsterActionBinding(
  row: MonsterActionDraftRow,
  env: {
    values: MonsterFormValues | undefined
    ctx: ContentFormCtx
    section?: MonsterActionSection
    itemNoun: MasterDetailItemNounTerm
    index: number
  },
): ContentRowIdentityBinding {
  if (!row?.id || typeof row.kind !== 'string') {
    return { identity: { name: '', source: 'incomplete' }, editField: null }
  }
  if (row.kind === 'action-reference') {
    const stored = row.name?.trim()
    const presentation = presentActionReference({
      name: row.name,
      actionIds: row.actionIds ?? [],
      sourceTitles: referenceSourceTitlesForRow(env),
    })
    if (stored) {
      return {
        identity: { name: stored, source: 'authored' },
        editField: 'name',
        derivedIdentity: { name: presentation.fallbackTitle, source: 'definition' },
        resetLabel: MONSTER_USE_DEFAULT_NAME_LABEL,
      }
    }
    return {
      identity: { name: presentation.fallbackTitle, source: 'definition' },
      editField: 'name',
      allowInitialEditOnAdd: false,
    }
  }
  if (isPrimarySpellcastingAction(row)) {
    return {
      identity: { name: MONSTER_SPELLCASTING_ACTION_NAME, source: 'definition' },
      editField: null,
    }
  }
  if (row.kind === 'multiattack') {
    const canonical = getMonsterActionKindLabel('multiattack')
    const stored = row.name?.trim()
    if (stored && stored !== canonical) {
      return {
        identity: { name: stored, source: 'override' },
        editField: 'name',
        resetLabel: MONSTER_USE_DEFAULT_NAME_LABEL,
      }
    }
    return {
      identity: { name: canonical, source: 'definition' },
      editField: null,
    }
  }
  const storedNameEarly = row.name?.trim()
  const actionForDerived = storedNameEarly
    ? ({ ...row, name: undefined } as MonsterActionDraftRow)
    : row
  const identity = resolveActionDisplayName({
    action: actionForDerived,
    equipment: env.values?.equipment,
    equipmentCatalog: monsterEquipmentCatalog(env.ctx),
    magicPropertyProvider: monsterMagicPropertyProvider(env.ctx),
    equipmentCatalogStatus: env.ctx.equipmentCatalogStatus ?? 'pending',
  })
  if (monsterActionAuthoring(row).name === 'authored') {
    const stored = row.name?.trim()
    const display: ResolvedDisplayName = stored
      ? { name: stored, source: 'authored' }
      : {
          name: authoredOrdinalName(env.index + 1, env.itemNoun),
          source: 'incomplete',
        }
    return {
      identity: display,
      editField: 'name',
      allowInitialEditOnAdd: row.kind !== 'action-reference',
      ...(stored && row.kind === 'action-reference'
        ? { resetLabel: MONSTER_USE_DEFAULT_NAME_LABEL }
        : {}),
    }
  }
  const stored = storedNameEarly
  const display: ResolvedDisplayName = stored ? { name: stored, source: 'override' } : identity
  return {
    identity: display,
    derivedIdentity: identity,
    editField: 'name',
    resetLabel: MONSTER_USE_DEFAULT_NAME_LABEL,
    detachLabel: pilotFamilyDetachLabel(row),
  }
}

function speciesTraitBinding(row: unknown, index: number): ContentRowIdentityBinding {
  if (!isRecord(row)) {
    return { identity: { name: '', source: 'incomplete' }, editField: null }
  }
  const kind = row.kind
  if (!kind || kind === 'custom') {
    const stored = typeof row.name === 'string' ? row.name.trim() : ''
    return {
      identity: stored
        ? { name: stored, source: 'authored' }
        : { name: traitOrdinalLabel(index + 1), source: 'incomplete' },
      editField: 'name',
    }
  }
  if (kind === 'template' && typeof row.templateId === 'string') {
    const trait = {
      kind: 'template' as const,
      id: typeof row.id === 'string' ? row.id : 'row',
      templateId: row.templateId,
      familyId: typeof row.familyId === 'string' ? row.familyId : undefined,
      recognizedPresetId:
        typeof row.recognizedPresetId === 'string' ? row.recognizedPresetId : undefined,
      config: mergeCreatureTraitTemplateConfig(
        row.templateId,
        'config' in row ? row.config : undefined,
      ),
      nameOverride: typeof row.nameOverride === 'string' ? row.nameOverride : undefined,
    } satisfies ContentTrait
    const hasFamily = isRecord(row) && typeof row.familyId === 'string'
    return {
      identity: resolveTraitDisplayName(trait),
      editField: hasFamily ? 'nameOverride' : null,
      resetLabel: hasFamily ? MONSTER_USE_DEFAULT_NAME_LABEL : undefined,
      detachLabel: pilotFamilyDetachLabel(row),
    }
  }
  const override = typeof row.nameOverride === 'string' ? row.nameOverride.trim() : ''
  const derived = traitItemTitle(row, index)
  return {
    identity: override
      ? { name: override, source: 'override' }
      : { name: derived, source: 'definition' },
    editField: 'nameOverride',
  }
}

function classFeatureBinding(
  row: unknown,
  className: string | undefined,
): ContentRowIdentityBinding {
  if (!isRecord(row)) return { identity: { name: '', source: 'incomplete' }, editField: null }
  if (row.kind === 'subclass-choice') {
    return {
      identity: {
        name: subclassChoiceFeatureLabel(className ?? 'Class'),
        source: 'definition',
      },
      editField: null,
    }
  }
  const stored = typeof row.name === 'string' ? row.name.trim() : ''
  return {
    identity: stored ? { name: stored, source: 'authored' } : { name: '', source: 'incomplete' },
    editField: 'name',
  }
}

export function resolveContentRowIdentity(input: {
  contentKey: ContentRowIdentityKey
  row: unknown
  index: number
  rows: readonly unknown[]
  itemNoun: MasterDetailItemNounTerm
  env: ContentRowIdentityEnv
}): ContentRowIdentityBinding {
  switch (input.contentKey) {
    case 'monster-traits':
      return monsterTraitBinding(input.row, {
        monsterName: input.env.monsterName ?? '',
        rows: input.rows,
        index: input.index,
        itemNoun: input.itemNoun,
      })
    case 'monster-actions':
      return monsterActionBinding(input.row as MonsterActionDraftRow, {
        values: input.env.values,
        ctx: input.env.ctx!,
        section: input.env.section,
        itemNoun: input.itemNoun,
        index: input.index,
      })
    case 'species-traits':
      return speciesTraitBinding(input.row, input.index)
    case 'species-heritage-options': {
      const stored =
        isRecord(input.row) && typeof input.row.name === 'string' ? input.row.name.trim() : ''
      return {
        identity: stored
          ? { name: stored, source: 'authored' }
          : { name: traitOrdinalLabel(input.index + 1), source: 'incomplete' },
        editField: 'name',
      }
    }
    case 'class-features':
      return classFeatureBinding(input.row, input.env.className)
    case 'monster-defined-forms':
      return {
        identity: {
          name:
            isRecord(input.row) && typeof input.row.name === 'string' && input.row.name.trim()
              ? input.row.name.trim()
              : MONSTER_DEFINED_FORM_DISPLAY_FALLBACK,
          source:
            isRecord(input.row) && typeof input.row.name === 'string' && input.row.name.trim()
              ? 'authored'
              : 'incomplete',
        },
        editField: 'name',
      }
    default: {
      const _exhaustive: never = input.contentKey
      return _exhaustive
    }
  }
}
