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

import { persistedGrantGroupsFormSchema } from '../../lib/forms/grants/persisted-grant-form-schema'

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

function createFeatureRowBaseFormSchema(maxLevel: number = MAX_CHARACTER_LEVEL) {
  const levelField = campaignLevelSelectSchema(maxLevel)
  return z
    .object({
      id: z.string().min(1).optional(),
      kind: classFeatureKindSchema.optional(),
      name: z.string().min(1),
      intro: z.string().optional(),
      description: z.string().optional(),
      level: levelField,
      grantGroups: persistedGrantGroupsFormSchema,
    })
    .superRefine(refineFeatureRowGrantUnlockLevels)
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
  const levelField = campaignLevelSelectSchema(maxLevel)
  return z.object({
    id: z.string().min(1).optional(),
    kind: classFeatureKindSchema.optional(),
    name: z.string(),
    description: z.string().optional(),
    level: levelField,
    grantGroups: persistedGrantGroupsFormSchema,
    available: z.boolean().default(true),
    tables: z.array(contentTableSchema).default([]),
  })
}

export type FeatureRowParsedForm = z.output<ReturnType<typeof createFeatureRowFormSchema>>
export type FeatureRowRawForm = Omit<FeatureRowParsedForm, 'level'> & { level: string }
/** Raw store shape — select `level` values are strings. */
export type FeatureRowForm = FeatureRowRawForm

export type SubclassFeatureRowParsedForm = z.output<
  ReturnType<typeof createSubclassFeatureRowFormSchema>
>
export type SubclassFeatureRowRawForm = Omit<SubclassFeatureRowParsedForm, 'level'> & {
  level: string
}
export type SubclassFeatureRowForm = SubclassFeatureRowRawForm
