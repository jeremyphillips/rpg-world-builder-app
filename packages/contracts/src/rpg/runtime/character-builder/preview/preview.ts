import type { CharacterDerivedProfile } from '../../character/derive/profile'
import { isArmorEquipment } from '../../../content/equipment'
import { deriveCharacterProfile } from '../../character/derive/profile'
import { formatFieldMessage } from '../../../../validation/define-message'
import type { CharacterProficiencies } from '../../character/sheet/proficiencies'
import {
  CHARACTER_EQUIPMENT_INVENTORY_BUCKETS,
  resolveEquippedArmorFromInventory,
} from '../../character/sheet/equipment-inventory'
import { resolveClassFeatureName } from '../../../content/classes/class'
import { characterBuilderPreviewMessages } from '../messages/character-builder-preview-messages'
import { getCharacterBuilderTotalLevel } from '../progression/builder-level'
import { resolveStartingEquipmentResolution } from '../equipment/starting/resolve-starting-equipment-choice-sets'
import {
  resolutionChoiceSetStatuses,
  resolutionChoiceSets,
  type CharacterBuildResolution,
} from '../resolution/resolve-character-build'
import { choiceSetStatusById } from '../resolution/choice-set-status'
import { resolveBuilderAbilityScoreBreakdown } from '../abilities/resolve-builder-ability-score-breakdown'
import { indexCharacterBuildCatalog } from '../context'

// ---------------------------------------------------------------------------
// CharacterBuildPreview — builder right-panel model. Pure function of resolution.
// ---------------------------------------------------------------------------

export type {
  CharacterDerivedAbilityScore as CharacterBuildPreviewAbilityScore,
  CharacterDerivedSavingThrow as CharacterBuildPreviewSavingThrow,
  CharacterDerivedSkill as CharacterBuildPreviewSkill,
  CharacterDerivedSpellcasting as CharacterBuildPreviewSpellcasting,
} from '../../character/derive/profile'

export type CharacterBuildPreview = CharacterDerivedProfile & {
  proficiencies: CharacterProficiencies
  equipmentSummary: string[]
  /** Purchases were retained but no starting equipment option is selected yet. */
  startingEquipmentPending: boolean
  unresolvedChoiceSetIds: string[]
  warnings: string[]
}

const EMPTY_PROFICIENCIES: CharacterProficiencies = {
  skills: [],
  weapons: [],
  armor: [],
  tools: [],
  languages: [],
}

function resolveBuilderEquipmentSummaryFromLoadout(resolution: CharacterBuildResolution): string[] {
  if (resolution.loadout.status !== 'ready') return []
  const { equipment, catalogIndex } = resolution.loadout.loadout
  const labels: string[] = []
  for (const bucket of CHARACTER_EQUIPMENT_INVENTORY_BUCKETS) {
    for (const entry of equipment[bucket]) {
      const item = catalogIndex.equipment.get(entry.equipmentId)
      if (item) labels.push(item.name)
    }
  }
  return labels
}

function resolveBuilderEquipmentSummaryFromChoices(resolution: CharacterBuildResolution): string[] {
  const choiceSets = resolutionChoiceSets(resolution)
  if (!choiceSets) return []

  const labels: string[] = []
  const draft = resolution.draft
  for (const choiceSet of choiceSets) {
    if (choiceSet.choiceType !== 'equipment') continue
    const selections = draft.choiceSelections[choiceSet.id] ?? []
    for (const selectedId of selections) {
      const option = choiceSet.options.find((entry) => entry.id === selectedId)
      if (option) labels.push(option.label)
    }
  }
  return labels
}

function resolveUnresolvedChoiceSetIds(resolution: CharacterBuildResolution): string[] {
  const choiceSets = resolutionChoiceSets(resolution)
  if (!choiceSets) return []

  const statuses = choiceSetStatusById(resolutionChoiceSetStatuses(resolution))
  return choiceSets
    .filter((choiceSet) => {
      if (!choiceSet.required) return false
      return statuses.get(choiceSet.id)?.blocking ?? true
    })
    .map((choiceSet) => choiceSet.id)
}

function resolveBuilderAdvisoryWarnings(resolution: CharacterBuildResolution): string[] {
  if (resolution.loadout.status !== 'ready') return []

  const warnings: string[] = []
  const { effectiveDraft, catalogIndex, characterClass, equipment } = resolution.loadout.loadout
  const classId = effectiveDraft.class.classId
  const resolvedClass = characterClass ?? (classId ? catalogIndex.classes.get(classId) : undefined)
  const unarmoredDefense = resolvedClass?.features.find(
    (feature) => feature.id === 'unarmored-defense',
  )

  const hasBodyArmor = equipment.armor.some((entry) => {
    if (!entry.equipped) return false
    const item = catalogIndex.equipment.get(entry.equipmentId)
    return item && isArmorEquipment(item) && item.category !== 'shields'
  })

  if (unarmoredDefense && resolvedClass && !hasBodyArmor) {
    warnings.push(
      formatFieldMessage(
        characterBuilderPreviewMessages.unarmoredDefenseNotModeled({
          featureName: resolveClassFeatureName(unarmoredDefense, resolvedClass.name),
        }),
      ),
    )
  }

  return warnings
}

function deriveProfileFromResolution(
  resolution: CharacterBuildResolution,
): CharacterDerivedProfile {
  const { draft, context } = resolution
  const rules = context.characterCreationRules
  const isLevelZeroNpc = draft.class.level === 0 && rules.levelZeroNpcs.enabled

  if (resolution.loadout.status !== 'ready') {
    const catalogIndex = indexCharacterBuildCatalog(context.catalog)
    const abilityBreakdown = resolveBuilderAbilityScoreBreakdown(draft, catalogIndex, context)
    return deriveCharacterProfile({
      level: getCharacterBuilderTotalLevel(draft),
      proficiencyBonusOverride: isLevelZeroNpc ? rules.levelZeroNpcs.proficiencyBonus : undefined,
      armorClassRules: rules.armorClass,
      abilityScores: abilityBreakdown.effective,
      characterClass: undefined,
      proficiencies: EMPTY_PROFICIENCIES,
      skillProficiencies: [],
      spellcastingProgression: context.spellcastingProgression,
    })
  }

  const { loadout } = resolution.loadout
  const equippedArmor = resolveEquippedArmorFromInventory({
    equipment: loadout.equipment,
    catalog: loadout.catalogIndex.equipment,
  })
  const abilityBreakdown = resolveBuilderAbilityScoreBreakdown(
    loadout.effectiveDraft,
    loadout.catalogIndex,
    context,
  )

  return deriveCharacterProfile({
    level: getCharacterBuilderTotalLevel(loadout.effectiveDraft),
    proficiencyBonusOverride: isLevelZeroNpc ? rules.levelZeroNpcs.proficiencyBonus : undefined,
    armorClassRules: rules.armorClass,
    abilityScores: abilityBreakdown.effective,
    characterClass: loadout.characterClass,
    proficiencies: loadout.proficiencies,
    skillProficiencies: Array.from(loadout.catalogIndex.skillProficiencies.values()),
    equippedArmor: equippedArmor.pieces.length > 0 ? equippedArmor.pieces : undefined,
    unresolvedEquippedArmor: equippedArmor.unresolvedEntryIds.length > 0,
    spellcastingProgression: context.spellcastingProgression,
  })
}

/** Derives the live preview model from a memoized build resolution. */
export function buildCharacterPreviewFromResolution(
  resolution: CharacterBuildResolution,
): CharacterBuildPreview {
  const derived = deriveProfileFromResolution(resolution)
  const proficiencies =
    resolution.loadout.status === 'ready'
      ? resolution.loadout.loadout.proficiencies
      : EMPTY_PROFICIENCIES
  const equipmentSummary =
    resolution.loadout.status === 'ready'
      ? resolveBuilderEquipmentSummaryFromLoadout(resolution)
      : resolveBuilderEquipmentSummaryFromChoices(resolution)

  const catalogIndex =
    resolution.loadout.status === 'ready' ? resolution.loadout.loadout.catalogIndex : null

  return {
    ...derived,
    proficiencies,
    equipmentSummary,
    startingEquipmentPending:
      catalogIndex !== null
        ? resolveStartingEquipmentResolution(resolution.draft, catalogIndex) ===
          'unresolvedWithPurchases'
        : false,
    unresolvedChoiceSetIds: resolveUnresolvedChoiceSetIds(resolution),
    warnings: resolveBuilderAdvisoryWarnings(resolution),
  }
}
