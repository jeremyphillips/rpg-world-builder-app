import {
  buildMonsterAuthoringSaveDcContext,
  contentTraitSchema,
  formatMonsterStatBlockSubject,
  resolveCreatureTraitAssignmentDisplayName,
  type MonsterActionSectionBody,
  mergeCreatureTraitTemplateConfig,
  monsterTraitSchema,
  parseMonsterPresetTraitDraftForFormat,
  parseMonsterPresetTraitForFormat,
  resolveMonsterPresetTraitFacing,
  resolveTraitDisplayName,
  resolveTraitFacing,
  resolvedDisplayNameName,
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
  host: TraitFacingHost,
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

export function monsterPersistedTraitHeading(trait: Monster['traits'][number]): string {
  const record = trait as Record<string, unknown>
  if (typeof record.definitionId === 'string' && record.definitionId.length > 0) {
    const presetTrait =
      parseMonsterPresetTraitForFormat(trait) ?? parseMonsterPresetTraitDraftForFormat(trait)
    if (presetTrait) {
      return resolvedDisplayNameName(resolveCreatureTraitAssignmentDisplayName(presetTrait))
    }
  }
  const parsed = contentTraitSchema.safeParse(trait)
  if (parsed.success) {
    return resolvedDisplayNameName(resolveTraitDisplayName(parsed.data))
  }
  if (typeof record.name === 'string' && record.name.trim()) return record.name.trim()
  return typeof record.id === 'string' ? record.id : 'Trait'
}

/** Published monster trait rows resolve with the monster trait host and persisted parsers. */
export function resolveMonsterTraitPersistedFacing(input: {
  trait: Monster['traits'][number]
  monster: MonsterTraitFacingValues
}): FacingResolution {
  const trait = input.trait
  const record = trait as Record<string, unknown>
  const id = typeof record.id === 'string' ? record.id : 'trait'

  if (typeof record.definitionId === 'string' && record.definitionId.length > 0) {
    return resolveMonsterPresetTraitDraftFacing({
      row: { ...record, id },
      monster: input.monster,
    })
  }

  if (record.kind === 'template') {
    try {
      return resolveMonsterTemplateTraitDraftFacing({
        row: { ...record, id } as Parameters<
          typeof resolveMonsterTemplateTraitDraftFacing
        >[0]['row'],
        monster: input.monster,
      })
    } catch {
      return { status: 'invalid', reason: { code: 'unresolvable-record' } }
    }
  }

  if (record.kind === 'save') {
    const parsedSave = monsterTraitSchema.safeParse(trait)
    if (parsedSave.success && 'kind' in parsedSave.data && parsedSave.data.kind === 'save') {
      return resolveTraitFacing(parsedSave.data, monsterTraitFacingHost(input))
    }
    return resolveMonsterTraitDraftFacing({ row: trait, monster: input.monster })
  }

  const parsed = contentTraitSchema.safeParse(trait)
  if (parsed.success) {
    return resolveTraitFacing(parsed.data, monsterTraitFacingHost(input))
  }

  return { status: 'invalid', reason: { code: 'unresolvable-record' } }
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
