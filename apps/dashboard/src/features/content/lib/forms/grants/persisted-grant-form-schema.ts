import {
  addCustomRefinementIssue,
  campaignLevelSchema,
  fieldValidationMessages,
  grantGroupsSchema,
  levelValidationMessages,
  MAX_CHARACTER_LEVEL,
  type GrantGroups,
} from '@rpg/contracts'
import { z } from 'zod'

const UNLOCK_LEVEL_FIELD_LABEL = 'Unlock level'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function omitEmptyControlValues(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(omitEmptyControlValues)
  if (!isRecord(value)) return value
  return Object.fromEntries(
    Object.entries(value)
      .filter(([, entry]) => entry !== '' && entry !== undefined)
      .map(([key, entry]) => [key, omitEmptyControlValues(entry)]),
  )
}

/** Empty controls express absence; retain both populated language constraints. */
export function grantFromPersistedFormValue(value: unknown): unknown {
  const grant = omitEmptyControlValues(value)
  if (!isRecord(grant) || grant.kind !== 'languageChoice') return grant
  for (const key of ['from', 'categories']) {
    const choices = grant[key]
    if (Array.isArray(choices) && choices.length === 0) delete grant[key]
  }
  return grant
}

function preprocessPersistedGrantGroups(input: unknown): unknown {
  if (!Array.isArray(input)) return input
  return [...input]
    .sort((left, right) => (left?.unlock?.level ?? 0) - (right?.unlock?.level ?? 0))
    .map((group) =>
      isRecord(group) && Array.isArray(group.grants)
        ? { ...group, grants: group.grants.map(grantFromPersistedFormValue) }
        : group,
    )
}

function resolveGrantUnlockLevelValidationMessage(level: unknown, maxLevel: number): string | null {
  const numeric = typeof level === 'number' ? level : Number(level)
  if (Number.isNaN(numeric)) {
    return fieldValidationMessages.invalidNumber()
  }

  const parsed = campaignLevelSchema(maxLevel).safeParse(numeric)
  if (parsed.success) {
    return null
  }

  const issue = parsed.error.issues[0]
  if (issue?.code === 'too_small') {
    return fieldValidationMessages.minNumber({ label: UNLOCK_LEVEL_FIELD_LABEL, min: 1 })
  }
  if (issue?.code === 'too_big') {
    if (maxLevel !== MAX_CHARACTER_LEVEL) {
      return levelValidationMessages.overCampaignMax({ maxLevel })
    }
    return fieldValidationMessages.maxNumber({ label: UNLOCK_LEVEL_FIELD_LABEL, max: maxLevel })
  }
  return fieldValidationMessages.integer({ label: UNLOCK_LEVEL_FIELD_LABEL })
}

/** Campaign-scoped unlock levels for persisted grant groups during content authoring. */
export function refinePersistedGrantGroupUnlockLevels(
  groups: GrantGroups,
  ctx: z.RefinementCtx,
  maxLevel: number,
  pathPrefix: (string | number)[] = [],
): void {
  for (const [index, group] of groups.entries()) {
    const unlockLevel = group.unlock?.level
    if (unlockLevel === undefined) continue

    const message = resolveGrantUnlockLevelValidationMessage(unlockLevel, maxLevel)
    if (message) {
      addCustomRefinementIssue(ctx, message, [...pathPrefix, index, 'unlock', 'level'])
    }
  }
}

/** Groups have no authored order beyond the canonical unlock order. */
export function createPersistedGrantGroupsFormSchema(maxLevel: number = MAX_CHARACTER_LEVEL) {
  return z
    .preprocess(preprocessPersistedGrantGroups, grantGroupsSchema.default([]))
    .superRefine((groups, ctx) => refinePersistedGrantGroupUnlockLevels(groups, ctx, maxLevel))
}

export const persistedGrantGroupsFormSchema = createPersistedGrantGroupsFormSchema()
