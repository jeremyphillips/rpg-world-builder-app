import { z } from 'zod'

import { usageBlockerSchema } from '../../../primitives/usage/usage-blocker'
import { EXPECTED_OVERLAY_VERSION_FIELD } from './system-overlay-update'

export const contentOverlayResetAvailabilitySchema = z.discriminatedUnion('status', [
  z.object({ status: z.literal('allowed') }),
  z.object({
    status: z.literal('blocked'),
    blockers: z.array(usageBlockerSchema),
  }),
])

export type ContentOverlayResetAvailability = z.infer<typeof contentOverlayResetAvailabilitySchema>

export const contentOverlayResetRequestSchema = z
  .object({
    [EXPECTED_OVERLAY_VERSION_FIELD]: z.string().min(1).nullable(),
  })
  .strict()

export type ContentOverlayResetRequest = z.infer<typeof contentOverlayResetRequestSchema>

export const contentOverlayResetResultSchema = z.object({
  postResetReferences: z.array(usageBlockerSchema).optional(),
  postResetReferenceScanFailed: z.literal(true).optional(),
  postResetWriteProjectionFailed: z.literal(true).optional(),
})

export type ContentOverlayResetResult = z.infer<typeof contentOverlayResetResultSchema>
