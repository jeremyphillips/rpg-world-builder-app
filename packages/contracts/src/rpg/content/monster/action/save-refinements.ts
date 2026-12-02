import { z } from 'zod'

import {
  savingThrowResolutionDraftSchema,
  savingThrowResolutionSchema,
} from '../../lib/resolution/schema'
import type { MonsterActionMode } from './shared-fragments'

export function saveResolutionSchema<M extends MonsterActionMode>(mode: M) {
  const published = savingThrowResolutionSchema
  const draft = savingThrowResolutionDraftSchema.optional()
  return (mode === 'draft' ? draft : published) as M extends 'draft'
    ? typeof draft
    : typeof published
}

/** Rich-text shells such as `<p></p>` are not authored rules text. */
export const SPECIAL_ACTION_RULES_TEXT_MESSAGE = 'Enter rules text.'

/** Custom monster traits require authored rules text (prose saves removed in Phase 3). */
export const CUSTOM_TRAIT_RULES_TEXT_MESSAGE = 'Enter rules text.'

export function monsterRichTextIsEmpty(value: string): boolean {
  return (
    value
      .replace(/<br\s*\/?>/gi, '')
      .replace(/<[^>]+>/g, '')
      .replace(/&nbsp;/gi, ' ')
      .trim().length === 0
  )
}
