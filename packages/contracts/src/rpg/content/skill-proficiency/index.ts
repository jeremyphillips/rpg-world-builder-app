import { z } from 'zod'
import { abilitySchema } from '../../vocab/ability'

import { overlayOrderedList } from '../lib/system-overlay/overlay-presets'
import { mergeSystemOverlayUpdateEnvelope } from '../lib/system-overlay/system-overlay-update'
import { formatVocabularySlugLabel } from '../../vocab/format-slug-label'
import { getTermSentenceForm } from '../../vocab/types'
import { SKILL_PROFICIENCY_CONTENT_TYPE_TERM } from '../../primitives/content/content-type-terms'
import {
  createDraftInputSchema,
  createPublishInputSchema,
} from '../lib/envelope/content-input-schemas'
import { draftAuthoredContentBodySchema } from '../lib/envelope/draft-authored-content'
import { skillRefSchema } from '../../vocab/skill-ref'
import { contentBodyBaseSchema, contentMetaSchema } from '../lib/envelope'
import { contentStoredOverlayPatchSchema } from '../lib/system-overlay/patch-document'

// ---------------------------------------------------------------------------
// Skill references — skill proficiencies are a content type. Stored grants and
// class proficiency fields keep opaque slugs; resolved catalog rows provide
// labels, descriptions, and campaign patches at read/UI time.
// ---------------------------------------------------------------------------

export const skillSchema = skillRefSchema

export type SkillId = z.infer<typeof skillSchema>

/**
 * Returns the display name for a skill id.
 * Falls back to the raw id for homebrew/unknown skills.
 *
 * @example getSkillName('animal-handling') // → 'Animal Handling'
 */
export function getSkillName(id: string): string {
  return formatVocabularySlugLabel(id)
}

/** Counted noun phrase for generated skill prose. */
export function getSkillSentenceForm(id: string, count = 1, label = getSkillName(id)): string {
  return getTermSentenceForm({ label, description: '' }, count)
}

// ---------------------------------------------------------------------------
// Skill Proficiency — a single skill as a first-class catalog content type.
// Class↔skill edges are owned by class.characterCreation.proficiencies (see
// skill-class-association for inverse read helpers).
// ---------------------------------------------------------------------------

/** The editable shape: what a form authors and what a patch overrides. */
export const skillProficiencyBodySchema = contentBodyBaseSchema.extend({
  /** The ability score used when making this skill check (e.g. `str` for Athletics). */
  ability: abilitySchema,
  /** Concrete use-case phrases shown as a bulleted list on detail surfaces. */
  examples: overlayOrderedList(z.string().min(1)).min(1),
})

export type SkillProficiencyBody = z.infer<typeof skillProficiencyBodySchema>

/** Draft save body — untitled name fallback; ability and examples optional. */
export const skillProficiencyBodyDraftSchema = draftAuthoredContentBodySchema(
  SKILL_PROFICIENCY_CONTENT_TYPE_TERM.label,
).extend({
  ability: abilitySchema.optional(),
  examples: overlayOrderedList(z.string().min(1)).default([]),
})

export type SkillProficiencyBodyDraft = z.infer<typeof skillProficiencyBodyDraftSchema>

/** Stored shape = ownership envelope + body. */
export const skillProficiencySchema = contentMetaSchema.extend(skillProficiencyBodySchema.shape)
export type SkillProficiency = z.infer<typeof skillProficiencySchema>

/** Stored draft shape — relaxed body fields for in-progress homebrew. */
export const skillProficiencyDraftStoredSchema = contentMetaSchema.extend(
  skillProficiencyBodyDraftSchema.shape,
)
export type SkillProficiencyDraft = z.infer<typeof skillProficiencyDraftStoredSchema>

// Homebrew authoring DTOs (forms). Server sets id/source/campaignId/timestamps.
export const createSkillProficiencyInputSchema = createPublishInputSchema(
  skillProficiencyBodySchema,
)
export type CreateSkillProficiencyInput = z.infer<typeof createSkillProficiencyInputSchema>

export const createSkillProficiencyDraftInputSchema = createDraftInputSchema(
  skillProficiencyBodyDraftSchema,
)
export type CreateSkillProficiencyDraftInput = z.infer<
  typeof createSkillProficiencyDraftInputSchema
>

export const updateSkillProficiencyInputSchema = mergeSystemOverlayUpdateEnvelope(
  createSkillProficiencyInputSchema.partial(),
)
export type UpdateSkillProficiencyInput = z.infer<typeof updateSkillProficiencyInputSchema>

export const updateSkillProficiencyDraftInputSchema = mergeSystemOverlayUpdateEnvelope(
  createSkillProficiencyDraftInputSchema.partial(),
)
export type UpdateSkillProficiencyDraftInput = z.infer<
  typeof updateSkillProficiencyDraftInputSchema
>

export const skillProficiencyPatchSchema = contentStoredOverlayPatchSchema
export type SkillProficiencyPatch = z.infer<typeof skillProficiencyPatchSchema>
