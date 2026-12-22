import { z } from 'zod'

import {
  spellCollectionKindSchema,
  type SpellCollectionKind,
} from '../../../vocab/spell/spell-collection-kind'
import { abilitySchema } from '../../../vocab/ability'
import { restLimitedUseSchema } from '../../../primitives/limited-use'
import {
  characterSelectionSourcesSchema,
  grantDerivedSelectionSourceSchema,
} from './selection-sources'

// ---------------------------------------------------------------------------
// Runtime spell list entries on a character sheet.
// ---------------------------------------------------------------------------

export const characterSpellAccessSchema = z.object({
  alwaysPrepared: z.boolean().optional(),
  granted: z.boolean().optional(),
})

export type CharacterSpellAccess = z.infer<typeof characterSpellAccessSchema>

export const characterSpellCollectionMembershipSchema = z.object({
  kind: spellCollectionKindSchema,
  /** When true, builder initial loadout picks may change per profile mutation policy. */
  mutable: z.boolean().optional(),
})

export type CharacterSpellCollectionMembership = z.infer<
  typeof characterSpellCollectionMembershipSchema
>

export const characterSpellCastingEntitlementSchema = z.object({
  mode: z.literal('free_cast'),
  limitedUse: restLimitedUseSchema.optional(),
  allowsSlotCasting: z.boolean(),
  source: grantDerivedSelectionSourceSchema,
})

export type CharacterSpellCastingEntitlement = z.infer<
  typeof characterSpellCastingEntitlementSchema
>

export const characterSpellEntrySchema = z.object({
  spellId: z.string().min(1),
  sources: characterSelectionSourcesSchema,
  access: characterSpellAccessSchema,
  collections: z.array(characterSpellCollectionMembershipSchema).optional(),
  /** Overrides class spellcasting ability for this row (for example Magic Initiate). */
  castingAbility: abilitySchema.optional(),
  castingEntitlements: z.array(characterSpellCastingEntitlementSchema).optional(),
  notes: z.string().optional(),
})

export type CharacterSpellEntry = z.infer<typeof characterSpellEntrySchema>

export function characterSpellHasCollection(
  entry: CharacterSpellEntry,
  kind: SpellCollectionKind,
): boolean {
  return entry.collections?.some((membership) => membership.kind === kind) ?? false
}

/** Whether the spell is in the prepared loadout via collection membership. */
export function characterSpellIsPrepared(entry: CharacterSpellEntry): boolean {
  return characterSpellHasCollection(entry, 'prepared')
}

export function mergeCharacterSpellCollections(
  existing: readonly CharacterSpellCollectionMembership[] | undefined,
  incoming: readonly CharacterSpellCollectionMembership[],
): CharacterSpellCollectionMembership[] {
  const merged = [...(existing ?? [])]
  for (const membership of incoming) {
    const index = merged.findIndex((entry) => entry.kind === membership.kind)
    if (index === -1) {
      merged.push(membership)
      continue
    }
    merged[index] = { ...merged[index], ...membership }
  }
  return merged
}
