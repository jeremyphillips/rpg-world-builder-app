import {
  choiceOptionTitle,
  isGrantGroupsEligible,
  isPrimarySpellcastingAction,
  mergeCreatureTraitTemplateConfig,
  monsterActionAuthoring,
  resolveActionDisplayName,
  resolveAuthoredDisplayName,
  resolveAuthoredName,
  resolveAuthoredOverrideDisplayName,
  resolveCreatureTraitAssignmentDisplayName,
  resolveLabeledDefinitionDisplayName,
  resolveTraitDisplayName,
  subclassChoiceFeatureLabel,
  type ContentTrait,
} from '@rpg/contracts'

import type { ContentFormCtx } from '../lib/forms/registry/content-form-registry'
import type { MasterDetailItemNounTerm } from '../lib/master-detail/master-detail-item-noun'
import {
  MONSTER_USE_DEFAULT_NAME_LABEL,
  MONSTER_USE_FAMILY_NAME_LABEL,
} from '../monsters/lib/form/monster-identity-form-labels'
import { rowRecognizedPresetDetachable } from './content-row-detach.lib'
import {
  monsterEquipmentCatalog,
  monsterMagicPropertyProvider,
} from '../monsters/lib/form/monster-form-derivation'
import type { MonsterFormValues } from '../monsters/lib/form/monster-form-values'
import type { MonsterFormsDraft } from '../monsters/lib/creature-forms/monster-forms-form-values'
import type { MonsterActionDraftRow } from '../monsters/lib/actions/draft/monster-action-presets'
import { monsterActionRowDisplayTitles } from '../monsters/lib/actions/list/monster-action-row-display-titles'
import { presentActionReference } from '../monsters/lib/actions/references/monster-action-reference-presentation'
import type { MonsterActionSection } from '../monsters/lib/actions/references/monster-action-equipment-references'
import { formRowsToGrantGroups } from '../lib/forms/grants/grant-form-values'
import type { ContentRowIdentityBinding, ContentRowIdentityKey } from './content-row-identity.types'

export type ContentRowIdentityEnv = {
  monsterName?: string
  values?: MonsterFormValues
  ctx?: ContentFormCtx
  section?: MonsterActionSection
  className?: string
  /** Parent `forms` snapshot for defined-form caption facts. */
  monsterForms?: MonsterFormsDraft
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

function pilotFamilyDetachLabel(row: unknown): string | undefined {
  return rowRecognizedPresetDetachable(row) ? MONSTER_USE_FAMILY_NAME_LABEL : undefined
}

function monsterTraitBinding(
  row: unknown,
  env: {
    itemNoun: MasterDetailItemNounTerm
  },
): ContentRowIdentityBinding {
  void env.itemNoun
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
    : resolveAuthoredDisplayName(undefined)
  return {
    identity,
    editField: 'name',
    allowInitialEditOnAdd: true,
  }
}

function actionReferenceSourceTitles(env: {
  values: MonsterFormValues | undefined
  ctx: ContentFormCtx
  section?: MonsterActionSection
}): ReadonlyMap<string, string> {
  if (env.section !== 'reactions' && env.section !== 'legendaryActions') {
    return new Map()
  }
  return monsterActionRowDisplayTitles(
    (env.values?.actions ?? []) as MonsterActionDraftRow[],
    env.values,
    env.ctx,
    'actions',
  )
}

function monsterActionBinding(
  row: MonsterActionDraftRow,
  env: {
    values: MonsterFormValues | undefined
    ctx: ContentFormCtx
    section?: MonsterActionSection
    itemNoun: MasterDetailItemNounTerm
  },
): ContentRowIdentityBinding {
  void env.itemNoun
  if (!row?.id || typeof row.kind !== 'string') {
    return { identity: resolveAuthoredDisplayName(undefined), editField: null }
  }
  if (row.kind === 'spell' && isPrimarySpellcastingAction(row)) {
    const name = row.name?.trim() || 'Spellcasting'
    return {
      identity: resolveAuthoredName(name),
      editField: null,
    }
  }
  if (monsterActionAuthoring(row).name === 'authored') {
    const stored = row.name?.trim()
    if (row.kind === 'action-reference') {
      const presentation = presentActionReference({
        name: row.name,
        actionIds: row.actionIds,
        sourceTitles: actionReferenceSourceTitles(env),
      })
      if (stored) {
        return {
          identity: resolveAuthoredOverrideDisplayName(stored, presentation.fallbackTitle),
          editField: 'name',
          resetLabel: MONSTER_USE_DEFAULT_NAME_LABEL,
        }
      }
      const derivedTitle = presentation.title.trim()
      return {
        identity: derivedTitle
          ? resolveAuthoredName(derivedTitle)
          : resolveAuthoredDisplayName(undefined),
        editField: 'name',
        allowInitialEditOnAdd: true,
      }
    }
    return {
      identity: stored ? resolveAuthoredName(stored) : resolveAuthoredDisplayName(undefined),
      editField: 'name',
      allowInitialEditOnAdd: true,
    }
  }
  const identity = resolveActionDisplayName({
    action: row,
    equipment: env.values?.equipment,
    equipmentCatalog: monsterEquipmentCatalog(env.ctx),
    magicPropertyProvider: monsterMagicPropertyProvider(env.ctx),
    equipmentCatalogStatus: env.ctx.equipmentCatalogStatus ?? 'pending',
  })
  return {
    identity,
    editField: 'name',
    resetLabel: MONSTER_USE_DEFAULT_NAME_LABEL,
    detachLabel: pilotFamilyDetachLabel(row),
  }
}

function speciesTraitBinding(row: unknown): ContentRowIdentityBinding {
  if (!isRecord(row)) {
    return { identity: resolveAuthoredDisplayName(undefined), editField: null }
  }
  const kind = row.kind
  if (!kind || kind === 'custom') {
    const stored = typeof row.name === 'string' ? row.name.trim() : ''
    return {
      identity: stored ? resolveAuthoredName(stored) : resolveAuthoredDisplayName(undefined),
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
    identity: stored ? resolveAuthoredName(stored) : resolveAuthoredDisplayName(undefined),
    editField: kind === 'grant' ? 'nameOverride' : 'name',
  }
}

function classFeatureBinding(
  row: unknown,
  className: string | undefined,
  itemNoun: MasterDetailItemNounTerm,
): ContentRowIdentityBinding {
  void itemNoun
  if (!isRecord(row)) return { identity: resolveAuthoredDisplayName(undefined), editField: null }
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
    identity: stored ? resolveAuthoredName(stored) : resolveAuthoredDisplayName(undefined),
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
        itemNoun: input.itemNoun,
      })
    case 'monster-actions':
      return monsterActionBinding(input.row as MonsterActionDraftRow, {
        values: input.env.values,
        ctx: input.env.ctx!,
        section: input.env.section,
        itemNoun: input.itemNoun,
      })
    case 'species-traits':
      return speciesTraitBinding(input.row)
    case 'species-heritage-options': {
      const stored =
        isRecord(input.row) && typeof input.row.name === 'string' ? input.row.name.trim() : ''
      return {
        identity: stored ? resolveAuthoredName(stored) : resolveAuthoredDisplayName(undefined),
        editField: 'name',
      }
    }
    case 'class-features':
      return classFeatureBinding(input.row, input.env.className, input.itemNoun)
    case 'class-starting-equipment-options': {
      const label =
        isRecord(input.row) && typeof input.row.label === 'string' ? input.row.label.trim() : ''
      const id = isRecord(input.row) && typeof input.row.id === 'string' ? input.row.id : ''
      return {
        identity: label
          ? resolveAuthoredName(choiceOptionTitle({ id, label }))
          : resolveAuthoredDisplayName(undefined),
        editField: 'label',
      }
    }
    case 'monster-defined-forms': {
      const stored =
        isRecord(input.row) && typeof input.row.name === 'string' ? input.row.name.trim() : ''
      return {
        identity: stored ? resolveAuthoredName(stored) : resolveAuthoredDisplayName(undefined),
        editField: 'name',
      }
    }
    default: {
      const _exhaustive: never = input.contentKey
      return _exhaustive
    }
  }
}
