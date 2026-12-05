import { z } from 'zod'

import { overlayRestoreIdRows, overlaySlugList } from '../lib/system-overlay/overlay-presets'
import { mergeSystemOverlayUpdateEnvelope } from '../lib/system-overlay/system-overlay-update'
import { contentMetaSchema, slugSchema } from '../lib/envelope'
import { contentStoredOverlayPatchSchema } from '../lib/system-overlay/patch-document'
import {
  mediaBearingAuthoredContentBodySchema,
  mediaBearingDraftAuthoredContentBodySchema,
} from '../lib/media/media-bearing-content'
import { creatureSizesDraftSchema, creatureSizesSchema } from '../../vocab/creature-size'
import { creatureTypeSchema } from '../../vocab/creature-type'
import { movementSpeedsDraftSchema, movementSpeedsSchema } from '../../vocab/movement-mode'
import { contentNamedChoiceSchema } from '../lib/grants/choice'
import {
  contentTraitKindSchema,
  contentTraitSchema,
  customContentTraitSchema,
  grantContentTraitSchema,
  normalizeContentTrait,
  saveContentTraitDraftSchema,
  templateContentTraitSchema,
} from '../creature/traits/assignment/schema'
import { languageIdSchema } from '../../vocab/language'
import { contentCampaignAccessSchema } from '../lib/campaign-access/campaign-access'
import { speciesCharacterCreationSchema } from './character-creation'
import { speciesCultureConfigSchema } from './culture'
import { SPECIES_CONTENT_TYPE_TERM } from '../../primitives/content/content-type-terms'
import { createDraftInputSchema, draftStoredSchema } from '../lib/envelope/content-input-schemas'
import { HERITAGE_SAVE_TRAIT_REJECTED_MESSAGE } from '../creature/traits/assignment/save-constraints'
import { refineContentTemplateTrait } from '../creature/traits/trait-identity-refinements'
import { refineSpeciesTraits } from './trait-refinements'

// ---------------------------------------------------------------------------
// Species — a playable people/ancestry. SRD-faithful prose lives in rich-text
// trait descriptions (HTML strings), while mechanical bits live in shared
// `grants`. Lineages/ancestries are embedded as optional `heritage` on the
// species body, not a separate content type.
// ---------------------------------------------------------------------------

export * from './culture'
export * from './character-creation'
export * from './character-creation-messages'
export * from './trait-refinements'

export const speciesBodyTraitSchema = contentTraitSchema.and(
  z.object({ available: z.boolean().optional() }),
)

export type SpeciesBodyTrait = z.infer<typeof speciesBodyTraitSchema>

const speciesDraftTraitSchema = z
  .preprocess(
    normalizeContentTrait,
    z.discriminatedUnion('kind', [
      customContentTraitSchema,
      grantContentTraitSchema,
      saveContentTraitDraftSchema,
      templateContentTraitSchema.superRefine(refineContentTemplateTrait),
    ]),
  )
  .and(z.object({ available: z.boolean().optional() }))

const speciesHeritageOptionAccess = {
  campaignAccess: contentCampaignAccessSchema.partial().optional(),
}

export const speciesHeritageOptionSchema = contentTraitSchema.and(
  z.object({
    ...speciesHeritageOptionAccess,
    kind: contentTraitKindSchema
      .exclude(['save'], {
        error: (issue) =>
          issue.input === 'save' ? HERITAGE_SAVE_TRAIT_REJECTED_MESSAGE : undefined,
      })
      .optional(),
  }),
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
  options: overlayRestoreIdRows(
    contentTraitSchema.and(z.object(speciesHeritageOptionAccess)),
  ).default([]),
})

export type SpeciesHeritageDraft = z.infer<typeof speciesHeritageDraftSchema>

// --- Species — editable body + stored shape ---------------------------------

/** The editable shape: what a form authors and what a patch overrides. */
const speciesPublishedBodyShape = mediaBearingAuthoredContentBodySchema.extend({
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

function refinePublishedSpeciesBody(
  input: { traits?: SpeciesBodyTrait[] },
  ctx: z.RefinementCtx,
): void {
  if (input.traits) refineSpeciesTraits(input.traits, ctx, { publish: true })
}

export const speciesBodySchema = speciesPublishedBodyShape.superRefine(refinePublishedSpeciesBody)
export type SpeciesBody = z.infer<typeof speciesBodySchema>

/** Draft save body — untitled name fallback; sizes/movement/heritage relaxed. */
export const speciesBodyDraftSchema = mediaBearingDraftAuthoredContentBodySchema(
  SPECIES_CONTENT_TYPE_TERM.label,
).extend({
  ...speciesPublishedBodyShape.pick({
    creatureType: true,
    hover: true,
    languageAffinities: true,
    culture: true,
    characterCreation: true,
  }).shape,
  sizes: creatureSizesDraftSchema,
  movement: movementSpeedsDraftSchema,
  traits: overlayRestoreIdRows(speciesDraftTraitSchema).default([]),
  heritage: speciesHeritageDraftSchema.optional(),
})

export type SpeciesBodyDraft = z.infer<typeof speciesBodyDraftSchema>

/** Stored shape = ownership envelope + body. */
export const speciesSchema = contentMetaSchema
  .extend(speciesPublishedBodyShape.shape)
  .superRefine(refinePublishedSpeciesBody)
export type Species = z.infer<typeof speciesSchema>

/** Stored draft shape — relaxed body fields for in-progress homebrew. */
export const speciesDraftStoredSchema = draftStoredSchema(speciesBodyDraftSchema)
export type SpeciesDraft = z.infer<typeof speciesDraftStoredSchema>

// Homebrew authoring DTOs (forms). Server sets id/source/campaignId/timestamps.
export const createSpeciesInputSchema = speciesBodySchema.safeExtend({ slug: slugSchema })
export type CreateSpeciesInput = z.infer<typeof createSpeciesInputSchema>

export const createSpeciesDraftInputSchema = createDraftInputSchema(speciesBodyDraftSchema)
export type CreateSpeciesDraftInput = z.infer<typeof createSpeciesDraftInputSchema>

export const updateSpeciesInputSchema = mergeSystemOverlayUpdateEnvelope(
  speciesPublishedBodyShape
    .partial()
    .extend({ slug: slugSchema.optional() })
    .superRefine(refinePublishedSpeciesBody),
)
export type UpdateSpeciesInput = z.infer<typeof updateSpeciesInputSchema>

const speciesDraftUpdateShape = createSpeciesDraftInputSchema.partial().extend({
  // Zod applies nested defaults through partial(). An omitted patch key must stay omitted.
  sizes: z.undefined().or(speciesBodyDraftSchema.shape.sizes),
  movement: z.undefined().or(speciesBodyDraftSchema.shape.movement),
  traits: z.undefined().or(speciesBodyDraftSchema.shape.traits),
})
export const updateSpeciesDraftInputSchema =
  mergeSystemOverlayUpdateEnvelope(speciesDraftUpdateShape)
export type UpdateSpeciesDraftInput = z.infer<typeof updateSpeciesDraftInputSchema>

export const speciesPatchSchema = contentStoredOverlayPatchSchema
export type SpeciesPatch = z.infer<typeof speciesPatchSchema>
