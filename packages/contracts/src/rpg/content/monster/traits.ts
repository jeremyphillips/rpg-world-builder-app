import { z } from 'zod'

import { addCustomRefinementIssue } from '../../../lib/add-custom-refinement-issue'
import { entryProvenanceField } from '../../primitives/provenance'
import {
  monsterPresetTraitDraftSchema,
  monsterPresetTraitSchema,
} from './traits/presets/trait-preset-schema'
import { refineTemplateTraitIdentityFields } from '../creature/traits/trait-identity-refinements'
import { refineCreatureTraitTemplate } from '../creature/traits/validate'
import {
  customContentTraitSchema,
  normalizeContentTrait,
  saveContentTraitDraftSchema,
  saveContentTraitSchema,
  templateContentTraitSchema,
} from '../creature/traits/assignment/schema'
import { refineContentTraitSave } from '../creature/traits/assignment/save-constraints'
import { overlaySlugList } from '../lib/system-overlay/overlay-presets'
import { CUSTOM_TRAIT_RULES_TEXT_MESSAGE, monsterRichTextIsEmpty } from './action'

const monsterTraitAvailabilityFields = {
  available: z.boolean().optional(),
  onlyInFormIds: overlaySlugList(z.string().min(1)).optional(),
  ...entryProvenanceField,
}

const monsterCustomTraitSchema = customContentTraitSchema
  .extend({
    name: z.string('Name is required.').min(1),
    description: z.string().optional(),
    /** Present only on preset rows. An empty allowance keeps those rows off this branch. */
    definitionId: z.string().max(0).optional(),
    ...monsterTraitAvailabilityFields,
  })
  .superRefine((trait, ctx) => {
    const text = typeof trait.description === 'string' ? trait.description : ''
    if (text.length === 0 || monsterRichTextIsEmpty(text)) {
      addCustomRefinementIssue(ctx, CUSTOM_TRAIT_RULES_TEXT_MESSAGE, ['description'])
    }
  })

const monsterSaveTraitSchema = saveContentTraitSchema
  .extend({
    /** Present only on preset rows. An empty allowance keeps those rows off this branch. */
    definitionId: z.string().max(0).optional(),
    ...monsterTraitAvailabilityFields,
  })
  .superRefine((trait, ctx) => {
    refineContentTraitSave(trait, ctx, { host: 'monster' })
  })

const monsterTemplateTraitSchema = templateContentTraitSchema.extend(monsterTraitAvailabilityFields)

function refineMonsterTemplateTrait(
  trait: {
    kind?: string
    templateId?: unknown
    config?: unknown
    familyId?: string
    recognizedPresetId?: string
  },
  ctx: z.RefinementCtx,
): void {
  if (trait.kind !== 'template') return
  refineCreatureTraitTemplate(trait, ctx, { host: 'monster' })
  if (typeof trait.templateId === 'string') {
    refineTemplateTraitIdentityFields(
      {
        templateId: trait.templateId,
        familyId: trait.familyId,
        recognizedPresetId: trait.recognizedPresetId,
      },
      ctx,
      [],
    )
  }
}

const monsterAuthoredTraitSchema = z
  .preprocess(
    normalizeContentTrait,
    z.discriminatedUnion('kind', [
      monsterCustomTraitSchema,
      monsterSaveTraitSchema,
      monsterTemplateTraitSchema,
    ]),
  )
  .superRefine(refineMonsterTemplateTrait)

const monsterTraitUnion = z.union([monsterPresetTraitSchema, monsterAuthoredTraitSchema])

type TraitUnionIssue = {
  code: string
  path: PropertyKey[]
  message: string
  errors?: TraitUnionIssue[][]
}

function traitIssuePath(issue: TraitUnionIssue): PropertyKey[] {
  return Array.isArray(issue.path) ? issue.path : []
}

function traitIssuePenalty(issue: TraitUnionIssue): number {
  const key = traitIssuePath(issue)[0]
  if (key === 'preset' || key === 'definitionId') return 10
  if (key === 'kind' && issue.code === 'invalid_value') return 10
  if (issue.code === 'invalid_union' && issue.errors?.length) {
    return Math.min(...issue.errors.map(traitBranchPenalty))
  }
  return 1
}

function traitBranchPenalty(branch: TraitUnionIssue[]): number {
  return branch.reduce((sum, issue) => sum + traitIssuePenalty(issue), 0)
}

/** Keeps the closest variant's leaf issues instead of one collapsed union error. */
function flattenTraitIssues(
  issues: TraitUnionIssue[],
  prefix: PropertyKey[] = [],
): TraitUnionIssue[] {
  const flattened: TraitUnionIssue[] = []
  for (const issue of issues) {
    if (issue.code === 'invalid_union' && issue.errors?.length) {
      const best = [...issue.errors].sort(
        (left, right) => traitBranchPenalty(left) - traitBranchPenalty(right),
      )[0]
      flattened.push(...flattenTraitIssues(best ?? [], [...prefix, ...traitIssuePath(issue)]))
      continue
    }
    flattened.push({ ...issue, path: [...prefix, ...traitIssuePath(issue)] })
  }
  return flattened
}

/**
 * Preset rows stay a separate member so a `preset` id is not read as a custom trait.
 * Union failures keep the closest variant's field errors. The schema stays a union
 * so catalog JSON Schema generation can describe it.
 */
export const monsterTraitSchema = monsterTraitUnion

const traitUnionRun = monsterTraitSchema._zod.run.bind(monsterTraitSchema._zod)
monsterTraitSchema._zod.run = (payload, ctx) => {
  const result = traitUnionRun(payload, ctx)
  const apply = (next: typeof payload) => {
    if (next.issues.length === 0) return next
    next.issues = flattenTraitIssues(next.issues as TraitUnionIssue[]) as typeof next.issues
    return next
  }
  return result instanceof Promise ? result.then(apply) : apply(result)
}

const monsterCustomTraitDraftMemberSchema = z.object({
  kind: z.literal('custom'),
  id: z.string().min(1),
  name: z.preprocess(
    (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value),
    z.string().min(1).optional(),
  ),
  description: z.string().optional(),
  grantGroups: customContentTraitSchema.shape.grantGroups,
  ...monsterTraitAvailabilityFields,
})

const monsterSaveTraitDraftMemberSchema = saveContentTraitDraftSchema.extend(
  monsterTraitAvailabilityFields,
)

const monsterTemplateTraitDraftMemberSchema = z.object({
  kind: z.literal('template'),
  id: z.string().min(1),
  templateId: z.string().min(1).optional(),
  familyId: z.string().min(1).optional(),
  recognizedPresetId: z.string().min(1).optional(),
  config: z.unknown().optional(),
  nameOverride: z.preprocess(
    (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value),
    z.string().min(1).optional(),
  ),
  details: z.string().optional(),
  ...monsterTraitAvailabilityFields,
})

const monsterAuthoredTraitDraftMemberSchema = z.discriminatedUnion('kind', [
  monsterCustomTraitDraftMemberSchema,
  monsterSaveTraitDraftMemberSchema,
  monsterTemplateTraitDraftMemberSchema,
])

const monsterAuthoredTraitDraftSchema = z
  .preprocess(normalizeContentTrait, monsterAuthoredTraitDraftMemberSchema)
  .superRefine((trait, ctx) => {
    if (trait.kind !== 'template' || trait.templateId === undefined) return
    refineCreatureTraitTemplate(trait, ctx, { host: 'monster' })
  })

export const monsterTraitDraftSchema = z.union([
  monsterPresetTraitDraftSchema,
  monsterAuthoredTraitDraftSchema,
])

export type MonsterTraitDraft = z.infer<typeof monsterTraitDraftSchema>

export type ClassifiedMonsterTraitDraftRow =
  | {
      status: 'inapplicable'
      row: z.infer<typeof monsterCustomTraitDraftMemberSchema>
    }
  | {
      status: 'facing'
      branch: 'preset'
      row: z.infer<typeof monsterPresetTraitDraftSchema>
    }
  | {
      status: 'facing'
      branch: 'template'
      row: z.infer<typeof monsterTemplateTraitDraftMemberSchema>
    }
  | {
      status: 'facing'
      branch: 'save'
      row: z.infer<typeof monsterSaveTraitDraftMemberSchema>
    }
  | { status: 'invalid' }

/** Classify watched trait rows without `normalizeContentTrait` so malformed drafts stay invalid. */
export function classifyMonsterTraitDraftRow(row: unknown): ClassifiedMonsterTraitDraftRow {
  const preset = monsterPresetTraitDraftSchema.safeParse(row)
  if (preset.success) {
    return { status: 'facing', branch: 'preset', row: preset.data }
  }

  const authored = monsterAuthoredTraitDraftMemberSchema.safeParse(row)
  if (authored.success) {
    if (authored.data.kind === 'custom') {
      return { status: 'inapplicable', row: authored.data }
    }
    if (authored.data.kind === 'save') {
      return { status: 'facing', branch: 'save', row: authored.data }
    }
    return { status: 'facing', branch: 'template', row: authored.data }
  }

  return { status: 'invalid' }
}

export type MonsterTrait = z.infer<typeof monsterTraitSchema>
