import {
  buildMonsterAuthoringSaveDcContext,
  formatMonsterStatBlockSubject,
  type MonsterActionSectionBody,
  mergeCreatureTraitTemplateConfig,
  parseMonsterPresetTraitDraftForFormat,
  parseMonsterPresetTraitForFormat,
  resolveMonsterPresetTraitFacing,
  resolveTraitFacing,
  type ContentTrait,
  type FacingResolution,
  type Monster,
  type TraitFacingHost,
  type GrantRulesProseContext,
} from '@rpg/contracts'

import { adaptMonsterTraitDraftRow } from '../../adapters/monster-trait-draft.adapter'

import {
  movementAlternativeRecordToForm,
  movementRecordToRows,
} from '../../../lib/forms/fields/content-movement-form-fields'
import type { MonsterFormValues } from '../../../monsters/lib/form/monster-form-values'
import { monsterMovementDefinitionFromForm } from '../../../monsters/lib/statistics/monster-movement-definition'
import type { TraitRowForm } from '../../../species/lib/species-trait-form-schema'
import { traitFromFormRow } from '../../../species/lib/species-trait-form-values'

function speciesTraitFacingHost(context: GrantRulesProseContext = {}): TraitFacingHost {
  return {
    host: 'species',
    spellCatalog: context.spellCatalog,
    equipmentReferences: context.equipmentReferences,
    resolveSkillName: context.resolveSkillName,
  }
}

type MonsterTraitFacingSaveDcSlice = {
  abilityScores?: MonsterFormValues['abilityScores']
  challengeRating?: MonsterFormValues['challengeRating']
  actions?: MonsterActionSectionBody['actions']
  bonusActions?: MonsterActionSectionBody['bonusActions']
  reactions?: MonsterActionSectionBody['reactions']
  legendaryActions?: MonsterActionSectionBody['legendaryActions']
}

export type MonsterTraitFacingValues = Pick<
  MonsterFormValues,
  'name' | 'lair' | 'forms' | 'movement' | 'movementAlternative'
> &
  MonsterTraitFacingSaveDcSlice

/** Monster body fields required for trait facing and save DC context. */
export function monsterTraitFacingValuesFromMonster(monster: Monster): MonsterTraitFacingValues {
  return {
    name: monster.name,
    lair: monster.lair,
    forms: monster.forms,
    movement: movementRecordToRows(monster.movement),
    movementAlternative: monster.movementAlternative
      ? movementAlternativeRecordToForm(monster.movementAlternative)
      : undefined,
    abilityScores: monster.abilityScores,
    challengeRating: monster.challengeRating,
    actions: monster.actions,
    bonusActions: monster.bonusActions,
    reactions: monster.reactions,
    legendaryActions: monster.legendaryActions,
  }
}

export function monsterTraitFacingHost(input: {
  monster: MonsterTraitFacingValues
}): TraitFacingHost {
  return {
    host: 'monster',
    subject: formatMonsterStatBlockSubject(input.monster.name),
    lairEnabled: input.monster.lair?.enabled === true,
    saveDcContext: buildMonsterAuthoringSaveDcContext(input.monster),
  }
}

export function resolveTraitPersistedFacing(
  trait: ContentTrait,
  host: TraitFacingHost = speciesTraitFacingHost(),
): FacingResolution {
  return resolveTraitFacing(trait, host)
}

function resolveMonsterSaveTraitDraftFacing(input: {
  row: {
    id: string
    name?: string
    resolution?: unknown
    details?: string
  }
  monster: MonsterTraitFacingValues
}): FacingResolution {
  const trait = {
    kind: 'save' as const,
    id: input.row.id,
    name: input.row.name ?? '',
    resolution: input.row.resolution,
    details: input.row.details,
  } as ContentTrait
  return resolveTraitFacing(trait, monsterTraitFacingHost(input))
}

export function resolveSpeciesTraitDraftFacing(
  row: TraitRowForm,
  context?: GrantRulesProseContext,
): FacingResolution {
  if (row.kind === 'custom' && !row.grantGroups?.some((group) => group.grants.length)) {
    return { status: 'inapplicable' }
  }
  if (row.kind === 'save') {
    try {
      const trait = traitFromFormRow({ ...row, id: row.id ?? 'preview', name: row.name ?? '' })
      return resolveTraitPersistedFacing(trait, speciesTraitFacingHost(context))
    } catch {
      return { status: 'invalid', reason: { code: 'unresolvable-record' } }
    }
  }
  try {
    const trait = traitFromFormRow(row as never)
    return resolveTraitPersistedFacing(trait, speciesTraitFacingHost(context))
  } catch {
    return { status: 'invalid', reason: { code: 'unresolvable-record' } }
  }
}

function resolveMonsterTemplateTraitDraftFacing(input: {
  row: {
    id: string
    templateId?: string
    config?: unknown
    details?: string
    familyId?: string
    recognizedPresetId?: string
    nameOverride?: string
  }
  monster: MonsterTraitFacingValues
}): FacingResolution {
  const templateId = input.row.templateId === undefined ? '' : input.row.templateId
  const trait = {
    kind: 'template' as const,
    id: input.row.id,
    templateId,
    familyId: input.row.familyId,
    recognizedPresetId: input.row.recognizedPresetId,
    nameOverride: input.row.nameOverride,
    config: mergeCreatureTraitTemplateConfig(templateId, input.row.config),
    details: input.row.details,
  } satisfies ContentTrait
  return resolveTraitFacing(trait, monsterTraitFacingHost(input))
}

function resolveMonsterPresetTraitDraftFacing(input: {
  row: Record<string, unknown>
  monster: MonsterTraitFacingValues
}): FacingResolution {
  const id = typeof input.row.id === 'string' ? input.row.id : 'preview'
  const traitRecord = { ...input.row, id } as never
  const presetTrait =
    parseMonsterPresetTraitForFormat(traitRecord) ??
    parseMonsterPresetTraitDraftForFormat(traitRecord)
  if (!presetTrait) {
    return { status: 'invalid', reason: { code: 'unresolvable-record' } }
  }
  const subject = formatMonsterStatBlockSubject(input.monster.name)
  const movement = monsterMovementDefinitionFromForm(
    input.monster.movement,
    input.monster.movementAlternative,
  )
  const onlyInFormIds = Array.isArray(input.row.onlyInFormIds)
    ? input.row.onlyInFormIds.filter((entry): entry is string => typeof entry === 'string')
    : undefined
  return resolveMonsterPresetTraitFacing({
    subject,
    trait: presetTrait,
    movement,
    host: monsterTraitFacingHost(input),
    presentation: {
      onlyInFormIds,
      limitedUse: input.row.limitedUse,
      forms: input.monster.forms,
      creatureName: input.monster.name,
    },
  })
}

export function resolveMonsterTraitDraftFacing(input: {
  row: unknown
  monster: MonsterTraitFacingValues
}): FacingResolution {
  const classified = adaptMonsterTraitDraftRow(input.row)
  if (classified.status === 'inapplicable') return { status: 'inapplicable' }
  if (classified.status === 'invalid') {
    return { status: 'invalid', reason: { code: 'unsupported-kind' } }
  }

  if (classified.branch === 'preset') {
    return resolveMonsterPresetTraitDraftFacing({
      row: classified.row as Record<string, unknown>,
      monster: input.monster,
    })
  }

  if (classified.branch === 'save') {
    return resolveMonsterSaveTraitDraftFacing({ row: classified.row, monster: input.monster })
  }

  try {
    return resolveMonsterTemplateTraitDraftFacing({ row: classified.row, monster: input.monster })
  } catch {
    return { status: 'invalid', reason: { code: 'unresolvable-record' } }
  }
}
