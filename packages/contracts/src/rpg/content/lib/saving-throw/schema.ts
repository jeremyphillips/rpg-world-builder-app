import { z } from 'zod'

import { addCustomRefinementIssue } from '../../../../lib/add-custom-refinement-issue'
import { abilitySchema } from '../../../vocab/ability'

export const SAVE_DC_MIN = 1
export const SAVE_DC_MAX = 40
export const DEFAULT_FIXED_SAVE_DC = 15

export const fixedSaveDcSchema = z
  .number()
  .int()
  .min(SAVE_DC_MIN, `Save DC must be at least ${SAVE_DC_MIN}.`)
  .max(SAVE_DC_MAX, `Save DC cannot exceed ${SAVE_DC_MAX}.`)

/** Ability used to calculate a spell save DC, or a shared spellcasting entry. */
export const castingAbilitySchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('ability'), ability: abilitySchema }),
  z.object({ kind: z.literal('shared'), entryId: z.string().min(1) }),
])

export type CastingAbility = z.infer<typeof castingAbilitySchema>

/** Default proficiency when an ability-based save DC source omits `proficient`. */
export const SAVE_METHOD_ABILITY_PROFICIENCY_DEFAULT = true as const

/** Authoring-time DC source on `EffectResolution.method` saving throws. */
export const saveMethodDcSourceSchema = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('fixed'),
    dc: fixedSaveDcSchema,
  }),
  z.object({
    kind: z.literal('ability'),
    ability: abilitySchema,
    proficient: z.boolean().default(SAVE_METHOD_ABILITY_PROFICIENCY_DEFAULT),
  }),
  z.object({
    kind: z.literal('spellcasting'),
    castingAbility: castingAbilitySchema,
  }),
  z.object({
    kind: z.literal('caster'),
  }),
])

export type SaveMethodDcSource = z.infer<typeof saveMethodDcSourceSchema>

const draftCastingAbilityInnerSchema = z.object({
  kind: z.enum(['ability', 'shared']).optional(),
  ability: abilitySchema.optional(),
  entryId: z.string().optional(),
})

/** In-progress save method DC source (partial until publish). */
export const saveMethodDcSourceDraftSchema = z
  .object({
    kind: z.enum(['fixed', 'ability', 'spellcasting', 'caster']).optional(),
    dc: fixedSaveDcSchema.optional(),
    ability: abilitySchema.optional(),
    proficient: z.boolean().optional(),
    castingAbility: draftCastingAbilityInnerSchema.optional(),
  })
  .optional()

export const proseSavingThrowMethodPublishSchema = z
  .object({
    kind: z.literal('saving-throw'),
    ability: abilitySchema,
    dcSource: saveMethodDcSourceSchema,
  })
  .strict()

export const proseSavingThrowMethodDraftSchema = z
  .object({
    kind: z.literal('saving-throw').optional(),
    ability: abilitySchema.optional(),
    dcSource: saveMethodDcSourceDraftSchema,
  })
  .strict()

export type ProseSavingThrowMethod = z.infer<typeof proseSavingThrowMethodPublishSchema>
export type ProseSavingThrowMethodDraft = z.infer<typeof proseSavingThrowMethodDraftSchema>

/**
 * @deprecated Prose hosts use `proseSavingThrowMethodPublishSchema` on `savingThrow.method`.
 * Removed in the save-model consolidation closure phase.
 */
export const savingThrowDcSourceSchema = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('fixed'),
    dc: fixedSaveDcSchema.default(DEFAULT_FIXED_SAVE_DC),
  }),
  z.object({ kind: z.literal('spellcasting'), castingAbility: castingAbilitySchema }),
])

export type SavingThrowDcSource = z.infer<typeof savingThrowDcSourceSchema>

function refinePublishedProseSavingThrow(
  row: {
    method: z.infer<typeof proseSavingThrowMethodPublishSchema>
    targets: string
    failure: string
    success?: string
  },
  ctx: z.RefinementCtx,
): void {
  if (row.method.kind !== 'saving-throw') {
    addCustomRefinementIssue(ctx, 'Saving throw method must be a saving throw.', ['method', 'kind'])
    return
  }
  if (!row.method.ability) {
    addCustomRefinementIssue(ctx, 'Target ability is required.', ['method', 'ability'])
  }
  if (!row.method.dcSource?.kind) {
    addCustomRefinementIssue(ctx, 'DC source is required.', ['method', 'dcSource', 'kind'])
    return
  }
  const source = row.method.dcSource
  if (source.kind === 'fixed' && source.dc == null) {
    addCustomRefinementIssue(ctx, 'Save DC is required.', ['method', 'dcSource', 'dc'])
  }
  if (source.kind === 'ability' && !source.ability) {
    addCustomRefinementIssue(ctx, 'DC ability is required.', ['method', 'dcSource', 'ability'])
  }
  if (source.kind === 'spellcasting' && !source.castingAbility?.kind) {
    addCustomRefinementIssue(ctx, 'Spellcasting ability is required.', [
      'method',
      'dcSource',
      'castingAbility',
    ])
  }
}

/** Published prose saving throw. Failure and success stay authored text. */
export const savingThrowEffectSchema = z
  .object({
    method: proseSavingThrowMethodPublishSchema,
    targets: z.string().trim().min(1),
    failure: z.string().trim().min(1),
    success: z.preprocess((value) => {
      if (typeof value !== 'string') return value
      const trimmed = value.trim()
      return trimmed.length > 0 ? trimmed : undefined
    }, z.string().min(1).optional()),
  })
  .strict()
  .superRefine(refinePublishedProseSavingThrow)

export type SavingThrowEffect = z.infer<typeof savingThrowEffectSchema>

const draftCastingAbilitySchema = draftCastingAbilityInnerSchema

/** In-progress authoring. Fields stay optional until publish. */
export const savingThrowEffectDraftSchema = z
  .object({
    method: proseSavingThrowMethodDraftSchema.optional(),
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
