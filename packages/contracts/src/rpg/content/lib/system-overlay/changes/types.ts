import { z } from 'zod'

import type { OverlayReadDiagnostics } from '../overlay-failures'
import type { StoredOverlay } from '../stored'

import type { OverlayChangeSetIdentityContext } from './identity-context'

export const overlayChangeKindSchema = z.enum(['changed', 'added', 'removed'])
export const overlayChangeUnitSchema = z.enum(['value', 'row', 'order'])

export const overlayFieldChangeSchema: z.ZodType<OverlayFieldChange> = z.lazy(() =>
  z
    .object({
      path: z.string(),
      kind: overlayChangeKindSchema,
      rowId: z.string().optional(),
      seedValue: z.unknown().optional(),
      campaignValue: z.unknown().optional(),
      rowReplaced: z.boolean().optional(),
      fieldChanges: z.array(overlayFieldChangeSchema).optional(),
    })
    .strict(),
)

export type OverlayFieldChange = {
  path: string
  kind: 'changed' | 'added' | 'removed'
  rowId?: string
  seedValue?: unknown
  campaignValue?: unknown
  rowReplaced?: boolean
  fieldChanges?: OverlayFieldChange[]
}

const overlayChangeEntryBaseSchema = z.object({
  key: z.string().min(1),
  path: z.string(),
  kind: overlayChangeKindSchema,
  unit: overlayChangeUnitSchema,
})

export const overlayValueChangeEntrySchema = overlayChangeEntryBaseSchema.extend({
  unit: z.literal('value'),
  kind: z.literal('changed'),
  seedValue: z.unknown(),
  campaignValue: z.unknown(),
})

export const overlayRowChangeEntrySchema = overlayChangeEntryBaseSchema.extend({
  unit: z.literal('row'),
  kind: z.enum(['changed', 'added', 'removed']),
  rowId: z.string().min(1),
  idKey: z.enum(['id', 'entryId']),
  fieldChanges: z.array(overlayFieldChangeSchema).optional(),
  rowReplaced: z.boolean().optional(),
})

export const overlayOrderChangeEntrySchema = overlayChangeEntryBaseSchema.extend({
  unit: z.literal('order'),
  kind: z.literal('changed'),
  seedOrder: z.array(z.string()),
  campaignOrder: z.array(z.string()),
})

export const overlayChangeEntrySchema = z.discriminatedUnion('unit', [
  overlayValueChangeEntrySchema,
  overlayRowChangeEntrySchema,
  overlayOrderChangeEntrySchema,
])

export type OverlayValueChangeEntry = z.infer<typeof overlayValueChangeEntrySchema>
export type OverlayRowChangeEntry = z.infer<typeof overlayRowChangeEntrySchema>
export type OverlayOrderChangeEntry = z.infer<typeof overlayOrderChangeEntrySchema>
export type OverlayChangeEntry =
  | OverlayValueChangeEntry
  | OverlayRowChangeEntry
  | OverlayOrderChangeEntry

export const overlayChangeCountsSchema = z.object({
  changedValueCount: z.number().int().nonnegative(),
  changedItemCount: z.number().int().nonnegative(),
  reorderedListCount: z.number().int().nonnegative(),
  addedItemCount: z.number().int().nonnegative(),
  removedItemCount: z.number().int().nonnegative(),
  totalCount: z.number().int().nonnegative(),
})

export type OverlayChangeCounts = z.infer<typeof overlayChangeCountsSchema>

export const contentCustomizationStateSchema = z.enum(['unmodified', 'modified', 'unresolved'])
export type ContentCustomizationState = z.infer<typeof contentCustomizationStateSchema>

export const storedPatchPresenceSchema = z.enum(['none', 'present'])
export type StoredPatchPresence = z.infer<typeof storedPatchPresenceSchema>

export const contentCustomizationSummarySchema = z.object({
  state: contentCustomizationStateSchema,
  storedPatch: storedPatchPresenceSchema,
  hasDiagnostics: z.boolean(),
  counts: overlayChangeCountsSchema.nullable(),
  overlayVersion: z.string().nullable(),
})

export type ContentCustomizationSummary = z.infer<typeof contentCustomizationSummarySchema>

export type OverlayChangeSet = {
  entries: OverlayChangeEntry[]
  diagnostics: OverlayReadDiagnostics
  identityContext?: OverlayChangeSetIdentityContext
}

export type WalkTouchedOption = { touched: StoredOverlay | 'all' }
