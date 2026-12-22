import { isSpellcastingActiveAtLevel } from '../../../../content/classes/spellcasting/class-spellcasting-ownership'
import { indexCharacterBuildCatalog, type CharacterBuildContext } from '../../context'
import type { CharacterBuilderDraft } from '../../draft/draft'
import { getChoiceSetStepId } from '../../steps'
import { resolveAvailableChoices } from '../registry/resolve-choices'
import {
  resolveFeatSupplementalSpellcastingProfile,
  resolveSpellcastingProfile,
  type BuilderSpellcastingProfile,
} from './builder-spellcasting'

export type SpellStepNotApplicableReason = 'noSpellcasting' | 'inactiveAtLevel'

export type SpellStepApplicability =
  | { kind: 'blocked' }
  | {
      kind: 'notApplicable'
      reason: SpellStepNotApplicableReason
      className: string
      level: number
    }
  | { kind: 'applicable'; profile: BuilderSpellcastingProfile }

/**
 * Distinguishes spells-step blocked (no class), not applicable (non-caster or
 * inactive spellcasting), and applicable caster states before choice resolution.
 */
function hasFeatGrantedSpellChoices(
  draft: CharacterBuilderDraft,
  context: CharacterBuildContext,
): boolean {
  return resolveAvailableChoices(draft, context).some(
    (choiceSet) =>
      (choiceSet.choiceType === 'cantrip' || choiceSet.choiceType === 'spell') &&
      getChoiceSetStepId(choiceSet) === 'spells',
  )
}

export function resolveSpellStepApplicability(
  draft: CharacterBuilderDraft,
  context: CharacterBuildContext,
): SpellStepApplicability {
  if (hasFeatGrantedSpellChoices(draft, context)) {
    const classId = draft.class.classId
    if (!classId) return { kind: 'blocked' }

    const catalogIndex = indexCharacterBuildCatalog(context.catalog)
    const characterClass = catalogIndex.classes.get(classId)
    if (!characterClass) return { kind: 'blocked' }

    const profile =
      resolveSpellcastingProfile(draft, context) ??
      resolveFeatSupplementalSpellcastingProfile(draft, context)
    if (profile) {
      return { kind: 'applicable', profile }
    }

    return { kind: 'blocked' }
  }

  const classId = draft.class.classId
  if (!classId) return { kind: 'blocked' }

  const catalogIndex = indexCharacterBuildCatalog(context.catalog)
  const characterClass = catalogIndex.classes.get(classId)
  if (!characterClass) return { kind: 'blocked' }

  const className = characterClass.name
  const level = draft.class.level

  if (!characterClass.spellcasting) {
    return { kind: 'notApplicable', reason: 'noSpellcasting', className, level }
  }

  if (!isSpellcastingActiveAtLevel(characterClass, level, { runtime: true })) {
    return { kind: 'notApplicable', reason: 'inactiveAtLevel', className, level }
  }

  const profile = resolveSpellcastingProfile(draft, context)
  if (!profile) {
    return { kind: 'notApplicable', reason: 'inactiveAtLevel', className, level }
  }

  return { kind: 'applicable', profile }
}
