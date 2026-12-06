import type { CharacterClass } from '../../../content/classes/class'
import type { SpellsContentGrant } from '../../../content/lib/grants'
import {
  mergeCharacterSpellCollections,
  type CharacterSpellAccess,
  type CharacterSpellEntry,
} from '../../character/sheet/spells'
import type { CharacterSelectionSource } from '../../character/sheet/selection-sources'
import type { CharacterBuildCatalogIndex } from '../context'
import type { CharacterBuilderDraft } from '../draft/draft'
import { collectActiveCharacterGrants } from '../resolvers/grants/collect-active-character-grants'

// ---------------------------------------------------------------------------
// Granted spell assembly — merges trait/feature spell grants by spellId.
// ---------------------------------------------------------------------------

function isSpellsGrant(grant: { kind: string }): grant is SpellsContentGrant {
  return grant.kind === 'spells'
}

function mergeSources(
  existing: CharacterSelectionSource[] | undefined,
  incoming: CharacterSelectionSource[],
): CharacterSelectionSource[] {
  const merged = [...(existing ?? [])]
  for (const source of incoming) {
    const duplicate = merged.some(
      (entry) =>
        entry.kind === source.kind &&
        entry.sourceId === source.sourceId &&
        entry.grantId === source.grantId &&
        entry.grantRowId === source.grantRowId,
    )
    if (!duplicate) merged.push(source)
  }
  return merged
}

function entitlementIdentity(
  entry: NonNullable<CharacterSpellEntry['castingEntitlements']>[number],
): string {
  const source = entry.source
  return [source.kind, source.sourceId, source.grantId, source.grantRowId, entry.mode].join('\0')
}

function mergeCastingEntitlements(
  existing: CharacterSpellEntry['castingEntitlements'],
  incoming: NonNullable<CharacterSpellEntry['castingEntitlements']>[number],
): NonNullable<CharacterSpellEntry['castingEntitlements']> {
  const entitlements = [...(existing ?? [])]
  const incomingIdentity = entitlementIdentity(incoming)
  const duplicate = entitlements.some((entry) => entitlementIdentity(entry) === incomingIdentity)
  if (!duplicate) entitlements.push(incoming)
  return entitlements
}

function buildSpellAccess(
  existing: CharacterSpellAccess | undefined,
  grant: SpellsContentGrant,
): CharacterSpellAccess {
  const access = { ...(existing ?? {}) }

  if (grant.availability === 'always_prepared') {
    access.alwaysPrepared = true
  }

  if (grant.casting && !grant.availability) {
    access.granted = true
  }

  return access
}

function buildCastingEntitlement(
  grant: SpellsContentGrant,
  sources: CharacterSelectionSource[],
): NonNullable<CharacterSpellEntry['castingEntitlements']>[number] | undefined {
  const source = sources[0]
  if (!grant.casting || !source?.grantRowId || !source.sourceId || !source.grantId) return undefined

  return {
    mode: 'free_cast',
    ...(grant.casting.limitedUse ? { limitedUse: grant.casting.limitedUse } : {}),
    allowsSlotCasting: grant.casting.allowsSlotCasting ?? false,
    source: {
      kind: source.kind,
      sourceId: source.sourceId,
      grantId: source.grantId,
      grantRowId: source.grantRowId,
    },
  }
}

function mergeSpellEntry(
  existing: CharacterSpellEntry | undefined,
  spellId: string,
  grant: SpellsContentGrant,
  sources: CharacterSelectionSource[],
): CharacterSpellEntry {
  const castingEntitlement = buildCastingEntitlement(grant, sources)

  return {
    spellId,
    sources: mergeSources(existing?.sources, sources),
    access: buildSpellAccess(existing?.access, grant),
    collections: existing?.collections,
    castingEntitlements: castingEntitlement
      ? mergeCastingEntitlements(existing?.castingEntitlements, castingEntitlement)
      : existing?.castingEntitlements,
    notes: existing?.notes,
  }
}

function applySpellsGrant(
  entries: Map<string, CharacterSpellEntry>,
  grant: SpellsContentGrant,
  sources: CharacterSelectionSource[],
  spellsById: ReadonlyMap<string, unknown>,
): void {
  for (const spellId of grant.spellIds) {
    if (!spellsById.has(spellId)) continue
    entries.set(spellId, mergeSpellEntry(entries.get(spellId), spellId, grant, sources))
  }
}

/** Grant references that are not members of the loaded spell id set. */
export function collectUnresolvedGrantedSpellIds(
  draft: CharacterBuilderDraft,
  catalogIndex: CharacterBuildCatalogIndex,
  characterClass?: CharacterClass,
): string[] {
  const missing: string[] = []
  for (const { grant } of collectActiveCharacterGrants({ draft, catalogIndex, characterClass })) {
    if (!isSpellsGrant(grant)) continue
    for (const spellId of grant.spellIds) {
      if (!catalogIndex.spells.has(spellId)) missing.push(spellId)
    }
  }
  return missing
}

/** Assembles spell rows from species, heritage, and class feature spell grants. */
export function assembleGrantedSpells(
  draft: CharacterBuilderDraft,
  catalogIndex: CharacterBuildCatalogIndex,
  characterClass?: CharacterClass,
): CharacterSpellEntry[] {
  const entries = new Map<string, CharacterSpellEntry>()

  for (const { grant, sources } of collectActiveCharacterGrants({
    draft,
    catalogIndex,
    characterClass,
  })) {
    if (!isSpellsGrant(grant)) continue
    applySpellsGrant(entries, grant, sources, catalogIndex.spells)
  }

  return Array.from(entries.values())
}

/** Merges class spellcasting rows with grant-derived rows by spellId. */
export function mergeCharacterSpellEntries(
  classSpells: readonly CharacterSpellEntry[],
  grantedSpells: readonly CharacterSpellEntry[],
): CharacterSpellEntry[] {
  const entries = new Map<string, CharacterSpellEntry>()

  for (const entry of classSpells) {
    entries.set(entry.spellId, { ...entry, access: { ...entry.access } })
  }

  for (const granted of grantedSpells) {
    const existing = entries.get(granted.spellId)
    if (!existing) {
      entries.set(granted.spellId, granted)
      continue
    }

    entries.set(granted.spellId, {
      spellId: granted.spellId,
      sources: mergeSources(existing.sources, granted.sources ?? []),
      access: { ...existing.access, ...granted.access },
      collections: mergeCharacterSpellCollections(existing.collections, granted.collections ?? []),
      castingEntitlements: granted.castingEntitlements?.length
        ? granted.castingEntitlements.reduce(
            (acc, entitlement) => mergeCastingEntitlements(acc, entitlement),
            existing.castingEntitlements,
          )
        : existing.castingEntitlements,
      notes: existing.notes ?? granted.notes,
    })
  }

  return Array.from(entries.values())
}
