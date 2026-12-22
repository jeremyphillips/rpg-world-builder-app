import { type ZodError } from 'zod'

import { createCharacterInputSchema } from '../../character/input/create-input'
import type { CreateCharacterInput } from '../../character/input/create-input'
import { formatFieldMessage } from '../../../../validation/define-message'
import { ABILITY_IDS, type Ability } from '../../../vocab/ability'
import { characterBuilderValidationMessages } from '../messages/character-builder-messages'
import {
  DEFAULT_BUILDER_HIT_POINT_SOURCE,
  resolveBuilderMaxHitPoints,
} from '../progression/builder-hit-points'
import {
  isBuilderLevelZeroClassless,
  isClassProgressionApplicable,
  isLevelZeroNpcPermitted,
  sanitizeClassForLevel,
} from '../progression/character-level-policy'
import type { CharacterBuildCompleteness } from '../build-completeness'
import type { CharacterBuildContext } from '../context'
import { indexPlayableBuilderCatalog } from '../preview/index-playable-builder-catalog'
import type { CharacterBuilderDraft } from '../draft/draft'
import { resolveCharacterBuild, resolutionChoiceSets } from '../resolution/resolve-character-build'
import { assembleClassSpellcasting } from '../assembly/assemble-spellcasting'
import {
  assembleGrantedSpells,
  mergeCharacterSpellEntries,
} from '../assembly/assemble-granted-spells'
import {
  resolveCharacterBuildLoadout,
  type CharacterBuildLoadoutFailureReason,
} from '../assembly/resolve-character-build-loadout'
import { mapCreateInputZodIssueMessage } from './finalize-zod-issue-messages'
import { validateCharacterBuild } from '../validate/validate-character-build'
import { validationIssue } from '../validate/issue'
import type { CharacterBuildValidationResult } from '../validate/types'
import { resolveBuilderAbilityScoreBreakdown } from '../abilities/resolve-builder-ability-score-breakdown'
import { assembleCharacterFeats } from '../assembly/assemble-character-feats'
import { assembleFeatGrantedSpells } from '../assembly/assemble-feat-granted-spells'

// ---------------------------------------------------------------------------
// Finalization — assembles CreateCharacterInput after finalSubmit validation.
// ---------------------------------------------------------------------------

export class CharacterBuildFinalizationError extends Error {
  readonly validationIssues

  constructor(validationIssues: CharacterBuildValidationResult['issues']) {
    super(formatFieldMessage(characterBuilderValidationMessages.finalizationFailed()))
    this.name = 'CharacterBuildFinalizationError'
    this.validationIssues = validationIssues
  }
}

/** Structural check — avoids `instanceof` failures across duplicate module instances in Vite. */
export function isCharacterBuildFinalizationError(
  error: unknown,
): error is CharacterBuildFinalizationError {
  if (typeof error !== 'object' || error === null) return false

  const candidate = error as Partial<CharacterBuildFinalizationError>
  return (
    candidate.name === 'CharacterBuildFinalizationError' &&
    Array.isArray(candidate.validationIssues)
  )
}

export function mapZodIssuesToFinalizationIssues(
  error: ZodError,
): CharacterBuildValidationResult['issues'] {
  return error.issues.map((issue) => {
    const path = issue.path.length > 0 ? issue.path.join('.') : undefined
    const mappedMessage = mapCreateInputZodIssueMessage(path, issue.code)

    return {
      code: 'create_input_invalid',
      message: mappedMessage ?? issue.message,
      path,
    }
  })
}

function resolveFinalizeIdentityIssues(
  draft: CharacterBuilderDraft,
): CharacterBuildValidationResult['issues'] {
  const issues: CharacterBuildValidationResult['issues'] = []

  if (!draft.identity.name?.trim()) {
    issues.push(
      validationIssue('name_required', characterBuilderValidationMessages.nameRequired(), {
        path: 'identity.name',
        stepId: 'identity',
      }),
    )
  }

  if (!draft.identity.alignment) {
    issues.push(
      validationIssue(
        'alignment_required',
        characterBuilderValidationMessages.alignmentRequired(),
        { path: 'identity.alignment', stepId: 'identity' },
      ),
    )
  }

  if (!draft.identity.gender) {
    issues.push(
      validationIssue('gender_required', characterBuilderValidationMessages.genderRequired(), {
        path: 'identity.gender',
        stepId: 'identity',
      }),
    )
  }

  return issues
}

function resolveFinalizeCatalogIssues(
  draft: CharacterBuilderDraft,
  playableIndex: ReturnType<typeof indexPlayableBuilderCatalog>,
  context: CharacterBuildContext,
): CharacterBuildValidationResult['issues'] {
  const issues: CharacterBuildValidationResult['issues'] = []
  const effectiveDraft = sanitizeClassForLevel(draft)

  if (isClassProgressionApplicable(draft.class.level)) {
    const classId = effectiveDraft.class.classId
    if (!classId) {
      issues.push(
        validationIssue('class_required', characterBuilderValidationMessages.classRequired(), {
          path: 'class.classId',
          stepId: 'class',
        }),
      )
    } else if (!playableIndex.classes.get(classId)) {
      issues.push(
        validationIssue(
          'class_not_in_catalog',
          characterBuilderValidationMessages.classNotInCatalog(),
          { path: 'class.classId', stepId: 'class' },
        ),
      )
    }
  } else if (draft.class.classId) {
    issues.push(
      validationIssue(
        'class_not_permitted_at_level_zero',
        characterBuilderValidationMessages.classNotPermittedAtLevelZero(),
        { path: 'class.classId', stepId: 'class' },
      ),
    )
  }

  if (isBuilderLevelZeroClassless(draft, context) && !isLevelZeroNpcPermitted(context)) {
    issues.push(
      validationIssue(
        'level_zero_not_permitted',
        characterBuilderValidationMessages.levelZeroNotPermitted(),
        { path: 'class.level', stepId: 'class' },
      ),
    )
  }

  const speciesId = draft.species.speciesId
  if (!speciesId) {
    issues.push(
      validationIssue('species_required', characterBuilderValidationMessages.speciesRequired(), {
        path: 'species.speciesId',
        stepId: 'species',
      }),
    )
  } else if (!playableIndex.species.get(speciesId)) {
    issues.push(
      validationIssue(
        'species_not_in_catalog',
        characterBuilderValidationMessages.speciesNotInCatalog(),
        { path: 'species.speciesId', stepId: 'species' },
      ),
    )
  }

  issues.push(...resolveFinalizeIdentityIssues(draft))

  return issues
}

const LOADOUT_FAILURE_MESSAGES = {
  class_required: characterBuilderValidationMessages.classRequired,
  class_not_in_catalog: characterBuilderValidationMessages.classNotInCatalog,
  class_not_permitted_at_level_zero:
    characterBuilderValidationMessages.classNotPermittedAtLevelZero,
} as const satisfies Record<CharacterBuildLoadoutFailureReason, unknown>

function loadoutFailureIssue(
  reason: CharacterBuildLoadoutFailureReason,
): CharacterBuildValidationResult['issues'][number] {
  return validationIssue(reason, LOADOUT_FAILURE_MESSAGES[reason](), {
    path: 'class.classId',
    stepId: 'class',
  })
}

function parseCreateCharacterInput(input: unknown): CreateCharacterInput {
  const parsed = createCharacterInputSchema.safeParse(input)
  if (!parsed.success) {
    throw new CharacterBuildFinalizationError(mapZodIssuesToFinalizationIssues(parsed.error))
  }

  return parsed.data
}

function requireCompleteAbilityScores(draft: CharacterBuilderDraft): Record<Ability, number> {
  const scores = draft.abilities.scores
  if (!scores) {
    throw new CharacterBuildFinalizationError([
      {
        code: 'abilities_incomplete',
        message: formatFieldMessage(characterBuilderValidationMessages.abilitiesIncomplete()),
        path: 'abilities.scores',
        stepId: 'abilities',
      },
    ])
  }

  const complete = {} as Record<Ability, number>
  for (const ability of ABILITY_IDS) {
    const score = scores[ability]
    if (typeof score !== 'number') {
      throw new CharacterBuildFinalizationError([
        {
          code: 'abilities_incomplete',
          message: formatFieldMessage(characterBuilderValidationMessages.abilitiesIncomplete()),
          path: 'abilities.scores',
          stepId: 'abilities',
        },
      ])
    }
    complete[ability] = score
  }

  return complete
}

function requireEffectiveAbilityScores(
  breakdown: ReturnType<typeof resolveBuilderAbilityScoreBreakdown>,
  draft: CharacterBuilderDraft,
): Record<Ability, number> {
  requireCompleteAbilityScores(draft)
  const complete = {} as Record<Ability, number>
  for (const ability of ABILITY_IDS) {
    const score = breakdown.effective[ability] ?? draft.abilities.scores?.[ability]
    if (typeof score !== 'number') {
      throw new CharacterBuildFinalizationError([
        {
          code: 'abilities_incomplete',
          message: formatFieldMessage(characterBuilderValidationMessages.abilitiesIncomplete()),
          path: 'abilities.scores',
          stepId: 'abilities',
        },
      ])
    }
    complete[ability] = score
  }
  return complete
}

function assertPcFinalizationContext(context: CharacterBuildContext): void {
  if (context.characterKind === 'npc') {
    throw new CharacterBuildFinalizationError([
      {
        code: 'npc_build_not_permitted',
        message: 'NPC builds must use finalizeNpcCharacterBuild.',
      },
    ])
  }
}

/**
 * Shared sheet assembly for PC and NPC finalizers. Returns an untyped object
 * without schema parse — each public finalizer validates against its own schema.
 */
export type AssembleCharacterBuildSheetOptions = {
  completeness?: CharacterBuildCompleteness
}

export function assembleCharacterBuildSheet(
  draft: CharacterBuilderDraft,
  context: CharacterBuildContext,
  options: AssembleCharacterBuildSheetOptions = {},
) {
  const completeness = options.completeness ?? 'full'
  const resolution = resolveCharacterBuild(draft, context, { completeness })
  const validation = validateCharacterBuild(draft, context, 'finalSubmit', {
    resolution,
    completeness,
  })
  if (!validation.ok) {
    throw new CharacterBuildFinalizationError(validation.issues)
  }

  const choiceSets = resolutionChoiceSets(resolution) ?? []
  const playableIndex = indexPlayableBuilderCatalog(context)

  const catalogIssues = resolveFinalizeCatalogIssues(draft, playableIndex, context)
  if (catalogIssues.length > 0) {
    throw new CharacterBuildFinalizationError(catalogIssues)
  }

  const loadoutResult = resolveCharacterBuildLoadout(draft, context, choiceSets)
  if (!loadoutResult.ok) {
    throw new CharacterBuildFinalizationError([loadoutFailureIssue(loadoutResult.reason)])
  }

  const {
    effectiveDraft,
    catalogIndex,
    characterClass,
    isClasslessLevelZero,
    proficiencies,
    equipment,
    wealth,
  } = loadoutResult.loadout
  const classId = effectiveDraft.class.classId
  const speciesId = effectiveDraft.species.speciesId!
  const abilityBreakdown = resolveBuilderAbilityScoreBreakdown(
    effectiveDraft,
    catalogIndex,
    context,
  )
  const abilityScores = requireEffectiveAbilityScores(abilityBreakdown, effectiveDraft)
  const levelZeroRules = context.characterCreationRules.levelZeroNpcs

  const maxHp = resolveBuilderMaxHitPoints(effectiveDraft, characterClass, {
    source: DEFAULT_BUILDER_HIT_POINT_SOURCE,
    levelZeroRules: isClasslessLevelZero ? levelZeroRules : undefined,
    constitutionScore: abilityScores.con,
  })

  const spells = isClasslessLevelZero
    ? []
    : mergeCharacterSpellEntries(
        mergeCharacterSpellEntries(
          assembleClassSpellcasting(effectiveDraft, context, choiceSets),
          assembleGrantedSpells(effectiveDraft, catalogIndex, characterClass!),
        ),
        assembleFeatGrantedSpells(effectiveDraft, choiceSets, catalogIndex, context),
      )

  const feats = assembleCharacterFeats(effectiveDraft, catalogIndex, context)

  return {
    name: effectiveDraft.identity.name!.trim(),
    imageKey: effectiveDraft.identity.imageKey,
    media: effectiveDraft.identity.media,
    rulesetId: context.rulesetId,
    classes: isClasslessLevelZero
      ? []
      : [
          {
            classId: classId!,
            level: effectiveDraft.class.level,
            ...(effectiveDraft.class.subclassId
              ? { subclassId: effectiveDraft.class.subclassId }
              : {}),
          },
        ],
    species: {
      id: speciesId,
      heritageId: effectiveDraft.species.heritageId,
    },
    alignment: effectiveDraft.identity.alignment!,
    gender: effectiveDraft.identity.gender!,
    xp: null,
    abilityScores,
    hitPoints: {
      base: maxHp,
      current: maxHp,
      temporary: 0,
    },
    proficiencies,
    spells,
    equipment,
    wealth,
    narrative: effectiveDraft.identity.narrative,
    feats,
  }
}

/**
 * Runs `finalSubmit` validation, then assembles and schema-validates a
 * `CreateCharacterInput`.
 *
 * Returns `CreateCharacterInput`, never a full `Character` — the API assigns
 * `id`, `userId`, and timestamps. Rejects NPC build contexts.
 */
export function finalizePcCharacterBuild(
  draft: CharacterBuilderDraft,
  context: CharacterBuildContext,
): CreateCharacterInput {
  assertPcFinalizationContext(context)

  const sheet = assembleCharacterBuildSheet(draft, context)
  return parseCreateCharacterInput({
    characterType: 'pc',
    ...sheet,
  })
}
