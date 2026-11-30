import '../creature/traits/light-sensitivity-family-registrations'
import { getCreatureTraitTemplate } from '../creature/traits/templates'
import { getCreatureTraitVocabularyEntry } from '../../vocab/creature/trait-vocabulary'
import { resolveRegisteredPresetLabel } from '../preset-family/preset-family-registry'
import type { ContentTrait } from '../lib/grants/grants'
import type { DerivedNameInput } from './derive-name-input'
import { resolveAuthoredName } from './resolve-authored-name'
import { resolveDerivedDisplayName } from './resolve-derived-display-name'
import type { ResolvedDisplayName } from '../../primitives/facing/resolved-display-name'

type MonsterPresetTraitLike = {
  definitionId?: string
  familyId?: string
  recognizedPresetId?: string
  nameOverride?: string
}

function templateDerivedInput(trait: {
  templateId: string
  familyId?: string
  recognizedPresetId?: string
}): DerivedNameInput | undefined {
  const template = getCreatureTraitTemplate(trait.templateId)
  if (!template) return undefined
  if (trait.familyId || trait.recognizedPresetId) {
    const labels = resolveRegisteredPresetLabel(
      trait.templateId,
      trait.familyId,
      trait.recognizedPresetId,
    )
    if (!labels) {
      return {
        kind: 'base',
        base: {
          kind: 'unresolved-preset',
          fallbackLabel: template.label,
        },
      }
    }
    if (labels.presetLabel) {
      return { kind: 'base', base: { kind: 'recognized-preset', label: labels.presetLabel } }
    }
    if (labels.familyLabel) {
      return { kind: 'base', base: { kind: 'family', label: labels.familyLabel } }
    }
  }
  return { kind: 'base', base: { kind: 'definition', label: template.label } }
}

function monsterPresetDerivedInput(trait: MonsterPresetTraitLike): DerivedNameInput | undefined {
  const definitionId = trait.definitionId
  if (!definitionId) return undefined
  const vocabulary = getCreatureTraitVocabularyEntry(definitionId)
  if (trait.familyId || trait.recognizedPresetId) {
    const labels = resolveRegisteredPresetLabel(
      definitionId,
      trait.familyId,
      trait.recognizedPresetId,
    )
    if (!labels) {
      const fallback = vocabulary?.label ?? definitionId
      return { kind: 'base', base: { kind: 'unresolved-preset', fallbackLabel: fallback } }
    }
    if (labels.presetLabel) {
      return { kind: 'base', base: { kind: 'recognized-preset', label: labels.presetLabel } }
    }
    if (labels.familyLabel) {
      return { kind: 'base', base: { kind: 'family', label: labels.familyLabel } }
    }
  }
  const label = vocabulary?.label ?? definitionId
  return { kind: 'base', base: { kind: 'definition', label } }
}

export function resolveTraitDisplayName(trait: ContentTrait): ResolvedDisplayName {
  if (trait.kind === 'custom') {
    return resolveAuthoredName(trait.name)
  }
  if (trait.kind === 'grant') {
    const override = trait.nameOverride?.trim()
    if (override)
      return resolveDerivedDisplayName({
        kind: 'override',
        name: override,
        base: { kind: 'definition', label: '' },
      })
    return resolveAuthoredName(undefined)
  }
  if (trait.kind === 'template') {
    const override = trait.nameOverride?.trim()
    const base = templateDerivedInput(trait)
    if (!base) return resolveAuthoredName(override)
    if (override) {
      return resolveDerivedDisplayName({
        kind: 'override',
        name: override,
        base: base.kind === 'base' ? base.base : { kind: 'definition', label: trait.templateId },
      })
    }
    return resolveDerivedDisplayName(base)
  }
  return resolveAuthoredName(undefined)
}

export function resolveMonsterPresetTraitDisplayName(
  trait: MonsterPresetTraitLike,
): ResolvedDisplayName {
  const override = trait.nameOverride?.trim()
  const base = monsterPresetDerivedInput(trait)
  if (!base) return resolveAuthoredName(override)
  if (override) {
    return resolveDerivedDisplayName({
      kind: 'override',
      name: override,
      base:
        base.kind === 'base' ? base.base : { kind: 'definition', label: trait.definitionId ?? '' },
    })
  }
  return resolveDerivedDisplayName(base)
}
