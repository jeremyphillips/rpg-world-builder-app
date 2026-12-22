import type { MutableRefObject } from 'react'
import { ALIGNMENT_ENTRIES, sortCreatureSizes, type CreatureSize } from '@rpg/contracts'
import { toOptions, type FieldLabelActionConfig, type FormItem } from '@rpg/ui/form'

import { languageMultiComboboxField } from '@/lib/forms/language-combobox-form-fields.lib'

import type { CreatureTypeSheetFormCommands } from './creature-type-sheet-form-commands.lib'
import {
  CREATURE_TYPE_SHEET_DEFAULTS_UNAVAILABLE_MESSAGE,
  CREATURE_TYPE_SHEET_UNAVAILABLE_DEFAULT_CHOICES_MESSAGE,
  creatureTypeSheetLoadFailedFieldMessage,
  creatureTypeSheetLoadingFieldMessage,
  creatureTypeSheetTryLoadingFieldAgainAccessibleName,
  seedIdsRepresentableInOptions,
} from '@/features/vocabulary/lib/creature-type-vocabulary-entry-sheet-copy.lib'

const alignmentOptions = toOptions(
  Object.keys(ALIGNMENT_ENTRIES),
  Object.fromEntries(Object.entries(ALIGNMENT_ENTRIES).map(([id, entry]) => [id, entry.label])),
)

const alignmentOptionIds = new Set(Object.keys(ALIGNMENT_ENTRIES))

function recommendationLabelActions(input: {
  field: Parameters<CreatureTypeSheetFormCommands['clearField']>[0]
  fieldNoun: string
  commands: CreatureTypeSheetFormCommands | undefined
  showClear: boolean
  showRestore: boolean
  restoreDisabled?: boolean
  showRetry?: boolean
  onRetry?: () => void
}): FieldLabelActionConfig[] | undefined {
  const actions: FieldLabelActionConfig[] = []
  if (input.showRetry && input.onRetry) {
    actions.push({
      id: `retry-${input.field}`,
      label: 'Try again',
      accessibleName: creatureTypeSheetTryLoadingFieldAgainAccessibleName(input.fieldNoun),
      onAction: input.onRetry,
    })
  }
  if (!input.commands) {
    return actions.length > 0 ? actions : undefined
  }
  if (input.showClear) {
    actions.push({
      id: `clear-${input.field}`,
      label: 'Clear',
      accessibleName: `Clear ${input.fieldNoun} recommendations`,
      onAction: () => input.commands?.clearField(input.field),
    })
  }
  if (input.showRestore) {
    actions.push({
      id: `restore-${input.field}`,
      label: 'Restore defaults',
      accessibleName: `Restore defaults for ${input.fieldNoun}`,
      disabled: input.restoreDisabled,
      onAction: () => input.commands?.restoreField(input.field),
    })
  }
  return actions.length > 0 ? actions : undefined
}

export type CreatureTypeVocabularySheetFieldCtx = {
  languageOptions: import('@rpg/ui/form').FieldOption[]
  sizeOptions: import('@rpg/ui/form').FieldOption[]
  senseOptions: import('@rpg/ui/form').FieldOption[]
  skillOptions: import('@rpg/ui/form').FieldOption[]
  senseLoading: boolean
  senseError: boolean
  skillLoading: boolean
  skillError: boolean
  sizeLoading: boolean
  sizeError: boolean
  breathWeaponEligible: boolean
  isSystemEntry: boolean
  seedDefaultsAvailable: boolean
  seedDefaultsLoading: boolean
  seedDefaultsError: boolean
  commandsRef: MutableRefObject<CreatureTypeSheetFormCommands | undefined>
  commandsGeneration: number
  commands?: CreatureTypeSheetFormCommands | undefined
  retrySeedDefaults?: () => void
  retrySizes?: () => void
  retrySenses?: () => void
  retrySkills?: () => void
  currentValues: {
    languageAffinities: string[]
    monsterRecommendations: {
      alignments: string[]
      sizeIds: string[]
      senseIds: string[]
      skillRefs: string[]
      breathWeaponRecommended: boolean
    }
  }
  seedSnapshot: {
    languageAffinities: string[]
    monsterRecommendations: {
      alignments: string[]
      sizeIds: string[]
      senseIds: string[]
      skillRefs: string[]
      breathWeaponRecommended: boolean
    }
  } | null
}

function setsEqual(a: readonly string[], b: readonly string[]): boolean {
  if (a.length !== b.length) return false
  const left = [...a].sort()
  const right = [...b].sort()
  return left.every((value, index) => value === right[index])
}

function optionIdSet(options: readonly { value: string }[]): ReadonlySet<string> {
  return new Set(options.map((option) => option.value))
}

function showRestoreForArray(
  current: readonly string[],
  seed: readonly string[] | undefined,
  isSystemEntry: boolean,
  seedDefaultsLoading: boolean,
): boolean {
  if (!isSystemEntry) return false
  if (seedDefaultsLoading) {
    return current.length > 0
  }
  if (!seed) return false
  return !setsEqual(current, seed)
}

function restoreDisabledForSeedArray(input: {
  seed: readonly string[] | undefined
  optionIds: ReadonlySet<string>
  ctx: CreatureTypeVocabularySheetFieldCtx
}): { disabled: boolean; hintSuffix?: string } {
  if (input.ctx.seedDefaultsLoading || input.ctx.seedDefaultsError) {
    return { disabled: true }
  }
  if (!input.ctx.seedDefaultsAvailable) {
    return { disabled: true, hintSuffix: CREATURE_TYPE_SHEET_DEFAULTS_UNAVAILABLE_MESSAGE }
  }
  const seed = input.seed ?? []
  if (seed.length > 0 && !seedIdsRepresentableInOptions(seed, input.optionIds)) {
    return { disabled: true, hintSuffix: CREATURE_TYPE_SHEET_UNAVAILABLE_DEFAULT_CHOICES_MESSAGE }
  }
  return { disabled: false }
}

function fieldHintWithSuffix(baseHint: string, suffix: string | undefined): string {
  if (!suffix) return baseHint
  return `${baseHint} ${suffix}`
}

function asyncFieldHint(input: {
  baseHint: string
  fieldNoun: string
  loading: boolean
  error: boolean
  extraSuffix?: string
}): string {
  if (input.loading) {
    return creatureTypeSheetLoadingFieldMessage(input.fieldNoun)
  }
  if (input.error) {
    return creatureTypeSheetLoadFailedFieldMessage(input.fieldNoun)
  }
  return fieldHintWithSuffix(input.baseHint, input.extraSuffix)
}

export function buildCreatureTypeMonsterRecommendationFields(
  ctx: CreatureTypeVocabularySheetFieldCtx,
): FormItem[] {
  const seed = ctx.seedSnapshot
  const rec = ctx.currentValues.monsterRecommendations
  const commands = ctx.commands

  const languageOptionIds = optionIdSet(ctx.languageOptions)
  const sizeOptionIds = optionIdSet(ctx.sizeOptions)
  const senseOptionIds = optionIdSet(ctx.senseOptions)
  const skillOptionIds = optionIdSet(ctx.skillOptions)

  const alignmentRestore = restoreDisabledForSeedArray({
    seed: seed?.monsterRecommendations.alignments,
    optionIds: alignmentOptionIds,
    ctx,
  })
  const sizeRestore = restoreDisabledForSeedArray({
    seed: seed?.monsterRecommendations.sizeIds,
    optionIds: sizeOptionIds,
    ctx,
  })
  const senseRestore = restoreDisabledForSeedArray({
    seed: seed?.monsterRecommendations.senseIds,
    optionIds: senseOptionIds,
    ctx,
  })
  const skillRestore = restoreDisabledForSeedArray({
    seed: seed?.monsterRecommendations.skillRefs,
    optionIds: skillOptionIds,
    ctx,
  })
  const languageRestore = restoreDisabledForSeedArray({
    seed: seed?.languageAffinities,
    optionIds: languageOptionIds,
    ctx,
  })

  const breathRestoreDisabled =
    ctx.seedDefaultsLoading || ctx.seedDefaultsError || !ctx.seedDefaultsAvailable

  return [
    {
      type: 'chips',
      name: 'monsterRecommendations.alignments',
      label: 'Alignments',
      hint: fieldHintWithSuffix(
        'Choose the alignments that fit this creature type.',
        alignmentRestore.hintSuffix,
      ),
      options: alignmentOptions,
      multiple: true,
      labelActions: recommendationLabelActions({
        field: 'monsterRecommendations.alignments',
        fieldNoun: 'alignments',
        commands,
        showClear: rec.alignments.length > 0,
        showRestore: showRestoreForArray(
          rec.alignments,
          seed?.monsterRecommendations.alignments,
          ctx.isSystemEntry,
          ctx.seedDefaultsLoading,
        ),
        restoreDisabled: alignmentRestore.disabled,
      }),
    },
    {
      type: 'chips',
      name: 'monsterRecommendations.sizeIds',
      label: 'Sizes',
      hint: asyncFieldHint({
        baseHint:
          'Choose the sizes common for this creature type. A monster can have more than one size.',
        fieldNoun: 'sizes',
        loading: ctx.sizeLoading,
        error: ctx.sizeError,
        extraSuffix: sizeRestore.hintSuffix,
      }),
      options: ctx.sizeOptions,
      multiple: true,
      disabled: ctx.sizeLoading || ctx.sizeError,
      labelActions: recommendationLabelActions({
        field: 'monsterRecommendations.sizeIds',
        fieldNoun: 'sizes',
        commands,
        showClear: rec.sizeIds.length > 0,
        showRestore: showRestoreForArray(
          rec.sizeIds,
          seed?.monsterRecommendations.sizeIds,
          ctx.isSystemEntry,
          ctx.seedDefaultsLoading,
        ),
        restoreDisabled: sizeRestore.disabled,
        showRetry: ctx.sizeError,
        onRetry: ctx.retrySizes,
      }),
    },
    {
      type: 'combobox',
      name: 'monsterRecommendations.senseIds',
      label: 'Senses',
      hint: asyncFieldHint({
        baseHint: 'Suggest special senses. Set each range when editing the monster.',
        fieldNoun: 'senses',
        loading: ctx.senseLoading,
        error: ctx.senseError,
        extraSuffix: senseRestore.hintSuffix,
      }),
      options: ctx.senseOptions,
      multiple: true,
      enableSearch: true,
      placeholder: 'Choose senses…',
      searchPlaceholder: 'Search senses…',
      loading: ctx.senseLoading,
      emptyMessage: ctx.senseError ? creatureTypeSheetLoadFailedFieldMessage('senses') : undefined,
      disabled: ctx.senseLoading || ctx.senseError,
      labelActions: recommendationLabelActions({
        field: 'monsterRecommendations.senseIds',
        fieldNoun: 'senses',
        commands,
        showClear: rec.senseIds.length > 0,
        showRestore: showRestoreForArray(
          rec.senseIds,
          seed?.monsterRecommendations.senseIds,
          ctx.isSystemEntry,
          ctx.seedDefaultsLoading,
        ),
        restoreDisabled: senseRestore.disabled,
        showRetry: ctx.senseError,
        onRetry: ctx.retrySenses,
      }),
    },
    {
      type: 'combobox',
      name: 'monsterRecommendations.skillRefs',
      label: 'Skills',
      hint: asyncFieldHint({
        baseHint:
          'Suggest skills this creature type often uses. Set proficiency or expertise on the monster.',
        fieldNoun: 'skills',
        loading: ctx.skillLoading,
        error: ctx.skillError,
        extraSuffix: skillRestore.hintSuffix,
      }),
      options: ctx.skillOptions,
      multiple: true,
      enableSearch: true,
      placeholder: 'Choose skills…',
      searchPlaceholder: 'Search skills…',
      loading: ctx.skillLoading,
      emptyMessage: ctx.skillError ? creatureTypeSheetLoadFailedFieldMessage('skills') : undefined,
      disabled: ctx.skillLoading || ctx.skillError,
      labelActions: recommendationLabelActions({
        field: 'monsterRecommendations.skillRefs',
        fieldNoun: 'skills',
        commands,
        showClear: rec.skillRefs.length > 0,
        showRestore: showRestoreForArray(
          rec.skillRefs,
          seed?.monsterRecommendations.skillRefs,
          ctx.isSystemEntry,
          ctx.seedDefaultsLoading,
        ),
        restoreDisabled: skillRestore.disabled,
        showRetry: ctx.skillError,
        onRetry: ctx.retrySkills,
      }),
    },
    languageMultiComboboxField({
      name: 'languageAffinities',
      label: 'Languages',
      hint: fieldHintWithSuffix(
        'Choose languages this creature type often understands. Leave this empty if languages vary widely.',
        languageRestore.hintSuffix,
      ),
      options: ctx.languageOptions,
      labelActions: recommendationLabelActions({
        field: 'languageAffinities',
        fieldNoun: 'languages',
        commands,
        showClear: ctx.currentValues.languageAffinities.length > 0,
        showRestore: showRestoreForArray(
          ctx.currentValues.languageAffinities,
          seed?.languageAffinities,
          ctx.isSystemEntry,
          ctx.seedDefaultsLoading,
        ),
        restoreDisabled: languageRestore.disabled,
        showRetry: ctx.seedDefaultsError,
        onRetry: ctx.retrySeedDefaults,
      }),
    }),
    {
      type: 'boolean',
      name: 'monsterRecommendations.breathWeaponRecommended',
      label: 'Breath Weapon',
      hint: 'Suggest a breath weapon. Choose the specific attack when editing the monster.',
      disabled: !ctx.breathWeaponEligible,
      labelActions: recommendationLabelActions({
        field: 'monsterRecommendations.breathWeaponRecommended',
        fieldNoun: 'actions',
        commands,
        showClear: rec.breathWeaponRecommended,
        showRestore:
          ctx.isSystemEntry &&
          (ctx.seedDefaultsLoading
            ? rec.breathWeaponRecommended
            : seed != null &&
              rec.breathWeaponRecommended !== seed.monsterRecommendations.breathWeaponRecommended),
        restoreDisabled: breathRestoreDisabled,
        showRetry: ctx.seedDefaultsError,
        onRetry: ctx.retrySeedDefaults,
      }),
    },
  ]
}

export function buildCreatureTypeMonsterRecommendationsGroup(
  ctx: CreatureTypeVocabularySheetFieldCtx,
): FormItem {
  return {
    kind: 'group',
    fieldChrome: { variant: 'container' },
    heading: {
      label: 'Monster recommendations',
      hint: 'Each field recommends choices for that part of a monster when you create or edit a monster of this type. Nothing is added automatically.',
    },
    fields: [
      ...(ctx.isSystemEntry && ctx.seedDefaultsError
        ? [
            {
              kind: 'display' as const,
              name: 'creatureTypeSeedDefaultsUnavailable',
              content: CREATURE_TYPE_SHEET_DEFAULTS_UNAVAILABLE_MESSAGE,
            },
          ]
        : []),
      ...buildCreatureTypeMonsterRecommendationFields(ctx),
    ],
  }
}

/** Size chip order for display — uses contract rank when options are built elsewhere. */
export function rankSizeOptionsForChips<T extends { value: string }>(options: readonly T[]): T[] {
  const ids = options.map((option) => option.value)
  const sorted = sortCreatureSizes(ids.filter((id): id is CreatureSize => true))
  const rank = new Map(sorted.map((id, index) => [id, index]))
  return [...options].sort(
    (left, right) =>
      (rank.get(left.value as CreatureSize) ?? 0) - (rank.get(right.value as CreatureSize) ?? 0),
  )
}
