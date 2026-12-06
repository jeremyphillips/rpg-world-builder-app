import { z } from 'zod'

import { addCustomRefinementIssue } from '../../../../../lib/add-custom-refinement-issue'
import { grantGroupsSchema, type GrantGroup } from '../../../lib/grants/grants'
import { grantValidationMessages } from '../../../lib/grants/grant-messages'
import {
  savingThrowResolutionDraftSchema,
  savingThrowResolutionSchema,
} from '../../../lib/resolution/envelope/schema'
import { refineContentTemplateTrait } from '../trait-identity-refinements'
import { refineContentTraitSave } from './save-constraints'

/**
 * Returns true when `grantGroups` is eligible for the `grant` trait kind in the
 * atomic model: exactly one default group (no `unlock`) containing exactly one
 * sense, resistances, movement, or languages grant.
 */
export function isGrantGroupsEligible(groups: GrantGroup[]): boolean {
  if (groups.length !== 1) return false
  const [group] = groups
  if (group!.unlock !== undefined) return false
  if (group!.grants.length !== 1) return false
  const kind = group!.grants[0]!.kind
  return kind === 'sense' || kind === 'resistances' || kind === 'movement' || kind === 'languages'
}

export const CONTENT_TRAIT_KINDS = ['custom', 'grant', 'save', 'template'] as const

export const CONTENT_TRAIT_KIND_LABELS = {
  custom: 'Custom',
  grant: 'Grant',
  save: 'Saving throw',
  template: 'Template',
} as const satisfies Record<(typeof CONTENT_TRAIT_KINDS)[number], string>

export const contentTraitKindSchema = z.enum(CONTENT_TRAIT_KINDS)

export type ContentTraitKind = z.infer<typeof contentTraitKindSchema>

/**
 * Named trait or feature: SRD prose plus optional structured grant groups (hybrids).
 * Class/subclass features always use this variant.
 */
export const customContentTraitSchema = z.object({
  kind: z.literal('custom'),
  id: z.string().min(1), // unique within the parent record — enforced at the service layer
  name: z.string().min(1),
  /** Rich-text HTML faithful to the SRD wording (body only — no "Level N:" prefix). */
  description: z.string().optional(),
  /** Atomic grant groups — one group per unlock level. */
  grantGroups: grantGroupsSchema.optional(),
})

export type CustomContentTrait = z.infer<typeof customContentTraitSchema>

/**
 * Mechanics-only trait: display name and description are derived from `grantGroups`
 * unless overridden. The groups must pass {@link isGrantGroupsEligible}: exactly
 * one default group containing exactly one sense, resistance, movement bonus, or
 * language grant.
 */
export const grantContentTraitSchema = z
  .object({
    kind: z.literal('grant'),
    id: z.string().min(1),
    /** Atomic grant groups — the single source of truth for grant traits. */
    grantGroups: grantGroupsSchema,
    nameOverride: z.string().min(1).optional(),
    details: z.string().optional(),
  })
  .superRefine((val, ctx) => {
    if (!isGrantGroupsEligible(val.grantGroups)) {
      addCustomRefinementIssue(ctx, grantValidationMessages.grantTraitSingleAtomicGrant(), [
        'grantGroups',
      ])
    }
  })

export type GrantContentTrait = z.infer<typeof grantContentTraitSchema>

/**
 * Registry-backed trait. Mechanics resolve from `templateId` at read time.
 * Only config and display overrides are stored on the assignment.
 */
export const templateContentTraitSchema = z.object({
  kind: z.literal('template'),
  id: z.string().min(1),
  templateId: z.string().min(1),
  familyId: z.string().min(1).optional(),
  recognizedPresetId: z.string().min(1).optional(),
  config: z.unknown().optional(),
  nameOverride: z.string().min(1).optional(),
  /** Optional rich-text prose after generated template rules. */
  details: z.string().optional(),
})

export type TemplateContentTrait = z.infer<typeof templateContentTraitSchema>

/** Structured saving throw trait: name + shared resolution envelope + optional details. */
export const saveContentTraitSchema = z.object({
  kind: z.literal('save'),
  id: z.string().min(1),
  name: z.string().min(1),
  resolution: savingThrowResolutionSchema,
  details: z.string().optional(),
})

export type SaveContentTrait = z.infer<typeof saveContentTraitSchema>

export const saveContentTraitDraftSchema = z.object({
  kind: z.literal('save'),
  id: z.string().min(1),
  name: z.preprocess(
    (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value),
    z.string().min(1).optional(),
  ),
  resolution: savingThrowResolutionDraftSchema.optional(),
  details: z.string().optional(),
})

export type SaveContentTraitDraft = z.infer<typeof saveContentTraitDraftSchema>

const contentTraitUnionSchema = z.discriminatedUnion('kind', [
  customContentTraitSchema,
  grantContentTraitSchema,
  saveContentTraitSchema,
  templateContentTraitSchema,
])

/** Defaults missing `kind` to `custom` for legacy homebrew records. */
export function normalizeContentTrait(input: unknown): unknown {
  if (typeof input !== 'object' || input === null) return input
  let record = input as Record<string, unknown>
  if (typeof record.nameOverride === 'string') {
    const trimmed = record.nameOverride.trim()
    record = { ...record, nameOverride: trimmed.length > 0 ? trimmed : undefined }
  }
  if (record['kind'] !== undefined) return record
  return { ...record, kind: 'custom' }
}

/**
 * Universal building block for species traits and heritage options.
 * Class features extend {@link customContentTraitSchema} only.
 */
export const contentTraitSchema = z
  .preprocess(normalizeContentTrait, contentTraitUnionSchema)
  .superRefine((trait, ctx) => {
    if (trait.kind === 'save') {
      refineContentTraitSave(trait, ctx, { host: 'species' })
    }
    if (trait.kind === 'template') {
      refineContentTemplateTrait(trait, ctx)
    }
  })

export type ContentTrait = z.infer<typeof contentTraitSchema>
