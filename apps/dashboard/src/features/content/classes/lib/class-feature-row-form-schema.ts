import { z } from 'zod'
import {
  MAX_CHARACTER_LEVEL,
  type GrantGroups,
  addCustomRefinementIssue,
  campaignLevelSelectSchema,
  classFeatureKindSchema,
  classValidationMessages,
  contentTableSchema,
} from '@rpg/contracts'

import { createPersistedGrantGroupsFormSchema } from '../../lib/forms/grants/persisted-grant-form-schema'

function refineFeatureRowGrantUnlockLevels(
  row: { level: number; grantGroups: GrantGroups },
  ctx: z.RefinementCtx,
): void {
  for (const [index, group] of row.grantGroups.entries()) {
    const unlockLevel = group.unlock?.level
    if (unlockLevel !== undefined && unlockLevel < row.level) {
      addCustomRefinementIssue(
        ctx,
        classValidationMessages.grantGroupUnlockAfterFeatureLevel({
          unlockLevel,
          featureLevel: row.level,
        }),
        ['grantGroups', index, 'unlock', 'level'],
      )
    }
  }
}

/** Select values are strings in RHF; accepts coercible numeric parse input, outputs string level. */
function featureRowLevelFormSchema(maxLevel: number) {
  const levelSchema = campaignLevelSelectSchema(maxLevel)
  return z
    .union([z.string(), z.number()])
    .superRefine((value, ctx) => {
      const parsed = levelSchema.safeParse(value)
      if (!parsed.success) {
        for (const issue of parsed.error.issues) {
          addCustomRefinementIssue(ctx, issue.message, ['level'])
        }
      }
    })
    .transform((value) => String(levelSchema.parse(value)))
}

function refineFeatureRowGrantUnlockLevelsFromForm(
  row: { level: string; grantGroups: GrantGroups },
  ctx: z.RefinementCtx,
  maxLevel: number,
): void {
  const parsed = campaignLevelSelectSchema(maxLevel).safeParse(row.level)
  if (!parsed.success) return
  refineFeatureRowGrantUnlockLevels({ level: parsed.data, grantGroups: row.grantGroups }, ctx)
}

function createFeatureRowBaseFormSchema(maxLevel: number = MAX_CHARACTER_LEVEL) {
  return z
    .object({
      id: z.string().min(1).optional(),
      kind: classFeatureKindSchema.optional(),
      name: z.string().min(1),
      intro: z.string().optional(),
      description: z.string().optional(),
      level: featureRowLevelFormSchema(maxLevel),
      grantGroups: createPersistedGrantGroupsFormSchema(maxLevel),
    })
    .superRefine((row, ctx) => refineFeatureRowGrantUnlockLevelsFromForm(row, ctx, maxLevel))
}

/** Class feature row schema — includes campaign availability. */
export function createFeatureRowFormSchema(maxLevel: number = MAX_CHARACTER_LEVEL) {
  return createFeatureRowBaseFormSchema(maxLevel).extend({
    available: z.boolean().default(true),
    tables: z.array(contentTableSchema).default([]),
  })
}

/** Subclass feature rows omit campaign availability. */
export function createSubclassFeatureRowFormSchema(maxLevel: number = MAX_CHARACTER_LEVEL) {
  return createFeatureRowBaseFormSchema(maxLevel)
}

/** Draft feature row — name may be empty while authoring. */
export function createFeatureRowDraftFormSchema(maxLevel: number = MAX_CHARACTER_LEVEL) {
  return z
    .object({
      id: z.string().min(1).optional(),
      kind: classFeatureKindSchema.optional(),
      name: z.string(),
      description: z.string().optional(),
      level: featureRowLevelFormSchema(maxLevel),
      grantGroups: createPersistedGrantGroupsFormSchema(maxLevel),
      available: z.boolean().default(true),
      tables: z.array(contentTableSchema).default([]),
    })
    .superRefine((row, ctx) => refineFeatureRowGrantUnlockLevelsFromForm(row, ctx, maxLevel))
}

export type FeatureRowRawForm = z.output<ReturnType<typeof createFeatureRowFormSchema>>
/** Raw store shape — select `level` values are strings. */
export type FeatureRowForm = FeatureRowRawForm

/** Parsed feature row with numeric level for wire payloads. */
export type FeatureRowParsedForm = Omit<FeatureRowRawForm, 'level'> & { level: number }

export type SubclassFeatureRowRawForm = z.output<
  ReturnType<typeof createSubclassFeatureRowFormSchema>
>
export type SubclassFeatureRowForm = SubclassFeatureRowRawForm

export type SubclassFeatureRowParsedForm = Omit<SubclassFeatureRowRawForm, 'level'> & {
  level: number
}

export function parseFeatureRowLevel(
  level: string,
  maxLevel: number = MAX_CHARACTER_LEVEL,
): number {
  return campaignLevelSelectSchema(maxLevel).parse(level)
}

export function parseFeatureRowForm(
  row: FeatureRowRawForm & { id: string },
  maxLevel: number = MAX_CHARACTER_LEVEL,
): FeatureRowParsedForm & { id: string } {
  return { ...row, level: parseFeatureRowLevel(row.level, maxLevel) }
}

export function parseSubclassFeatureRowForm(
  row: SubclassFeatureRowRawForm & { id: string },
  maxLevel: number = MAX_CHARACTER_LEVEL,
): SubclassFeatureRowParsedForm & { id: string } {
  return { ...row, level: parseFeatureRowLevel(row.level, maxLevel) }
}
