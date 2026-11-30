import {
  isGrantGroupsEligible,
  mergeCreatureTraitTemplateConfig,
  monsterActionAuthoring,
  resolvedDisplayName,
  resolveActionDisplayName,
  resolveAuthoredName,
  resolveCreatureTraitAssignmentDisplayName,
  resolveLabeledDefinitionDisplayName,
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
import type { MonsterFormValues } from '../monsters/lib/monster-form-values'
import type { MonsterActionDraftRow } from '../monsters/lib/actions/monster-action-presets'
import type { MonsterActionSection } from '../monsters/lib/actions/references/monster-action-equipment-references'
import {
  monsterCustomTraitFallbacks,
  rowId,
  traitOrdinalLabel,
} from '../monsters/lib/traits/monster-trait-editor-title'
// traitOrdinalLabel shared for species + monster incomplete rows
import { formRowsToGrantGroups } from '../lib/forms/grants/grant-form-values'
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

function isTemplateRow(row: unknown): row is Record<string, unknown> & { templateId: string } {
  return isRecord(row) && typeof row.templateId === 'string'
}

function isPresetRow(row: unknown): row is Record<string, unknown> & { definitionId: string } {
  return (
    isRecord(row) && typeof row.definitionId === 'string' && !(typeof row.templateId === 'string')
  )
}

function incompleteIdentity(label: string): ResolvedDisplayName {
  return resolvedDisplayName({
    name: label,
    source: 'incomplete',
    identityStatus: { status: 'incomplete' },
  })
}

function authoredOrdinalName(ordinal: number, itemNoun: MasterDetailItemNounTerm): string {
  const singular = itemNoun.sentence?.singular ?? 'Item'
  return masterDetailUnnamedItemTitle(itemNoun).replace(/^New /, `${singular} ${ordinal} `)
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
    const identity = resolveCreatureTraitAssignmentDisplayName(row as never)
    return {
      identity,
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
  const identity = storedName
    ? resolveAuthoredName(storedName)
    : incompleteIdentity(
        monsterCustomTraitFallbacks(env.rows, env.monsterName).get(rowId(row, env.index)) ??
          traitOrdinalLabel(env.index + 1),
      )
  return {
    identity,
    editField: 'name',
    allowInitialEditOnAdd: true,
  }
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
    return { identity: incompleteIdentity(''), editField: null }
  }
  const identity = resolveActionDisplayName({
    action: row,
    equipment: env.values?.equipment,
    equipmentCatalog: monsterEquipmentCatalog(env.ctx),
    magicPropertyProvider: monsterMagicPropertyProvider(env.ctx),
    equipmentCatalogStatus: env.ctx.equipmentCatalogStatus ?? 'pending',
  })
  if (monsterActionAuthoring(row).name === 'authored') {
    const stored = row.name?.trim()
    const display = stored
      ? resolveAuthoredName(stored)
      : incompleteIdentity(authoredOrdinalName(env.index + 1, env.itemNoun))
    return {
      identity: display,
      editField: 'name',
      allowInitialEditOnAdd: row.kind !== 'action-reference',
      ...(stored && row.kind === 'action-reference'
        ? { resetLabel: MONSTER_USE_DEFAULT_NAME_LABEL }
        : {}),
    }
  }
  return {
    identity,
    editField: 'name',
    resetLabel: MONSTER_USE_DEFAULT_NAME_LABEL,
    detachLabel: pilotFamilyDetachLabel(row),
  }
}

function speciesTraitBinding(row: unknown, index: number): ContentRowIdentityBinding {
  if (!isRecord(row)) {
    return { identity: incompleteIdentity(''), editField: null }
  }
  const kind = row.kind
  if (!kind || kind === 'custom') {
    const stored = typeof row.name === 'string' ? row.name.trim() : ''
    return {
      identity: stored
        ? resolveAuthoredName(stored)
        : incompleteIdentity(traitOrdinalLabel(index + 1)),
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
  if (kind === 'grant' && Array.isArray(row.grants)) {
    const grantGroups = formRowsToGrantGroups(row.grants)
    if (isGrantGroupsEligible(grantGroups)) {
      const trait = {
        kind: 'grant' as const,
        id: typeof row.id === 'string' ? row.id : 'row',
        grantGroups,
        nameOverride: typeof row.nameOverride === 'string' ? row.nameOverride : undefined,
      } satisfies ContentTrait
      const override = trait.nameOverride?.trim()
      return {
        identity: resolveTraitDisplayName(trait),
        editField: 'nameOverride',
        ...(override ? { resetLabel: MONSTER_USE_DEFAULT_NAME_LABEL } : {}),
      }
    }
  }
  const stored = typeof row.name === 'string' ? row.name.trim() : ''
  return {
    identity: stored
      ? resolveAuthoredName(stored)
      : incompleteIdentity(traitOrdinalLabel(index + 1)),
    editField: kind === 'grant' ? 'nameOverride' : 'name',
  }
}

function classFeatureBinding(
  row: unknown,
  className: string | undefined,
): ContentRowIdentityBinding {
  if (!isRecord(row)) return { identity: incompleteIdentity(''), editField: null }
  if (row.kind === 'subclass-choice') {
    return {
      identity: resolveLabeledDefinitionDisplayName(
        subclassChoiceFeatureLabel(className ?? 'Class'),
      ),
      editField: null,
    }
  }
  const stored = typeof row.name === 'string' ? row.name.trim() : ''
  return {
    identity: stored ? resolveAuthoredName(stored) : incompleteIdentity(''),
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
          ? resolveAuthoredName(stored)
          : incompleteIdentity(traitOrdinalLabel(input.index + 1)),
        editField: 'name',
      }
    }
    case 'class-features':
      return classFeatureBinding(input.row, input.env.className)
    case 'monster-defined-forms': {
      const stored =
        isRecord(input.row) && typeof input.row.name === 'string' ? input.row.name.trim() : ''
      return {
        identity: stored
          ? resolveAuthoredName(stored)
          : incompleteIdentity(MONSTER_DEFINED_FORM_DISPLAY_FALLBACK),
        editField: 'name',
      }
    }
    default: {
      const _exhaustive: never = input.contentKey
      return _exhaustive
    }
  }
}
