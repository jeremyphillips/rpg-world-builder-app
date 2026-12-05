import {
  createSpellCatalogContext,
  presentSpellReferenceDisplayName,
  resolveSpellReferenceOutcome,
  resolveSpellReferenceOutcomes,
  type AuthoringSpellCatalogStatus,
  type Spell,
  type SpellCatalogContext,
  type SpellReference,
  type SpellReferenceResolution,
} from '@rpg/contracts'

export type GrantSpellReferencePresentation = {
  catalog: SpellCatalogContext
  displayName(spellId: SpellReference): string
  outcomes(spellIds: readonly SpellReference[]): SpellReferenceResolution[]
}

export function buildGrantSpellReferencePresentation(
  catalog: SpellCatalogContext,
): GrantSpellReferencePresentation {
  return {
    catalog,
    displayName(spellId) {
      return presentSpellReferenceDisplayName(resolveSpellReferenceOutcome(spellId, catalog))
    },
    outcomes(spellIds) {
      return resolveSpellReferenceOutcomes(spellIds, catalog)
    },
  }
}

export function buildGrantSpellReferencePresentationFromAuthoring(args: {
  status?: AuthoringSpellCatalogStatus
  spellsById?: ReadonlyMap<string, Spell>
}): GrantSpellReferencePresentation {
  return buildGrantSpellReferencePresentation(
    createSpellCatalogContext({
      status: args.status ?? 'pending',
      spellsById: args.spellsById,
    }),
  )
}
