import { z } from 'zod'

import { overlayRestoreIdRows, overlaySlugList } from './lib/system-overlay/overlay-presets'
import { mergeSystemOverlayUpdateEnvelope } from './lib/system-overlay/system-overlay-update'
import { contentMetaSchema, slugSchema } from './lib/envelope'
import { contentStoredOverlayPatchSchema } from './lib/system-overlay/patch-document'
import {
  mediaBearingAuthoredContentBodySchema,
  mediaBearingDraftAuthoredContentBodySchema,
} from './lib/media/media-bearing-content'
import { creatureSizesDraftSchema, creatureSizesSchema } from '../vocab/creature-size'
import { creatureTypeSchema } from '../vocab/creature-type'
import { movementSpeedsDraftSchema, movementSpeedsSchema } from '../vocab/movement-mode'
import { contentNamedChoiceSchema } from './lib/grants/choice'
import {
  contentTraitSchema,
  contentGrantSchema,
  grantUnlockSchema,
  grantGroupSchema,
  grantGroupsSchema,
} from './lib/grants'
import { languageIdSchema } from '../vocab/language'
import { contentCampaignAccessSchema } from './lib/campaign-access/campaign-access'
import { speciesCharacterCreationSchema } from './species-character-creation'
import { speciesCultureConfigSchema } from './species-culture'
import { SPECIES_CONTENT_TYPE_TERM } from './lib/content-type-terms'
import { createDraftInputSchema, draftStoredSchema } from './lib/content-input-schemas'
import { refineHeritageOptionsRejectSave } from './lib/grants/save-content-trait-refinements'
import { refineSpeciesTraits } from './species-trait-refinements'

// ---------------------------------------------------------------------------
// Species — a playable people/ancestry. SRD-faithful prose lives in rich-text
// trait descriptions (HTML strings), while mechanical bits live in shared
// `grants`. Lineages/ancestries are embedded as optional `heritage` on the
// species body, not a separate content type.
// ---------------------------------------------------------------------------

// Re-export shared grant types for species authoring.
export {
  contentTraitSchema,
  contentGrantSchema,
  grantUnlockSchema,
  grantGroupSchema,
  grantGroupsSchema,
}
export type { ContentTrait, ContentGrant, GrantUnlock, GrantGroup, GrantGroups } from './lib/grants'

export const speciesBodyTraitSchema = contentTraitSchema.and(
  z.object({ available: z.boolean().optional() }),
)

export type SpeciesBodyTrait = z.infer<typeof speciesBodyTraitSchema>

export const speciesHeritageOptionSchema = contentTraitSchema.and(
  z.object({ campaignAccess: contentCampaignAccessSchema.partial().optional() }),
)

export type SpeciesHeritageOption = z.infer<typeof speciesHeritageOptionSchema>

/**
 * A player choice made at character creation (e.g. Elven Lineage, Draconic
 * Ancestry). Each option is a trait — prose plus the grants that option confers.
 * Wording like "lineage" vs "ancestry" lives in `name`, not a separate field.
 */
export const speciesHeritageSchema = contentNamedChoiceSchema.extend({
  options: overlayRestoreIdRows(speciesHeritageOptionSchema).min(1),
})

export type SpeciesHeritage = z.infer<typeof speciesHeritageSchema>

/** Draft heritage — options may be empty while authoring. */
export const speciesHeritageDraftSchema = contentNamedChoiceSchema.omit({ options: true }).extend({
  options: overlayRestoreIdRows(speciesHeritageOptionSchema).default([]),
})

export type SpeciesHeritageDraft = z.infer<typeof speciesHeritageDraftSchema>

// --- Species — editable body + stored shape ---------------------------------

/** The editable shape: what a form authors and what a patch overrides. */
export const speciesBodySchema = mediaBearingAuthoredContentBodySchema.extend({
  creatureType: creatureTypeSchema,
  /**
   * Permitted sizes. A character has one of these sizes. Choosing it in the
   * builder is not implemented — see apps/dashboard/docs/character-builder.md.
   */
  sizes: creatureSizesSchema,
  movement: movementSpeedsSchema,
  /** Only meaningful when `movement` includes fly speed. */
  hover: z.boolean().optional(),
  /**
   * Recommended language ids. They order origin language picks and do not expand
   * selectable pools. On the classless level-0 chassis they are granted when
   * `retainSpeciesLanguages` is enabled. They do not grant languages once a class applies.
   */
  languageAffinities: overlaySlugList(languageIdSchema).optional(),
  /** Cultural affiliation and naming capability for generator integration. */
  culture: speciesCultureConfigSchema.optional(),
  traits: overlayRestoreIdRows(speciesBodyTraitSchema),
  heritage: speciesHeritageSchema.optional(),
  /** Species-authored data consumed only when the campaign enables the matching rule. */
  characterCreation: speciesCharacterCreationSchema.optional(),
})

export type SpeciesBody = z.infer<typeof speciesBodySchema>

/** Draft save body — untitled name fallback; sizes/movement/heritage relaxed. */
export const speciesBodyDraftSchema = mediaBearingDraftAuthoredContentBodySchema(
  SPECIES_CONTENT_TYPE_TERM.label,
).extend({
  creatureType: creatureTypeSchema,
  sizes: creatureSizesDraftSchema,
  movement: movementSpeedsDraftSchema,
  hover: z.boolean().optional(),
  /** See {@link speciesBodySchema} `languageAffinities`. */
  languageAffinities: overlaySlugList(languageIdSchema).optional(),
  culture: speciesCultureConfigSchema.optional(),
  traits: overlayRestoreIdRows(speciesBodyTraitSchema).default([]),
  heritage: speciesHeritageDraftSchema.optional(),
  characterCreation: speciesCharacterCreationSchema.optional(),
})

export type SpeciesBodyDraft = z.infer<typeof speciesBodyDraftSchema>

/** Stored shape = ownership envelope + body. */
export const speciesSchema = contentMetaSchema.extend(speciesBodySchema.shape)
export type Species = z.infer<typeof speciesSchema>

/** Stored draft shape — relaxed body fields for in-progress homebrew. */
export const speciesDraftStoredSchema = draftStoredSchema(speciesBodyDraftSchema)
export type SpeciesDraft = z.infer<typeof speciesDraftStoredSchema>

// Homebrew authoring DTOs (forms). Server sets id/source/campaignId/timestamps.
const speciesPublishTraitRefinement = (
  input: { traits?: SpeciesBodyTrait[]; heritage?: { options?: Array<{ kind?: string }> } },
  ctx: Parameters<typeof refineSpeciesTraits>[1],
): void => {
  refineSpeciesTraits(input.traits ?? [], ctx, { publish: true })
  if (input.heritage?.options) {
    refineHeritageOptionsRejectSave(input.heritage.options, ctx, ['heritage', 'options'])
  }
}

export const createSpeciesInputSchema = speciesBodySchema
  .extend({ slug: slugSchema })
  .superRefine(speciesPublishTraitRefinement)
export type CreateSpeciesInput = z.infer<typeof createSpeciesInputSchema>

export const createSpeciesDraftInputSchema = createDraftInputSchema(speciesBodyDraftSchema)
export type CreateSpeciesDraftInput = z.infer<typeof createSpeciesDraftInputSchema>

export const updateSpeciesInputSchema = mergeSystemOverlayUpdateEnvelope(
  speciesBodySchema
    .partial()
    .extend({ slug: slugSchema.optional() })
    .superRefine((input, ctx) => {
      if (input.traits) refineSpeciesTraits(input.traits, ctx)
    }),
)
export type UpdateSpeciesInput = z.infer<typeof updateSpeciesInputSchema>

export const updateSpeciesDraftInputSchema = mergeSystemOverlayUpdateEnvelope(
  createSpeciesDraftInputSchema.partial(),
)
export type UpdateSpeciesDraftInput = z.infer<typeof updateSpeciesDraftInputSchema>

export const speciesPatchSchema = contentStoredOverlayPatchSchema
export type SpeciesPatch = z.infer<typeof speciesPatchSchema>
