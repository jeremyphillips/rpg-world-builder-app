import type { z } from 'zod'

import { addCustomRefinementIssue } from '../../../../lib/add-custom-refinement-issue'
import {
  creatureTraitTemplateAtOccurrenceLimit,
  creatureTraitTemplateOccurrenceMessage,
} from '../../creature/traits/creature-trait-template-occurrence'
import { getCreatureTraitVocabularyEntry } from '../../../vocab/creature/trait-vocabulary'
import { getDamageTypeLabel } from '../../../vocab/damage/vocabulary'
import type { MonsterBody } from '../body'

export function refineMonsterProficiencies(
  proficiencies: MonsterBody['proficiencies'],
  ctx: z.RefinementCtx,
  prefix: (string | number)[],
): void {
  const seenLanguages = new Set<string>()
  proficiencies.languages.forEach((entry, index) => {
    if (seenLanguages.has(entry.language)) {
      addCustomRefinementIssue(ctx, 'Language ids must be unique.', [
        ...prefix,
        'proficiencies',
        'languages',
        index,
        'language',
      ])
    }
    seenLanguages.add(entry.language)
  })

  const seenWeaponIds = new Set<string>()
  const seenWeaponCategories = new Set<string>()
  proficiencies.weapons.forEach((target, index) => {
    if (target.weaponId !== undefined) {
      if (seenWeaponIds.has(target.weaponId)) {
        addCustomRefinementIssue(ctx, 'Weapon proficiency targets must be unique.', [
          ...prefix,
          'proficiencies',
          'weapons',
          index,
          'weaponId',
        ])
      }
      seenWeaponIds.add(target.weaponId)
    }
    if (target.weaponCategory !== undefined) {
      if (seenWeaponCategories.has(target.weaponCategory)) {
        addCustomRefinementIssue(ctx, 'Weapon proficiency targets must be unique.', [
          ...prefix,
          'proficiencies',
          'weapons',
          index,
          'weaponCategory',
        ])
      }
      seenWeaponCategories.add(target.weaponCategory)
    }
  })
}

export function refineUniqueTraitPresets(
  traits: readonly object[],
  ctx: z.RefinementCtx,
  path: (string | number)[],
): void {
  const seenTemplates = new Set<string>()
  const seenPresets = new Set<string>()
  const seenDamageAbsorptionTypes = new Set<string>()
  traits.forEach((trait, index) => {
    const preset =
      'definitionId' in trait && typeof trait.definitionId === 'string'
        ? trait.definitionId
        : undefined
    const templateId =
      'templateId' in trait && typeof trait.templateId === 'string' ? trait.templateId : undefined
    if (templateId) {
      const limit = creatureTraitTemplateAtOccurrenceLimit(templateId, seenTemplates)
      if (limit.atLimit) {
        addCustomRefinementIssue(ctx, limit.message, [...path, index, 'templateId'])
      }
      seenTemplates.add(templateId)
      return
    }
    if (!preset) return
    if (preset === 'damage-absorption') {
      const damageTypeId =
        'damageTypeId' in trait && typeof trait.damageTypeId === 'string'
          ? trait.damageTypeId
          : undefined
      if (!damageTypeId) return
      if (seenDamageAbsorptionTypes.has(damageTypeId)) {
        const label = `${getDamageTypeLabel(damageTypeId)} Absorption`
        addCustomRefinementIssue(ctx, creatureTraitTemplateOccurrenceMessage(label), [
          ...path,
          index,
          'definitionId',
        ])
      }
      seenDamageAbsorptionTypes.add(damageTypeId)
      return
    }
    if (seenPresets.has(preset)) {
      const label = getCreatureTraitVocabularyEntry(preset)?.label ?? preset
      addCustomRefinementIssue(ctx, creatureTraitTemplateOccurrenceMessage(label), [
        ...path,
        index,
        'definitionId',
      ])
    }
    seenPresets.add(preset)
  })
}

export function refineUniqueIds(
  ids: readonly string[],
  ctx: z.RefinementCtx,
  path: (string | number)[],
  message: string,
): void {
  const seen = new Set<string>()
  ids.forEach((id, index) => {
    if (seen.has(id)) {
      addCustomRefinementIssue(ctx, message, [...path, index, 'id'])
    }
    seen.add(id)
  })
}
