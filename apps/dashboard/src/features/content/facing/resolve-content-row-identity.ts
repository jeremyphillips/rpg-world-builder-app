import {
  choiceOptionTitle,
  contentRowUnnamedTitle,
  isGrantGroupsEligible,
  isPrimarySpellcastingAction,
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
import type { MasterDetailItemNounTerm } from '../lib/master-detail/master-detail-item-noun'
import {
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
import { monsterActionIncompleteDisplayTitles } from '../monsters/lib/actions/monster-action-incomplete-display-titles'
import { presentActionReference } from '../monsters/lib/actions/references/monster-action-reference-presentation'
import type { MonsterActionSection } from '../monsters/lib/actions/references/monster-action-equipment-references'
import { formRowsToGrantGroups } from '../lib/forms/grants/grant-form-values'
import type { ContentRowIdentityBinding, ContentRowIdentityKey } from './content-row-identity.types'
import {
  incompleteCustomTraitLabels,
  rowId,
  traitOrdinalLabel,
} from './incomplete-custom-trait-labels'

export type ContentRowIdentityEnv = {
  monsterName?: string
  values?: MonsterFormValues
  ctx?: ContentFormCtx
  section?: MonsterActionSection
  className?: string
  actionIncompleteTitles?: ReadonlyMap<string, string>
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

function pilotFamilyDetachLabel(row: unknown): string | undefined {
  return rowRecognizedPresetDetachable(row) ? MONSTER_USE_FAMILY_NAME_LABEL : undefined
}

function monsterTraitBinding(
  row: unknown,
  env: {
    rows: readonly unknown[]
    index: number
    itemNoun: MasterDetailItemNounTerm
    traitIncompleteLabels: ReadonlyMap<string, string>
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
        env.traitIncompleteLabels.get(rowId(row, env.index)) ??
          contentRowUnnamedTitle(env.itemNoun.label),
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
    incompleteTitles: ReadonlyMap<string, string>
  },
): ContentRowIdentityBinding {
  if (!row?.id || typeof row.kind !== 'string') {
    return { identity: incompleteIdentity(''), editField: null }
  }
  if (row.kind === 'spell' && isPrimarySpellcastingAction(row)) {
    const name = row.name?.trim() || 'Spellcasting'
    return {
      identity: resolveAuthoredName(name),
      editField: null,
    }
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
    if (stored && row.kind === 'action-reference') {
      const sourceTitles =
        env.section === 'reactions' || env.section === 'legendaryActions'
          ? monsterActionIncompleteDisplayTitles(
              (env.values?.actions ?? []) as MonsterActionDraftRow[],
              env.values,
              env.ctx,
              'actions',
            )
          : undefined
      const fallback = presentActionReference({
        actionIds: row.actionIds,
        sourceTitles,
      }).fallbackTitle
      return {
        identity: resolvedDisplayName({
          name: stored,
          defaultName: fallback,
          source: 'override',
          identityStatus: { status: 'resolved', basis: 'reference' },
        }),
        editField: 'name',
        resetLabel: MONSTER_USE_DEFAULT_NAME_LABEL,
      }
    }
    const display = stored
      ? resolveAuthoredName(stored)
      : incompleteIdentity(
          env.incompleteTitles.get(row.id) ?? contentRowUnnamedTitle(env.itemNoun.label),
        )
    return {
      identity: display,
      editField: 'name',
      allowInitialEditOnAdd: row.kind !== 'action-reference',
    }
  }
  return {
    identity,
    editField: 'name',
    resetLabel: MONSTER_USE_DEFAULT_NAME_LABEL,
    detachLabel: pilotFamilyDetachLabel(row),
  }
}

function speciesTraitBinding(
  row: unknown,
  index: number,
  itemNoun: MasterDetailItemNounTerm,
): ContentRowIdentityBinding {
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
      : incompleteIdentity(contentRowUnnamedTitle(itemNoun.label)),
    editField: kind === 'grant' ? 'nameOverride' : 'name',
  }
}

function classFeatureBinding(
  row: unknown,
  className: string | undefined,
  itemNoun: MasterDetailItemNounTerm,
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
    identity: stored
      ? resolveAuthoredName(stored)
      : incompleteIdentity(contentRowUnnamedTitle(itemNoun.label)),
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
        rows: input.rows,
        index: input.index,
        itemNoun: input.itemNoun,
        traitIncompleteLabels: incompleteCustomTraitLabels(input.rows),
      })
    case 'monster-actions': {
      const incompleteTitles =
        input.env.actionIncompleteTitles ??
        monsterActionIncompleteDisplayTitles(
          input.rows as MonsterActionDraftRow[],
          input.env.values,
          input.env.ctx!,
          input.env.section,
        )
      return monsterActionBinding(input.row as MonsterActionDraftRow, {
        values: input.env.values,
        ctx: input.env.ctx!,
        section: input.env.section,
        itemNoun: input.itemNoun,
        incompleteTitles,
      })
    }
    case 'species-traits':
      return speciesTraitBinding(input.row, input.index, input.itemNoun)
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
      return classFeatureBinding(input.row, input.env.className, input.itemNoun)
    case 'class-starting-equipment-options': {
      const label =
        isRecord(input.row) && typeof input.row.label === 'string' ? input.row.label.trim() : ''
      const id = isRecord(input.row) && typeof input.row.id === 'string' ? input.row.id : ''
      return {
        identity: label
          ? resolveAuthoredName(choiceOptionTitle({ id, label }))
          : incompleteIdentity(contentRowUnnamedTitle(input.itemNoun.label)),
        editField: 'label',
      }
    }
    case 'monster-defined-forms': {
      const stored =
        isRecord(input.row) && typeof input.row.name === 'string' ? input.row.name.trim() : ''
      return {
        identity: stored
          ? resolveAuthoredName(stored)
          : incompleteIdentity(contentRowUnnamedTitle(input.itemNoun.label)),
        editField: 'name',
      }
    }
    default: {
      const _exhaustive: never = input.contentKey
      return _exhaustive
    }
  }
}
