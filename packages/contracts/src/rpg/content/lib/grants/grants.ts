import { z } from 'zod'
import { addCustomRefinementIssue } from '../../../../lib/add-custom-refinement-issue'

import {
  overlayOrderedList,
  overlayRestoreIdRows,
  overlaySlugList,
} from '../system-overlay/overlay-presets'

import { contentPoolChoiceSchema } from './choice'
import { abilitySchema } from '../../../vocab/ability'
import {
  getDamageTypeLabel,
  getDamageTypeSentenceForm,
  damageTypeIdSchema,
  DAMAGE_TYPE_TERM,
} from '../../../vocab/damage/vocabulary'
import { getTermSentenceForm, type VocabularyTerm } from '../../../vocab/types'
import { absoluteLevelSchema } from '../../../primitives/level'
import {
  movementGrantIncreaseSchema,
  movementGrantMatchSchema,
  movementGrantSetSchema,
} from '../../../vocab/movement-mode'
import { getSenseSentenceForm, senseSchema } from '../../../vocab/sense'
import { formatLimitedUseSentence } from '../../../primitives/limited-use'
import { featCategorySchema, getFeatCategorySentenceForm } from '../../../vocab/feat'
import {
  presentSpellReferenceDisplayName,
  type SpellReferenceResolution,
  spellReferenceSchema,
} from '../../spell/spell-reference'
import { spellGrantAvailabilitySchema } from '../../../vocab/spell/grant-availability'
import { spellGrantCastingSchema } from '../../../vocab/spell/grant-casting'
import { getSpellGrantAvailabilityEntry } from '../../../vocab/spell/grant-availability'
import {
  getLanguageCategorySentenceForm,
  getLanguageLabel,
  getLanguageProficiencySentenceForm,
  getLanguageSentenceForm,
  languageCategorySchema,
  languageIdSchema,
  LANGUAGE_TERM,
} from '../../../vocab/language'
import { equipmentGrantSchema } from './equipment-grant'
import { grantRowIdSchema } from './grant-row-id'
import { grantValidationMessages } from './grant-messages'
import {
  savingThrowResolutionDraftSchema,
  savingThrowResolutionSchema,
} from '../resolution/envelope/schema'
import { refineContentTraitSave } from './save-content-trait-refinements'
import {
  armorTrainingGrantSchema,
  skillProficiencyGrantSchema,
  toolProficiencyGrantSchema,
  weaponProficiencyGrantSchema,
} from './proficiency-grant'
import { joinNaturalList } from '../../../primitives/prose'
import {
  creatureRollAdjustmentSchema,
  creatureSaveOutcomeOverrideSchema,
} from '../../creature/traits/effects'
import { refineTemplateTraitIdentityFields } from '../../creature/traits/trait-identity-refinements'
import { refineCreatureTraitTemplate } from '../../creature/traits/validate'

// ---------------------------------------------------------------------------
// Content grants — shared mechanical payload for species traits, class features,
// subclass features, and feat-choice features. Optional fields only; no rules engine.
// Player choices (e.g. "choose two skills") stay in rich-text descriptions.
// ---------------------------------------------------------------------------

// --- Language choices --------------------------------------------------------

/**
 * A language choice grant from a constrained pool.
 *
 * Fixed languages use `contentGrants.languages`. Choice grants use this shape so
 * class features such as Rogue's Thieves' Cant can grant one fixed language plus
 * an additional pick from the character-creation language tables.
 */
export const languageChoiceGrantSchema = contentPoolChoiceSchema
  .extend({
    from: overlaySlugList(languageIdSchema).min(1).optional(),
    categories: overlaySlugList(languageCategorySchema).min(1).optional(),
  })
  .superRefine((val, ctx) => {
    if (val.from === undefined && val.categories === undefined) {
      addCustomRefinementIssue(ctx, grantValidationMessages.languageChoicePoolRequired(), ['from'])
    }
  })

export type LanguageChoiceGrant = z.infer<typeof languageChoiceGrantSchema>

export function formatLanguageGrantSentence(
  languageIds: readonly string[],
  resolveLabel: (id: string) => string = (id) => getLanguageSentenceForm(id),
): string {
  return `Character knows ${joinNaturalList(languageIds.map(resolveLabel))}.`
}

function formatCompactVocabularyGrant(
  ids: readonly string[],
  resolveLabel: (id: string) => string | undefined,
  term: VocabularyTerm,
  formatResolved: (labels: string[]) => string,
): string {
  const labels = ids.map(resolveLabel).filter((label) => label !== undefined)
  const parts = []
  if (labels.length > 0) parts.push(formatResolved(labels))
  if (labels.length < ids.length) parts.push(`${term.label} reference unavailable`)
  return parts.join(', ')
}

/** Compact summary label: "Common language", "Common, Elvish languages", etc. */
export function formatLanguageGrantCompact(
  languageIds: readonly string[],
  resolveLabel: (id: string) => string | undefined = getLanguageLabel,
): string {
  return formatCompactVocabularyGrant(
    languageIds,
    resolveLabel,
    LANGUAGE_TERM,
    (labels) => `${labels.join(', ')} ${getLanguageProficiencySentenceForm(labels.length)}`,
  )
}

export function formatLanguageChoiceGrantSentence(grant: LanguageChoiceGrant): string {
  const languageWord = getLanguageProficiencySentenceForm(grant.choose ?? 1)
  if (grant.from?.length) {
    return `Character chooses ${grant.choose} ${languageWord} from ${joinNaturalList(
      grant.from.map((id) => getLanguageSentenceForm(id)),
    )}.`
  }
  if (grant.categories?.length) {
    return `Character chooses ${grant.choose} ${languageWord} from ${joinNaturalList(
      grant.categories.map((category) => getLanguageCategorySentenceForm(category, 2)),
    )}.`
  }
  return `Character chooses ${grant.choose} ${languageWord}.`
}

// --- Feat choices -----------------------------------------------------------

/**
 * A feat pick granted by a class feature, subclass feature, or species trait.
 * Pool is filtered by `category`; Epic Boon features may expand via `allowAnyQualifying`.
 */
export const featChoiceGrantSchema = z
  .object({
    category: featCategorySchema,
    choose: z.number().int().min(1).default(1),
    /** Epic Boon / ASI: category default **or** any feat the character qualifies for. */
    allowAnyQualifying: z.boolean().optional(),
    /** Fighter Fighting Style: may replace on later class levels. */
    replaceable: z.boolean().optional(),
    /** Feat slugs surfaced as recommendations in the character builder (not prose). */
    recommendedFeatIds: overlaySlugList(z.string().min(1)).optional(),
  })
  .superRefine((val, ctx) => {
    if (val.allowAnyQualifying && val.category !== 'epic-boon' && val.category !== 'general') {
      addCustomRefinementIssue(ctx, grantValidationMessages.allowAnyQualifyingCategoryOnly(), [
        'allowAnyQualifying',
      ])
    }
  })

export type FeatChoiceGrant = z.infer<typeof featChoiceGrantSchema>

export function formatFeatChoiceGrantSentence(grant: FeatChoiceGrant): string {
  const featForm = getFeatCategorySentenceForm(grant.category, grant.choose)
  return `Character chooses ${grant.choose} ${featForm}.`
}

export function formatSenseGrantSentence(
  sense: z.infer<typeof senseSchema>,
  label = getSenseSentenceForm(sense.type),
): string {
  return `Character gains ${label} with a range of ${sense.range} feet.`
}

function formatDamageTypeGrantChoices(
  damageTypes: readonly string[],
  resolveLabel?: (id: string) => string | undefined,
): string | undefined {
  const phrases = damageTypes.map((id) => {
    if (!resolveLabel) return getDamageTypeSentenceForm(id)
    const label = resolveLabel(id)
    return label ? getDamageTypeSentenceForm(id, 1, label) : undefined
  })
  if (phrases.some((phrase) => phrase === undefined)) return undefined
  return joinNaturalList(phrases.filter((phrase) => phrase !== undefined))
}

export function formatDamageTypeGrantSentence(
  damageTypes: readonly string[],
  resolveLabel?: (id: string) => string | undefined,
): string {
  const choices = formatDamageTypeGrantChoices(damageTypes, resolveLabel)
  return choices === undefined ? '' : `Character chooses from ${choices}.`
}

/** Compact summary label: "Acid damage type", "Fire and Cold damage types", etc. */
export function formatDamageTypeGrantCompact(
  damageTypes: readonly string[],
  resolveLabel: (id: string) => string | undefined = getDamageTypeLabel,
): string {
  return formatCompactVocabularyGrant(
    damageTypes,
    resolveLabel,
    DAMAGE_TYPE_TERM,
    (labels) =>
      `${joinNaturalList(labels)} ${getTermSentenceForm(DAMAGE_TYPE_TERM, labels.length)}`,
  )
}

export function formatResistanceGrantSentence(
  damageTypes: readonly string[],
  resolveLabel?: (id: string) => string | undefined,
): string {
  const choices = formatDamageTypeGrantChoices(damageTypes, resolveLabel)
  return choices === undefined ? '' : `Character gains Resistance to ${choices}.`
}

/** Compact summary label: "Acid resistance", "Fire and Cold resistance", etc. */
export function formatResistanceGrantCompact(
  damageTypes: readonly string[],
  resolveLabel: (id: string) => string | undefined = getDamageTypeLabel,
): string {
  return formatCompactVocabularyGrant(
    damageTypes,
    resolveLabel,
    DAMAGE_TYPE_TERM,
    (labels) => `${joinNaturalList(labels)} resistance`,
  )
}

// ---------------------------------------------------------------------------
// Atomic content grants — discriminated union model
//
// Each variant is level-less: the timing lives in the enclosing `GrantGroup.unlock`.
// The `kind` field discriminates the union. Unlock kind (class level vs. character
// level) is implicit from the container — class/subclass features use class level;
// species traits use character level.
// ---------------------------------------------------------------------------

/** A single special sense granted by a trait or feature. */
const senseContentGrantSchema = senseSchema.extend({
  id: grantRowIdSchema,
  kind: z.literal('sense'),
})

/** Damage resistance grant. */
const resistancesContentGrantSchema = z.object({
  id: grantRowIdSchema,
  kind: z.literal('resistances'),
  damageTypes: overlaySlugList(damageTypeIdSchema).min(1),
})

/** Chosen damage type(s) — e.g. a Dragonborn's breath or a Goliath's ancestry. */
const damageTypeContentGrantSchema = z.object({
  id: grantRowIdSchema,
  kind: z.literal('damageType'),
  damageTypes: overlaySlugList(damageTypeIdSchema).min(1),
})

/** Movement grant — set, increase, or match speed for a movement mode. */
const movementContentGrantSchema = z.discriminatedUnion('operation', [
  movementGrantSetSchema.extend({ id: grantRowIdSchema, kind: z.literal('movement') }),
  movementGrantIncreaseSchema.extend({ id: grantRowIdSchema, kind: z.literal('movement') }),
  movementGrantMatchSchema.extend({ id: grantRowIdSchema, kind: z.literal('movement') }),
])

/** Weapon proficiency grant — fixed weapons/categories or a pool choice. */
const weaponProficiencyContentGrantSchema = z.object({
  id: grantRowIdSchema,
  kind: z.literal('weaponProficiency'),
  grant: weaponProficiencyGrantSchema,
})

/** Tool proficiency grant — fixed tools/categories or a pool choice. */
const toolProficiencyContentGrantSchema = z.object({
  id: grantRowIdSchema,
  kind: z.literal('toolProficiency'),
  grant: toolProficiencyGrantSchema,
})

/** Skill proficiency grant — fixed skills or a pool choice. */
const skillProficiencyContentGrantSchema = z.object({
  id: grantRowIdSchema,
  kind: z.literal('skillProficiency'),
  grant: skillProficiencyGrantSchema,
})

/** Armor training grant — fixed armor/categories or a pool choice. */
const armorTrainingContentGrantSchema = z.object({
  id: grantRowIdSchema,
  kind: z.literal('armorTraining'),
  grant: armorTrainingGrantSchema,
})

/** Fixed language grant. */
const languagesContentGrantSchema = z.object({
  id: grantRowIdSchema,
  kind: z.literal('languages'),
  languageIds: overlaySlugList(languageIdSchema).min(1),
})

/** Language choice from a constrained pool. */
const languageChoiceContentGrantSchema = z
  .object({
    id: grantRowIdSchema,
    kind: z.literal('languageChoice'),
    choose: z.number().int().min(1).default(1),
    from: overlaySlugList(languageIdSchema).min(1).optional(),
    categories: overlaySlugList(languageCategorySchema).min(1).optional(),
  })
  .superRefine((val, ctx) => {
    if (val.from === undefined && val.categories === undefined) {
      addCustomRefinementIssue(ctx, grantValidationMessages.languageChoicePoolRequired(), ['from'])
    }
  })

/** Feat pick from a filtered pool. */
const featChoiceContentGrantSchema = z
  .object({
    id: grantRowIdSchema,
    kind: z.literal('featChoice'),
    category: featCategorySchema,
    choose: z.number().int().min(1).default(1),
    allowAnyQualifying: z.boolean().optional(),
    replaceable: z.boolean().optional(),
    recommendedFeatIds: overlaySlugList(z.string().min(1)).optional(),
  })
  .superRefine((val, ctx) => {
    if (val.allowAnyQualifying && val.category !== 'epic-boon' && val.category !== 'general') {
      addCustomRefinementIssue(ctx, grantValidationMessages.allowAnyQualifyingCategoryOnly(), [
        'allowAnyQualifying',
      ])
    }
  })

/** Single equipment grant (a granted item or a pool choice). */
const equipmentContentGrantSchema = z.object({
  id: grantRowIdSchema,
  kind: z.literal('equipment'),
  grant: equipmentGrantSchema,
})

/** Advantage or disadvantage on a closed set of rolls, optionally limited by circumstance. */
const rollAdjustmentContentGrantSchema = creatureRollAdjustmentSchema.extend({
  id: grantRowIdSchema,
  kind: z.literal('rollAdjustment'),
})

/** Replace a failed saving throw with a success, limited by rest-based uses. */
const saveOutcomeOverrideContentGrantSchema = creatureSaveOutcomeOverrideSchema.extend({
  id: grantRowIdSchema,
  kind: z.literal('saveOutcomeOverride'),
})

/**
 * Spells granted by a trait or feature at a given unlock level.
 *
 * - `availability` — always on the prepared list; cast with normal slots.
 * - `casting` — slotless casting. `limitedUse` is the rest-based cadence; omit it for at will.
 */
const spellsContentGrantSchema = z
  .object({
    id: grantRowIdSchema,
    kind: z.literal('spells'),
    ability: abilitySchema,
    spellIds: overlaySlugList(spellReferenceSchema).min(1),
    availability: spellGrantAvailabilitySchema.optional(),
    casting: spellGrantCastingSchema.optional(),
  })
  .strict()
  .superRefine((val, ctx) => {
    if (val.availability === undefined && val.casting === undefined) {
      addCustomRefinementIssue(
        ctx,
        grantValidationMessages.spellsGrantRequiresAvailabilityOrCasting(),
        ['availability'],
      )
    }

    if (val.casting?.allowsSlotCasting === true && val.availability === undefined) {
      addCustomRefinementIssue(
        ctx,
        grantValidationMessages.spellsGrantSlotCastingRequiresAvailability(),
        ['casting', 'allowsSlotCasting'],
      )
    }
  })

export type SpellsContentGrant = z.infer<typeof spellsContentGrantSchema>

function spellNamesFromGrantResolutions(
  resolutions: readonly SpellReferenceResolution[],
): string[] {
  return resolutions.map(presentSpellReferenceDisplayName)
}

function formatSpellsGrantSentenceWithNames(
  grant: SpellsContentGrant,
  names: readonly string[],
): string {
  const spellList = joinNaturalList([...names])
  const hasAvailability = grant.availability === 'always_prepared'
  const cadence = grant.casting ? formatLimitedUseSentence(grant.casting.limitedUse) : undefined

  if (hasAvailability && cadence) {
    const availabilityLabel =
      getSpellGrantAvailabilityEntry('always_prepared')?.sentence?.plural ?? 'always prepared'
    return `Character has ${spellList} ${availabilityLabel} and can cast ${spellList} ${cadence} without a spell slot.`
  }

  if (hasAvailability) {
    return `Character has ${spellList} always prepared.`
  }

  if (cadence) {
    return `Character can cast ${spellList} ${cadence}.`
  }

  return `Character gains ${spellList}.`
}

/** Human-readable summary for spell grants in trait and feature summaries. */
export function formatSpellsGrantSentence(
  grant: SpellsContentGrant,
  resolveSpellName?: (id: string) => string | undefined,
): string {
  const names = grant.spellIds.map((id) => resolveSpellName?.(id) ?? id)
  return formatSpellsGrantSentenceWithNames(grant, names)
}

/** Spell grant summary from pre-resolved catalog outcomes — preferred for dashboard UI. */
export function formatSpellsGrantSentenceFromResolutions(
  grant: SpellsContentGrant,
  resolutions: readonly SpellReferenceResolution[],
): string {
  return formatSpellsGrantSentenceWithNames(grant, spellNamesFromGrantResolutions(resolutions))
}

/**
 * Atomic, level-less content grant discriminated by `kind`.
 * Place grants inside `GrantGroup.grants`; the group's `unlock` carries timing.
 */
export const contentGrantSchema = z.discriminatedUnion('kind', [
  senseContentGrantSchema,
  resistancesContentGrantSchema,
  damageTypeContentGrantSchema,
  movementContentGrantSchema,
  weaponProficiencyContentGrantSchema,
  toolProficiencyContentGrantSchema,
  skillProficiencyContentGrantSchema,
  armorTrainingContentGrantSchema,
  languagesContentGrantSchema,
  languageChoiceContentGrantSchema,
  featChoiceContentGrantSchema,
  equipmentContentGrantSchema,
  spellsContentGrantSchema,
  rollAdjustmentContentGrantSchema,
  saveOutcomeOverrideContentGrantSchema,
])

export type ContentGrant = z.infer<typeof contentGrantSchema>

// ---------------------------------------------------------------------------
// Grant groups — `{ unlock?, grants: ContentGrant[] }` wrappers
//
// The wrapper owns *when* grants are received; atomic grants own *what* and
// remain level-less. Unlock kind is implicit from container (see `contentGrantSchema`).
// ---------------------------------------------------------------------------

/**
 * When a set of grants unlocks. The `level` is in class levels for class/subclass
 * features and in character levels for species traits.
 *
 * Kept as an object (not a bare number) to allow future conditional unlock types.
 */
export const grantUnlockSchema = z.object({ level: absoluteLevelSchema })

export type GrantUnlock = z.infer<typeof grantUnlockSchema>

/**
 * A set of grants that unlock at the same time.
 * A group without `unlock` is the *default group* — granted when the trait/feature
 * is first gained: the feature level for class/subclass features; level 1 / when
 * the trait is gained for species traits.
 */
export const grantGroupSchema = z.object({
  unlock: grantUnlockSchema
    .optional()
    .describe(
      'When this group unlocks. Omit for the default group (granted when the trait or feature is first gained).',
    ),
  grants: overlayRestoreIdRows(contentGrantSchema)
    .min(1)
    .describe('Atomic grants that unlock together. At least one grant is required.'),
})

export type GrantGroup = z.infer<typeof grantGroupSchema>

/**
 * Canonical grant groups array. The stored shape must satisfy:
 * - At most one default group (no `unlock`).
 * - Unique unlock levels.
 * - Default group is the first element (if present), followed by ascending levels.
 *
 * Use {@link normalizeGrantGroups} to produce a canonical array before storing.
 */
export const grantGroupsSchema = overlayOrderedList(grantGroupSchema).superRefine((groups, ctx) => {
  const seenGrantRowIds = new Set<string>()
  for (const group of groups) {
    for (const grant of group.grants) {
      if (seenGrantRowIds.has(grant.id)) {
        addCustomRefinementIssue(ctx, grantValidationMessages.grantRowIdsUnique())
        return
      }
      seenGrantRowIds.add(grant.id)
    }
  }

  const defaultIndexes = groups.reduce<number[]>((acc, g, i) => {
    if (g.unlock === undefined) acc.push(i)
    return acc
  }, [])

  if (defaultIndexes.length > 1) {
    addCustomRefinementIssue(ctx, grantValidationMessages.atMostOneDefaultGrantGroup())
    return
  }

  if (defaultIndexes.length === 1 && defaultIndexes[0] !== 0) {
    addCustomRefinementIssue(ctx, grantValidationMessages.defaultGrantGroupMustBeFirst())
    return
  }

  const levelGroups = groups.filter((g) => g.unlock !== undefined)
  const levels = levelGroups.map((g) => g.unlock!.level)

  if (new Set(levels).size !== levels.length) {
    addCustomRefinementIssue(ctx, grantValidationMessages.grantGroupUnlockLevelsUnique())
    return
  }

  for (let i = 1; i < levelGroups.length; i++) {
    if (levelGroups[i]!.unlock!.level <= levelGroups[i - 1]!.unlock!.level) {
      addCustomRefinementIssue(ctx, grantValidationMessages.grantGroupsSortedByUnlock())
      return
    }
  }
})

export type GrantGroups = z.infer<typeof grantGroupsSchema>

// ---------------------------------------------------------------------------
// Grant group helpers — single canonical iteration surface.
// Consumers never hand-roll group traversal; use these helpers.
// ---------------------------------------------------------------------------

/**
 * Normalises a grant groups array into the canonical stored shape:
 * - Strips groups with empty `grants` arrays (transient form state).
 * - Drops `unlock` when its level equals `parentUnlock.level` (e.g. the feature
 *   level for a class feature, or level 1 for a species trait), promoting those
 *   grants to the default group.
 * - Merges groups that share the same unlock level.
 * - Sorts: default group first, then ascending level.
 */
export function normalizeGrantGroups(
  groups: GrantGroup[],
  parentUnlock?: GrantUnlock,
): GrantGroup[] {
  const nonEmpty = groups.filter((g) => g.grants.length > 0)

  const normalized = nonEmpty.map((g): GrantGroup => {
    if (
      g.unlock !== undefined &&
      parentUnlock !== undefined &&
      g.unlock.level === parentUnlock.level
    ) {
      return { grants: g.grants }
    }
    return g
  })

  const byKey = new Map<'__default__' | number, ContentGrant[]>()
  for (const g of normalized) {
    const key: '__default__' | number = g.unlock?.level ?? '__default__'
    const existing = byKey.get(key) ?? []
    byKey.set(key, [...existing, ...g.grants])
  }

  const result: GrantGroup[] = []

  const defaultGrants = byKey.get('__default__')
  if (defaultGrants) {
    result.push({ grants: defaultGrants })
  }

  const levelEntries = (
    Array.from(byKey.entries()) as Array<['__default__' | number, ContentGrant[]]>
  )
    .filter((entry): entry is [number, ContentGrant[]] => typeof entry[0] === 'number')
    .sort(([a], [b]) => a - b)

  for (const [level, grants] of levelEntries) {
    result.push({ unlock: { level }, grants })
  }

  return result
}

/**
 * Flattens grant groups into a flat list of `{ grant, unlock? }` pairs.
 * Default-group grants produce entries with `unlock: undefined`.
 */
export function flattenGrantGroups(
  groups: GrantGroup[],
): Array<{ grant: ContentGrant; unlock?: GrantUnlock }> {
  return groups.flatMap((group) => group.grants.map((grant) => ({ grant, unlock: group.unlock })))
}

/**
 * Returns the effective unlock for a group: the group's own `unlock`, falling
 * back to `parentUnlock` for the default group (no `unlock`).
 */
export function getGrantGroupEffectiveUnlock(
  group: GrantGroup,
  parentUnlock?: GrantUnlock,
): GrantUnlock | undefined {
  return group.unlock ?? parentUnlock
}

/**
 * Returns all grants unlocked at or before `level`.
 * Default groups use `parentLevel` as their effective level
 * (feature level for class features; `1` for species traits).
 */
export function getUnlockedGrantsAtLevel(
  groups: readonly GrantGroup[],
  level: number,
  parentLevel = 1,
): ContentGrant[] {
  return groups
    .filter((group) => {
      const effectiveLevel = group.unlock?.level ?? parentLevel
      return effectiveLevel <= level
    })
    .flatMap((group) => group.grants)
}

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

// ---------------------------------------------------------------------------
// Grant group resolution — canonical read surface for traits, features, etc.
// ---------------------------------------------------------------------------

/** Minimal shape shared by {@link ContentTrait}, class features, heritage options, etc. */
export type GrantGroupSource = {
  kind: string
  grantGroups?: GrantGroups
}

/** Returns normalized grant groups for grant-bearing content, or `[]` when absent. */
export function resolveGrantGroupsFromContent(
  content: GrantGroupSource,
  parentUnlock?: GrantUnlock,
): GrantGroup[] {
  if (!content.grantGroups?.length) return []

  return normalizeGrantGroups(content.grantGroups, parentUnlock)
}

// --- Trait building block ---------------------------------------------------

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
      refineCreatureTraitTemplate(trait, ctx)
      refineTemplateTraitIdentityFields(trait, ctx, [])
    }
  })

export type ContentTrait = z.infer<typeof contentTraitSchema>
