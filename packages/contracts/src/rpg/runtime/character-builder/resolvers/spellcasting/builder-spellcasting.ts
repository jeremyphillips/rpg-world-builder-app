import type { CharacterClass } from '../../../../content/classes/class'
import type { Spellcasting } from '../../../../content/classes/spellcasting'
import { isSpellcastingActiveAtLevel } from '../../../../content/classes/spellcasting/class-spellcasting-ownership'
import { resolveClassCantripCount } from '../../../class-spellcasting/spellcasting'
import type { Ability } from '../../../../vocab/ability'
import { CLASS_SPELLCASTING_CHOICE_SUFFIXES } from '../../../../content/classes/spellcasting'
import {
  findCompiledChoiceProgressionBySuffix,
  resolveClassSpellcasting,
  resolveMaxSelectableSpellLevelFromClass,
  resolveSpellsAvailableFromClass,
  type ResolvedClassSpellcasting,
} from '../../../class-spellcasting/resolve-class-spellcasting'
import { indexCharacterBuildCatalog, type CharacterBuildContext } from '../../context'
import type { CharacterBuilderDraft } from '../../draft/draft'
import { resolveConfiguredMagicInitiateCastingAbility } from '../feats/resolve-magic-initiate-casting-ability'

// ---------------------------------------------------------------------------
// Spellcasting profile — structural facts for the Spells step and choice sources.
// DC/attack/slots stay in CharacterBuildPreview.spellcasting (deriveSpellcastingStats).
// ---------------------------------------------------------------------------

export type BuilderSpellcastingProfile = {
  classId: string
  className: string
  ability: Ability
  classLevel: number
  spellcasting: Spellcasting
  resolved: ResolvedClassSpellcasting
  /** True when the class includes a prepared loadout capacity progression. */
  usesPreparedLoadout: boolean
  /** 0 → no cantrip ChoiceSet (paladin, ranger). */
  cantripsKnown: number
  spellsAvailable: number
  /** Highest spell level selectable at the current class level (from slot progression). */
  maxSelectableSpellLevel: number
}

function buildProfile(
  characterClass: CharacterClass,
  classLevel: number,
  context: CharacterBuildContext,
): BuilderSpellcastingProfile {
  const spellcasting = characterClass.spellcasting!
  const resolved = resolveClassSpellcasting(characterClass, context.spellcastingProgression)!

  const cantripsKnown = resolveClassCantripCount({
    source: characterClass,
    classLevel,
    runtime: true,
  })
  const spellsAvailable = resolveSpellsAvailableFromClass(resolved, classLevel)
  const usesPreparedLoadout = Boolean(
    findCompiledChoiceProgressionBySuffix(
      resolved,
      CLASS_SPELLCASTING_CHOICE_SUFFIXES.prepared,
      'capacity',
    ),
  )

  return {
    classId: characterClass.id,
    className: characterClass.name,
    ability: spellcasting.ability,
    classLevel,
    spellcasting,
    resolved,
    usesPreparedLoadout,
    cantripsKnown,
    spellsAvailable,
    maxSelectableSpellLevel: resolveMaxSelectableSpellLevelFromClass(resolved, classLevel),
  }
}

/**
 * Returns spellcasting structural facts for the selected class at the draft level,
 * or null when the class has no spellcasting block or spellcasting is inactive.
 */
/**
 * Spellcasting profile for feat-granted spell picks when the class has no
 * active spellcasting progression (for example Magic Initiate on a non-caster).
 */
export function resolveFeatSupplementalSpellcastingProfile(
  draft: CharacterBuilderDraft,
  context: CharacterBuildContext,
): BuilderSpellcastingProfile | null {
  const classId = draft.class.classId
  if (!classId) return null

  const catalogIndex = indexCharacterBuildCatalog(context.catalog)
  const characterClass = catalogIndex.classes.get(classId)
  if (!characterClass) return null

  const magicInitiateAbility = resolveConfiguredMagicInitiateCastingAbility(
    draft,
    catalogIndex,
    context,
  )
  const spellcasting =
    characterClass.spellcasting ??
    ({
      slotProgressionId: `${classId}:feat-supplemental`,
      ability: magicInitiateAbility ?? ('int' as const),
    } satisfies Spellcasting)
  const resolved = resolveClassSpellcasting(characterClass, context.spellcastingProgression)
  if (!resolved && characterClass.spellcasting) return null

  const ability = magicInitiateAbility ?? spellcasting.ability

  return {
    classId: characterClass.id,
    className: characterClass.name,
    ability,
    classLevel: draft.class.level,
    spellcasting,
    resolved: resolved ?? {
      slotProgression: {
        id: `${classId}:feat-supplemental`,
        label: 'Feat spells',
        extension: 'zero',
        recovery: { minimumRest: 'long' },
        kind: 'pact',
        rows: [],
      },
      spellSelection: undefined,
      progression: undefined,
      choiceProgressions: [],
      displayColumns: [],
    },
    usesPreparedLoadout: false,
    cantripsKnown: 0,
    spellsAvailable: 0,
    maxSelectableSpellLevel: 1,
  }
}

export function resolveSpellcastingProfile(
  draft: CharacterBuilderDraft,
  context: CharacterBuildContext,
): BuilderSpellcastingProfile | null {
  const classId = draft.class.classId
  if (!classId) return null

  const catalogIndex = indexCharacterBuildCatalog(context.catalog)
  const characterClass = catalogIndex.classes.get(classId)
  if (!characterClass?.spellcasting) return null

  const classLevel = draft.class.level
  if (!isSpellcastingActiveAtLevel(characterClass, classLevel, { runtime: true })) return null

  if (!resolveClassSpellcasting(characterClass, context.spellcastingProgression)) {
    return null
  }

  return buildProfile(characterClass, classLevel, context)
}

/**
 * Spellcasting profile for the mounted Spells step: class progression when active,
 * otherwise feat-supplemental structural facts (for example Magic Initiate on a non-caster).
 */
export function resolveSpellsStepSpellcastingProfile(
  draft: CharacterBuilderDraft,
  context: CharacterBuildContext,
): BuilderSpellcastingProfile | null {
  return (
    resolveSpellcastingProfile(draft, context) ??
    resolveFeatSupplementalSpellcastingProfile(draft, context)
  )
}
