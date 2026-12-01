import { z } from 'zod'

import {
  savingThrowResolutionDraftSchema,
  savingThrowResolutionSchema,
} from '../../lib/resolution/schema'
import {
  savingThrowEffectDraftSchema,
  savingThrowEffectSchema,
} from '../../lib/saving-throw/schema'
import type { MonsterActionMode } from './shared-fragments'

export function saveResolutionSchema<M extends MonsterActionMode>(mode: M) {
  const published = savingThrowResolutionSchema
  const draft = savingThrowResolutionDraftSchema.optional()
  return (mode === 'draft' ? draft : published) as M extends 'draft'
    ? typeof draft
    : typeof published
}

export function savingThrowFieldSchema(mode: MonsterActionMode) {
  return mode === 'draft'
    ? savingThrowEffectDraftSchema.optional()
    : savingThrowEffectSchema.optional()
}

/** Rich-text shells such as `<p></p>` are not authored rules text. */
export const RULES_OR_SAVING_THROW_MESSAGE = 'Enter rules text or a saving throw.'

export function monsterRichTextIsEmpty(value: string): boolean {
  return (
    value
      .replace(/<br\s*\/?>/gi, '')
      .replace(/<[^>]+>/g, '')
      .replace(/&nbsp;/gi, ' ')
      .trim().length === 0
  )
}

type ProseSavingThrowPublishRow = z.infer<typeof savingThrowEffectSchema>
type ProseSavingThrowDraftRow = z.infer<typeof savingThrowEffectDraftSchema>

export type { ProseSavingThrowPublishRow, ProseSavingThrowDraftRow }
