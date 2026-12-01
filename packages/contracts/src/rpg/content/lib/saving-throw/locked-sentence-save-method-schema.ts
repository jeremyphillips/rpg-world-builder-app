import { z } from 'zod'

import { saveMethodDcSourceDraftSchema, saveMethodDcSourceSchema } from './schema'

function lockedSavingThrowMethodPublishSchema<const TAbility extends 'wis' | 'con'>(
  ability: TAbility,
) {
  return z
    .object({
      kind: z.literal('saving-throw'),
      ability: z.literal(ability),
      dcSource: saveMethodDcSourceSchema,
    })
    .strict()
}

function lockedSavingThrowMethodDraftSchema<const TAbility extends 'wis' | 'con'>(
  ability: TAbility,
) {
  return z
    .object({
      kind: z.literal('saving-throw').optional(),
      ability: z.literal(ability).optional(),
      dcSource: saveMethodDcSourceDraftSchema,
    })
    .strict()
}

export const fearAuraLockedSaveMethodPublishSchema = lockedSavingThrowMethodPublishSchema('wis')
export const fearAuraLockedSaveMethodDraftSchema = lockedSavingThrowMethodDraftSchema('wis')
export const stenchLockedSaveMethodPublishSchema = lockedSavingThrowMethodPublishSchema('con')
export const stenchLockedSaveMethodDraftSchema = lockedSavingThrowMethodDraftSchema('con')
