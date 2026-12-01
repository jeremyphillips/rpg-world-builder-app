import { z } from 'zod'

import {
  resolutionSavingThrowMethodDraftSchema,
  resolutionSavingThrowMethodSchema,
} from '../resolution/save-method-schemas'

export {
  SAVE_DC_MIN,
  SAVE_DC_MAX,
  DEFAULT_FIXED_SAVE_DC,
  fixedSaveDcSchema,
  castingAbilitySchema,
  SAVE_METHOD_ABILITY_PROFICIENCY_DEFAULT,
  saveMethodDcSourceSchema,
  saveMethodDcSourceDraftSchema,
  type CastingAbility,
  type SaveMethodDcSource,
} from './dc-source-schema'

export const proseSavingThrowMethodPublishSchema = resolutionSavingThrowMethodSchema
export const proseSavingThrowMethodDraftSchema = resolutionSavingThrowMethodDraftSchema

export type ProseSavingThrowMethod = z.infer<typeof resolutionSavingThrowMethodSchema>
export type ProseSavingThrowMethodDraft = z.infer<typeof resolutionSavingThrowMethodDraftSchema>

/** Published prose saving throw. Failure and success stay authored text. */
export const savingThrowEffectSchema = z
  .object({
    method: resolutionSavingThrowMethodSchema,
    targets: z.string().trim().min(1),
    failure: z.string().trim().min(1),
    success: z.preprocess((value) => {
      if (typeof value !== 'string') return value
      const trimmed = value.trim()
      return trimmed.length > 0 ? trimmed : undefined
    }, z.string().min(1).optional()),
  })
  .strict()

export type SavingThrowEffect = z.infer<typeof savingThrowEffectSchema>

/** In-progress authoring. Fields stay optional until publish. */
export const savingThrowEffectDraftSchema = z
  .object({
    method: resolutionSavingThrowMethodDraftSchema.optional(),
    targets: z.string().optional(),
    failure: z.string().optional(),
    success: z.string().optional(),
  })
  .strict()

export type SavingThrowEffectDraft = z.infer<typeof savingThrowEffectDraftSchema>

function trimmedText(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

function dcSourceStarted(value: unknown): boolean {
  if (value == null || typeof value !== 'object' || Array.isArray(value)) return false
  const source = value as Record<string, unknown>
  return Boolean(source.kind || source.dc != null || source.castingAbility != null)
}

function methodStarted(value: unknown): boolean {
  if (value == null || typeof value !== 'object' || Array.isArray(value)) return false
  const method = value as Record<string, unknown>
  return Boolean(method.kind || method.ability || dcSourceStarted(method.dcSource))
}

/**
 * Drops a saving throw that has no authored content. A partial draft is kept.
 * Blank success is omitted.
 */
export function omitEmptySavingThrow(value: unknown): unknown {
  if (value == null || typeof value !== 'object' || Array.isArray(value)) return undefined
  const record = { ...(value as Record<string, unknown>) }
  const success = trimmedText(record.success)
  if (success) record.success = success
  else delete record.success
  const hasContent =
    methodStarted(record.method) ||
    Boolean(trimmedText(record.targets)) ||
    Boolean(trimmedText(record.failure)) ||
    Boolean(success)
  return hasContent ? record : undefined
}
