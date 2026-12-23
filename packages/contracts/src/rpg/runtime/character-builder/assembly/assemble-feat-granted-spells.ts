import type { CharacterSpellEntry } from '../../character/sheet/spells'
import type { CharacterSelectionSource } from '../../character/sheet/selection-sources'
import type { ChoiceSet } from '../choice-set'
import type { CharacterBuildCatalogIndex, CharacterBuildContext } from '../context'
import type { CharacterBuilderDraft } from '../draft/draft'
import { selectionSourceFromChoiceSet } from './selection-source-from-choice-set'
import { mergeCharacterSpellCollections } from '../../character/sheet/spells'
import { resolveMagicInitiateCastingAbilityForChoiceSet } from '../resolvers/feats/resolve-magic-initiate-casting-ability'

const FEAT_SPELL_CHOICE_SET_SLOT_MARKERS = [
  ':magic-initiate:',
  ':option:blessed-warrior',
  ':option:druidic-warrior',
] as const

function isFeatGrantedSpellChoiceSet(choiceSet: ChoiceSet): boolean {
  if (choiceSet.choiceType !== 'cantrip' && choiceSet.choiceType !== 'spell') return false
  return FEAT_SPELL_CHOICE_SET_SLOT_MARKERS.some((marker) => choiceSet.id.includes(marker))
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
        entry.grantId === source.grantId,
    )
    if (!duplicate) merged.push(source)
  }
  return merged
}

/** Persists Magic Initiate and alternate-branch cantrip picks without class slot budgets. */
export function assembleFeatGrantedSpells(
  draft: CharacterBuilderDraft,
  choiceSets: readonly ChoiceSet[],
  catalogIndex: CharacterBuildCatalogIndex,
  context: CharacterBuildContext,
): CharacterSpellEntry[] {
  const entries = new Map<string, CharacterSpellEntry>()

  for (const choiceSet of choiceSets) {
    if (!isFeatGrantedSpellChoiceSet(choiceSet)) continue

    const selections = draft.choiceSelections[choiceSet.id] ?? []
    if (selections.length === 0) continue

    const sources = selectionSourceFromChoiceSet(choiceSet)
    const membership =
      choiceSet.choiceType === 'cantrip'
        ? { kind: 'cantrips' as const }
        : { kind: 'repertoire' as const, mutable: true }
    const castingAbility = resolveMagicInitiateCastingAbilityForChoiceSet(
      choiceSet,
      draft,
      catalogIndex,
      context,
    )

    for (const spellId of selections) {
      const existing = entries.get(spellId)
      if (!existing) {
        entries.set(spellId, {
          spellId,
          access: choiceSet.choiceType === 'spell' ? { alwaysPrepared: true } : {},
          sources,
          collections: [membership],
          ...(castingAbility ? { castingAbility } : {}),
        })
        continue
      }

      entries.set(spellId, {
        ...existing,
        access: {
          ...existing.access,
          ...(choiceSet.choiceType === 'spell' ? { alwaysPrepared: true } : {}),
        },
        sources: mergeSources(existing.sources, sources),
        collections: mergeCharacterSpellCollections(existing.collections, [membership]),
        ...(castingAbility ? { castingAbility } : {}),
      })
    }
  }

  return [...entries.values()]
}
