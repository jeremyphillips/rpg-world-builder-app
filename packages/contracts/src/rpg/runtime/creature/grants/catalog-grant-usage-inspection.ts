import type { CharacterClass } from '../../../content/classes/class'
import type { ContentGrant } from '../../../content/lib/grants'
import type { Species } from '../../../content/species'
import { expandGrantOccurrences, type GrantOccurrence } from './occurrences'
import type { CreatureTraitRow } from './traits'

// ---------------------------------------------------------------------------
// Catalog usage inspection — expands every declared grant source in scope
// without builder eligibility filtering. Surfaces unavailable catalog refs;
// does not synthesize choice options.
// ---------------------------------------------------------------------------

export type CatalogGrantUsageRow = {
  path: string
  occurrence: GrantOccurrence<string>
}

export type CatalogGrantReferenceIssue = {
  path: string
  grantRowId: string
  referenceKind: 'spell' | 'equipment'
  referenceId: string
}

export type CatalogGrantUsageInspection = {
  rows: CatalogGrantUsageRow[]
  unavailableReferences: CatalogGrantReferenceIssue[]
}

function expandDeclaredContent(
  path: string,
  content: CreatureTraitRow,
  host: CatalogGrantUsageRow['occurrence']['identity']['host'],
  ownerId: string,
  parentLevel: number,
  characterLevel: number,
): GrantOccurrence<string>[] {
  return expandGrantOccurrences(
    [
      {
        trait: content,
        source: path,
        host,
        ownerId,
        assignmentId: content.id,
        parentLevel,
      },
    ],
    { respectRowAvailability: false, characterLevel },
  )
}

function spellIdsFromGrant(grant: ContentGrant): string[] {
  if (grant.kind !== 'spells') return []
  return [...grant.spellIds]
}

function equipmentReferenceIdsFromGrant(
  grant: ContentGrant,
  rulesetId: string,
): { slug: string; resolvedId: string }[] {
  if (grant.kind !== 'equipment') return []
  const inner = grant.grant
  if (inner.kind === 'grant') {
    const resolvedId = inner.equipmentSlug.includes(':')
      ? inner.equipmentSlug
      : `${rulesetId}:${inner.equipmentSlug}`
    return [{ slug: inner.equipmentSlug, resolvedId }]
  }
  if (inner.kind === 'choice' && inner.pool.source === 'explicit') {
    return inner.pool.equipmentSlugs.map((slug) => ({
      slug,
      resolvedId: slug.includes(':') ? slug : `${rulesetId}:${slug}`,
    }))
  }
  return []
}

function collectReferenceIssues(
  path: string,
  grant: ContentGrant,
  rulesetId: string,
  spells: ReadonlySet<string>,
  equipment: ReadonlySet<string>,
  issues: CatalogGrantReferenceIssue[],
): void {
  for (const spellId of spellIdsFromGrant(grant)) {
    if (!spells.has(spellId)) {
      issues.push({
        path,
        grantRowId: grant.id,
        referenceKind: 'spell',
        referenceId: spellId,
      })
    }
  }

  for (const { resolvedId, slug } of equipmentReferenceIdsFromGrant(grant, rulesetId)) {
    if (!equipment.has(resolvedId) && !equipment.has(slug)) {
      issues.push({
        path,
        grantRowId: grant.id,
        referenceKind: 'equipment',
        referenceId: resolvedId,
      })
    }
  }
}

export type InspectCatalogGrantUsageInput = {
  species: readonly Species[]
  classes: readonly CharacterClass[]
  spells: ReadonlySet<string>
  equipment: ReadonlySet<string>
  /** Maximum character level to include unlock gates (defaults to 20). */
  characterLevel?: number
}

/** Expands declared grant sources for catalog usage reporting. */
export function inspectCatalogGrantUsage(
  input: InspectCatalogGrantUsageInput,
): CatalogGrantUsageInspection {
  const characterLevel = input.characterLevel ?? 20
  const rows: CatalogGrantUsageRow[] = []
  const unavailableReferences: CatalogGrantReferenceIssue[] = []

  for (const species of input.species) {
    const rulesetId = species.rulesetId
    for (const trait of species.traits) {
      const path = `${species.slug}/trait/${trait.id}`
      for (const occurrence of expandDeclaredContent(
        path,
        trait,
        'speciesTrait',
        species.id,
        1,
        characterLevel,
      )) {
        rows.push({ path, occurrence })
        collectReferenceIssues(
          path,
          occurrence.grant,
          rulesetId,
          input.spells,
          input.equipment,
          unavailableReferences,
        )
      }
    }

    for (const option of species.heritage?.options ?? []) {
      const path = `${species.slug}/heritage/${option.id}`
      for (const occurrence of expandDeclaredContent(
        path,
        option,
        'heritageOption',
        species.id,
        1,
        characterLevel,
      )) {
        rows.push({ path, occurrence })
        collectReferenceIssues(
          path,
          occurrence.grant,
          rulesetId,
          input.spells,
          input.equipment,
          unavailableReferences,
        )
      }
    }
  }

  for (const characterClass of input.classes) {
    for (const feature of characterClass.features) {
      if (feature.level > characterLevel) continue
      const path = `${characterClass.slug}/feature/${feature.id}`
      for (const occurrence of expandDeclaredContent(
        path,
        feature,
        'classFeature',
        characterClass.id,
        feature.level,
        characterLevel,
      )) {
        rows.push({ path, occurrence })
        collectReferenceIssues(
          path,
          occurrence.grant,
          characterClass.rulesetId,
          input.spells,
          input.equipment,
          unavailableReferences,
        )
      }
    }
  }

  return { rows, unavailableReferences }
}
