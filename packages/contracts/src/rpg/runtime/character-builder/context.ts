import type { z } from 'zod'

import type { SystemRulesetId } from '../../primitives/ruleset'
import type { ContentPlayActor } from '../content-access/content-play-actor'
import type { CharacterClass, ResolvedSubclass } from '../../content/classes/class'
import type { Equipment } from '../../content/equipment'
import type { Feat } from '../../content/feat'
import type { SkillProficiency } from '../../content/skill-proficiency'
import type { Species } from '../../content/species'
import type { Spell } from '../../content/spell'
import type { Organization } from '../../content/organization/organization'
import type { LanguageSeedOption } from '../../vocab/language'
import { resolvedCampaignCharacterCreationPatchSchema } from '../../campaign/patches/campaign-character-creation-patch'
import type { ResolvedSpellcastingProgressionConfig } from '../../campaign/rules/spellcasting-progression'
import { resolvedArmorClassSchema } from '../../campaign/patches/campaign-mechanics-patch'
import { abilityGenerationRulesSchema } from './ability/ability-generation'
import type {
  CharacterKind,
  CharacterOwnershipTarget,
  CharacterRulesScope,
} from '../character-acquisition'
import type { CharacterBuildAcquisition } from '../../character-builder/acquisition'
// ---------------------------------------------------------------------------
// CharacterBuildContext — the normalized input the builder UI and resolvers
// consume. Consumers must not care whether rules came from standalone
// defaults or campaign patches; campaign scope later swaps the rules source
// and filters the catalog without touching this shape.
// ---------------------------------------------------------------------------

export type CharacterBuildLanguageOption = LanguageSeedOption

/**
 * Catalog lists as delivered by the API — arrays only at this boundary.
 * Resolvers and derive code look items up through
 * {@link indexCharacterBuildCatalog}, never by scanning these arrays.
 */
export type CharacterBuildCatalog = {
  species: Species[]
  classes: CharacterClass[]
  /** Full subclass records for builder resolution (not id/name summaries on classes). */
  subclasses?: ResolvedSubclass[]
  /** Campaign nested subclass lists that failed to load, keyed by parent class id. */
  subclassListLoadFailedClassIds?: readonly string[]
  spells: Spell[]
  equipment: Equipment[]
  skillProficiencies: SkillProficiency[]
  organizations: Organization[]
  /** Feat recommendations resolve names by slug. */
  feats: readonly Feat[]
  /** Active language vocabulary rows for the ruleset (category included). */
  languages: CharacterBuildLanguageOption[]
}

export type CharacterBuildCatalogIndex = {
  species: ReadonlyMap<string, Species>
  classes: ReadonlyMap<string, CharacterClass>
  subclasses: ReadonlyMap<string, ResolvedSubclass>
  spells: ReadonlyMap<string, Spell>
  equipment: ReadonlyMap<string, Equipment>
  skillProficiencies: ReadonlyMap<string, SkillProficiency>
  organizations: ReadonlyMap<string, Organization>
  featsBySlug: ReadonlyMap<string, Feat>
  featsById: ReadonlyMap<string, Feat>
  languages: readonly CharacterBuildLanguageOption[]
}

function byId<T extends { id: string }>(items: readonly T[]): ReadonlyMap<string, T> {
  return new Map(items.map((item) => [item.id, item]))
}

function bySlug<T extends { slug: string }>(items: readonly T[]): ReadonlyMap<string, T> {
  const map = new Map<string, T>()
  for (const item of items) {
    if (!map.has(item.slug)) map.set(item.slug, item)
  }
  return map
}

/** Build once per catalog (memoize in the consuming hook), pass to resolvers/derive. */
export function indexCharacterBuildCatalog(
  catalog: CharacterBuildCatalog,
): CharacterBuildCatalogIndex {
  return {
    species: byId(catalog.species),
    classes: byId(catalog.classes),
    subclasses: byId(catalog.subclasses ?? []),
    spells: byId(catalog.spells),
    equipment: byId(catalog.equipment),
    skillProficiencies: byId(catalog.skillProficiencies),
    organizations: byId(catalog.organizations),
    featsBySlug: bySlug(catalog.feats),
    featsById: byId(catalog.feats),
    languages: catalog.languages,
  }
}

/**
 * Character-creation rules the builder consumes: the resolved campaign patch
 * shape (standalone resolves it with no patch applied) plus ability
 * generation, which has no campaign patch surface yet.
 */
export const resolvedCharacterCreationRulesSchema =
  resolvedCampaignCharacterCreationPatchSchema.extend({
    abilityGeneration: abilityGenerationRulesSchema,
    armorClass: resolvedArmorClassSchema,
  })

export type ResolvedCharacterCreationRules = z.infer<typeof resolvedCharacterCreationRulesSchema>

export type CharacterBuilderPermissions = {
  canCreateCharacter: boolean
}

type CharacterBuildContextShared = {
  characterKind: CharacterKind
  ownershipTarget: CharacterOwnershipTarget
  rulesScope: CharacterRulesScope
  rulesetId: SystemRulesetId
  catalog: CharacterBuildCatalog
  characterCreationRules: ResolvedCharacterCreationRules
  /** Resolved ruleset spellcasting progression records (seed + campaign patch). */
  spellcastingProgression: ResolvedSpellcastingProgressionConfig
  permissions: CharacterBuilderPermissions
  /** Play-visibility subject for every character-play consumption surface. */
  playActor: ContentPlayActor
}

export type CampaignPcPlayActor =
  | Extract<ContentPlayActor, { kind: 'new_pc' }>
  | Extract<ContentPlayActor, { kind: 'pc' }>

/** MVP instantiation — no campaign patch/membership context. */
export type StandaloneBuildContext = CharacterBuildContextShared & {
  rulesScope: Extract<CharacterRulesScope, { type: 'ruleset' }>
  ownershipTarget: { type: 'user' }
  characterKind: 'pc'
  playActor: Extract<ContentPlayActor, { kind: 'new_pc' }>
}

/** Campaign-scoped NPC authoring — rules and catalog from campaign patch + content. */
export type CampaignNpcBuildContext = CharacterBuildContextShared & {
  rulesScope: Extract<CharacterRulesScope, { type: 'campaign' }>
  ownershipTarget: { type: 'campaign'; campaignId: string }
  characterKind: 'npc'
  acquisition: Extract<CharacterBuildAcquisition, { kind: 'campaign_npc' }>
  playActor: Extract<ContentPlayActor, { kind: 'npc' }>
}

/** Campaign-scoped PC authoring — owned by the inviting user, rules from campaign. */
export type CampaignPcBuildContext = CharacterBuildContextShared & {
  rulesScope: Extract<CharacterRulesScope, { type: 'campaign' }>
  ownershipTarget: { type: 'user'; userId: string }
  characterKind: 'pc'
  acquisition: Extract<CharacterBuildAcquisition, { kind: 'campaign_pc_onboarding' }>
  playActor: CampaignPcPlayActor
}

/** Discriminated union — only legal campaign build combinations compile. */
export type CampaignBuildContext = CampaignNpcBuildContext | CampaignPcBuildContext

/** Standalone PC, campaign PC onboarding, or campaign NPC — illegal combos do not compile. */
export type CharacterBuildContext = StandaloneBuildContext | CampaignBuildContext

export function isCampaignBuildContext(
  context: CharacterBuildContext,
): context is CampaignBuildContext {
  return 'acquisition' in context
}

export function isCampaignPcOnboardingBuildContext(
  context: CharacterBuildContext,
): context is CampaignPcBuildContext & {
  acquisition: Extract<CharacterBuildAcquisition, { kind: 'campaign_pc_onboarding' }>
} {
  return isCampaignBuildContext(context) && context.acquisition.kind === 'campaign_pc_onboarding'
}

export function resolveCampaignIdFromContext(
  context: Pick<CharacterBuildContext, 'rulesScope'>,
): string | undefined {
  return context.rulesScope.type === 'campaign' ? context.rulesScope.campaignId : undefined
}

/** Campaign managers authoring NPCs may write character relationship edges. */
export function canWriteCharacterRelationships(context: CharacterBuildContext): boolean {
  return isCampaignBuildContext(context) && context.acquisition.kind === 'campaign_npc'
}

/** Connections step is available only for authorized campaign relationship authoring. */
export function isCharacterConnectionsStepApplicable(context: CharacterBuildContext): boolean {
  return canWriteCharacterRelationships(context)
}
