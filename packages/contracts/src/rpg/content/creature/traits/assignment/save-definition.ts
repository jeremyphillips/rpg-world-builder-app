import { z } from 'zod'

import {
  savingThrowResolutionDraftSchema,
  savingThrowResolutionSchema,
} from '../../../lib/resolution/envelope/schema'
import { createMechanicalDefinition } from '../../../preset-family/define-family'

const saveTraitPublishSchema = z.object({
  kind: z.literal('save'),
  name: z.string().min(1).optional(),
  resolution: savingThrowResolutionSchema,
})

const saveTraitDraftSchema = z.object({
  kind: z.literal('save'),
  name: z.string().optional(),
  resolution: savingThrowResolutionDraftSchema.optional(),
})

export const saveTraitMechanicalDefinition = createMechanicalDefinition({
  namespace: 'creature-trait',
  id: 'save',
  label: 'Saving throw',
  hosts: ['species', 'monster'],
  schemas: {
    publishSchema: saveTraitPublishSchema,
    draftSchema: saveTraitDraftSchema,
  },
  acquisitionTarget: { definition: 'content-trait', kind: 'save' },
})
