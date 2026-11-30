import {
  formatMonsterStatBlockSubject,
  limitedUseSchema,
  mergeCreatureTraitTemplateConfig,
  parseMonsterPresetTraitDraftForFormat,
  parseMonsterPresetTraitForFormat,
  FacingDocument,
  resolveMonsterEntryHeading,
  resolveTraitFacing,
  resolveMonsterPresetTraitDisplayName,
  formatMonsterPresetTrait,
  type ContentTrait,
  type FacingBlock,
  type FacingResolution,
  type HeadingNotation,
  type TraitFacingHost,
} from '@rpg/contracts'

import { adaptMonsterTraitDraftRow } from '../../adapters/monster-trait-draft.adapter'
import type { MonsterFormValues } from '../../../monsters/lib/monster-form-values'
import {
  monsterMovementDefinitionFromForm,
  monsterMovementDefinitionFromRecord,
} from '../../../monsters/lib/monster-movement-definition'
import type { TraitRowForm } from '../../../species/lib/species-trait-form-schema'
import { traitFromFormRow } from '../../../species/lib/species-trait-form-values'

function speciesTraitFacingHost(): TraitFacingHost {
  return { host: 'species' }
}

export function monsterTraitFacingHost(input: {
  monster: Pick<MonsterFormValues, 'name' | 'lair'>
}): TraitFacingHost {
  return {
    host: 'monster',
    subject: formatMonsterStatBlockSubject(input.monster.name),
    lairEnabled: input.monster.lair?.enabled === true,
  }
}

function presetTraitHeadingNotations(
  row: Record<string, unknown>,
  monster: Pick<MonsterFormValues, 'name' | 'forms'>,
  identityName: string,
): readonly HeadingNotation[] {
  const onlyInFormIds = Array.isArray(row.onlyInFormIds)
    ? row.onlyInFormIds.filter((id): id is string => typeof id === 'string')
    : undefined
  const notations: HeadingNotation[] = []
  const limitedUse = limitedUseSchema.safeParse(row.limitedUse)
  if (limitedUse.success) {
    notations.push({ kind: 'limited-use', limitedUse: limitedUse.data })
  }
  if (onlyInFormIds?.length) {
    notations.push({
      kind: 'form-qualifier',
      input: {
        onlyInFormIds,
        forms: monster.forms,
        creatureName: monster.name,
      },
    })
  }
  if (notations.length > 0) return notations

  const heading = resolveMonsterEntryHeading({
    name: identityName,
    onlyInFormIds,
    forms: monster.forms,
    creatureName: monster.name,
  })
  if (heading.formQualifier) {
    notations.push({
      kind: 'form-qualifier',
      input: {
        onlyInFormIds,
        forms: monster.forms,
        creatureName: monster.name,
      },
    })
  }
  return notations
}

function facingBlocksFromPresetProse(sentence: string, descriptionHtml?: string): FacingBlock[] {
  const blocks: FacingBlock[] = []
  const prose = sentence.trim()
  if (prose) {
    blocks.push({
      kind: 'rules',
      document: [[{ kind: 'text', value: prose }]],
    })
  }
  const html = descriptionHtml?.trim()
  if (html) blocks.push({ kind: 'richText', html })
  return blocks
}

export function resolveTraitPersistedFacing(
  trait: ContentTrait,
  host: TraitFacingHost = speciesTraitFacingHost(),
): FacingResolution {
  return resolveTraitFacing(trait, host)
}

export function resolveSpeciesTraitDraftFacing(row: TraitRowForm): FacingResolution {
  if (row.kind === 'custom') return { status: 'inapplicable' }
  try {
    const trait = traitFromFormRow(row as never)
    return resolveTraitPersistedFacing(trait, speciesTraitFacingHost())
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
  monster: Pick<MonsterFormValues, 'name' | 'lair' | 'forms' | 'movement' | 'movementAlternative'>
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
  monster: Pick<MonsterFormValues, 'name' | 'lair' | 'forms' | 'movement' | 'movementAlternative'>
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
  const formatted = formatMonsterPresetTrait(subject, presetTrait, movement)
  if (!formatted) {
    return { status: 'incomplete', reason: { code: 'incomplete-trait' } }
  }
  const identity = resolveMonsterPresetTraitDisplayName(presetTrait)
  const blocks = facingBlocksFromPresetProse(formatted.sentence)
  if (blocks.length === 0) {
    return { status: 'incomplete', reason: { code: 'incomplete-trait' } }
  }
  const notations = presetTraitHeadingNotations(input.row, input.monster, identity.name)
  return {
    status: 'ready',
    document: FacingDocument.create(identity, notations, blocks),
  }
}

export function resolveMonsterTraitDraftFacing(input: {
  row: unknown
  monster: Pick<MonsterFormValues, 'name' | 'lair' | 'forms' | 'movement' | 'movementAlternative'>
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

  try {
    return resolveMonsterTemplateTraitDraftFacing({ row: classified.row, monster: input.monster })
  } catch {
    return { status: 'invalid', reason: { code: 'unresolvable-record' } }
  }
}
