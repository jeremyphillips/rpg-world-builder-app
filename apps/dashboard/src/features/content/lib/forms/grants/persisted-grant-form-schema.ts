import { grantGroupsSchema } from '@rpg/contracts'
import { z } from 'zod'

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

/** Groups have no authored order beyond the canonical unlock order. */
export const persistedGrantGroupsFormSchema = z.preprocess((input) => {
  if (!Array.isArray(input)) return input
  return [...input]
    .sort((left, right) => (left?.unlock?.level ?? 0) - (right?.unlock?.level ?? 0))
    .map((group) =>
      isRecord(group) && Array.isArray(group.grants)
        ? { ...group, grants: group.grants.map(grantFromPersistedFormValue) }
        : group,
    )
}, grantGroupsSchema.default([]))
