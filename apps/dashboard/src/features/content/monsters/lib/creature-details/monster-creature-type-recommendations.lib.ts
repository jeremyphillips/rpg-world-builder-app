import type { MonsterRecommendationsPatch } from '@rpg/contracts'
import {
  getCreatureTypeLabel,
  getCreatureTypeMonsterRecommendations,
  type CreatureTypeVocabulary,
} from '@/features/vocabulary'
import type {
  FieldOption,
  FieldChoiceRecommendation,
  FieldRecommendationResolveContext,
} from '@rpg/ui/form'
import {
  decorateFieldOptionsWithComboboxAnnotations,
  projectChoiceRecommendation,
  type ChoiceRecommendationActionBuilder,
} from '@rpg/ui/form'
import type { FieldLayoutRecommendation } from '@rpg/ui'

import type { ContentFormCtx } from '../../../lib/forms/registry/content-form-registry'

export type MonsterCreatureTypeRecommendationListField =
  | 'alignments'
  | 'sizeIds'
  | 'senseIds'
  | 'skillRefs'

const MONSTER_CREATURE_TYPE_SOURCE_LABEL = (creatureTypeLabel: string) =>
  `Recommended for ${creatureTypeLabel}`

const noopRecommendationCtx: FieldRecommendationResolveContext = {
  setValue: () => undefined,
  getValues: () => undefined,
}

export function resolveMonsterCreatureTypeSource(
  ctx: ContentFormCtx,
  creatureTypeId: string | undefined,
): { creatureTypeLabel: string; recommendations: MonsterRecommendationsPatch | undefined } | null {
  if (!creatureTypeId || !ctx.creatureTypeVocabulary) return null
  const creatureTypeLabel = getCreatureTypeLabel(ctx.creatureTypeVocabulary, creatureTypeId)
  return {
    creatureTypeLabel,
    recommendations: getCreatureTypeMonsterRecommendations(
      ctx.creatureTypeVocabulary,
      creatureTypeId,
    ),
  }
}

export function resolveMonsterCreatureTypeLanguageAffinityIds(
  vocabulary: CreatureTypeVocabulary | undefined,
  creatureTypeId: string | undefined,
): readonly string[] {
  if (!vocabulary || !creatureTypeId) return []
  return vocabulary.languageAffinitiesById[creatureTypeId] ?? []
}

export function resolveMonsterCreatureTypeChoiceRecommendation(input: {
  ctx: ContentFormCtx
  creatureTypeId: string | undefined
  field: MonsterCreatureTypeRecommendationListField
}): FieldChoiceRecommendation | null {
  const source = resolveMonsterCreatureTypeSource(input.ctx, input.creatureTypeId)
  if (!source) return null

  const values = source.recommendations?.[input.field]
  if (!values?.length) return null

  return {
    kind: 'choice',
    source: { kind: 'for', label: source.creatureTypeLabel },
    values: [...values],
  }
}

export function resolveMonsterCreatureTypeLanguageChoiceRecommendation(input: {
  ctx: ContentFormCtx
  creatureTypeId: string | undefined
}): FieldChoiceRecommendation | null {
  const source = resolveMonsterCreatureTypeSource(input.ctx, input.creatureTypeId)
  if (!source) return null
  const values = resolveMonsterCreatureTypeLanguageAffinityIds(
    input.ctx.creatureTypeVocabulary,
    input.creatureTypeId,
  )
  if (!values.length) return null
  return {
    kind: 'choice',
    source: { kind: 'for', label: source.creatureTypeLabel },
    values: [...values],
  }
}

type CreatureTypeCollectionRecommendationProjection =
  Parameters<ChoiceRecommendationActionBuilder>[0]

export function buildMonsterCreatureTypeCollectionRecommendationLayout(
  projection: CreatureTypeCollectionRecommendationProjection,
  configuredCount: number,
  creatureTypeLabel: string,
  onAdd: (id: string) => void,
  options?: { singleRemainingAsInline?: boolean },
): FieldLayoutRecommendation | null {
  const { eligible, summaryText } = projection
  if (eligible.length === 0) return null

  const sourceLabel = MONSTER_CREATURE_TYPE_SOURCE_LABEL(creatureTypeLabel)
  const singleRemainingAsInline = options?.singleRemainingAsInline ?? false

  if (eligible.length === 1 && summaryText && (configuredCount <= 1 || singleRemainingAsInline)) {
    const entry = eligible[0]!
    return {
      content: summaryText,
      action: {
        label: 'Add',
        ariaLabel: `Add ${entry.label}`,
        onClick: () => onAdd(entry.id),
      },
    }
  }

  if (configuredCount > 1 && eligible.length > 1) {
    return {
      sourceLabel,
      items: eligible.map((entry) => ({
        id: entry.id,
        label: entry.label,
        action: {
          label: 'Add',
          ariaLabel: `Add ${entry.label}`,
          onClick: () => onAdd(entry.id),
        },
      })),
    }
  }

  return {
    sourceLabel,
    items: eligible.map((entry) => ({
      id: entry.id,
      label: entry.label,
      action: {
        label: 'Add',
        ariaLabel: `Add ${entry.label}`,
        onClick: () => onAdd(entry.id),
      },
    })),
  }
}

export function resolveMonsterCreatureTypeComboboxAddRecommendation(input: {
  options: readonly FieldOption[]
  selectedIds: readonly string[]
  choice: FieldChoiceRecommendation | null
  configuredIds: readonly string[]
  creatureTypeLabel: string
  onAdd: (id: string) => void
  singleRemainingAsInline?: boolean
}): { options: FieldOption[]; recommendation: FieldLayoutRecommendation | null } {
  if (!input.choice) {
    return { options: [...input.options], recommendation: null }
  }

  const projection = projectChoiceRecommendation({
    input: input.choice,
    controlKind: 'combobox-add',
    options: input.options,
    value: [...input.selectedIds],
    ctx: noopRecommendationCtx,
    actionBuilder: (base) =>
      buildMonsterCreatureTypeCollectionRecommendationLayout(
        base,
        input.configuredIds.length,
        input.creatureTypeLabel,
        input.onAdd,
        { singleRemainingAsInline: input.singleRemainingAsInline },
      ),
  })

  return {
    options: decorateFieldOptionsWithComboboxAnnotations(input.options, projection),
    recommendation: projection.layout,
  }
}

export function monsterCreatureTypeChoiceRecommendationResolve(
  ctx: ContentFormCtx,
  field: MonsterCreatureTypeRecommendationListField,
) {
  return {
    dependsOn: ['creatureType'] as const,
    choiceRecommendationWhen: (values: Record<string, unknown>) =>
      resolveMonsterCreatureTypeChoiceRecommendation({
        ctx,
        creatureTypeId: values.creatureType as string | undefined,
        field,
      }),
  }
}
