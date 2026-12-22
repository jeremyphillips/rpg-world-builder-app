import type { CharacterClass, ContentGrant, Species, SystemRulesetId } from '@rpg/contracts'
import {
  expandGrantOccurrences,
  inspectCatalogGrantUsage,
  normalizeGrantGroups,
  type resolveGrantGroupsFromContent,
} from '@rpg/contracts'

import { loadSeedClasses } from '../classes'
import { loadSeedSpecies } from '../species'

export type GrantCoverageInventory = {
  normalizeRoundTripFailures: string[]
  choiceShapeKeys: string[]
  heritageOptionCounts: Record<string, number>
  classSkillChoose: Record<string, number>
  unavailableCatalogReferences: number
}

type InventoryAccumulator = {
  normalizeRoundTripFailures: string[]
  choiceShapes: Set<string>
  heritageOptionCounts: Record<string, number>
  classSkillChoose: Record<string, number>
}

function createInventoryAccumulator(): InventoryAccumulator {
  return {
    normalizeRoundTripFailures: [],
    choiceShapes: new Set(),
    heritageOptionCounts: {},
    classSkillChoose: {},
  }
}

function toGrantCoverageInventory(
  acc: InventoryAccumulator,
  unavailableCatalogReferences: number,
): GrantCoverageInventory {
  return {
    normalizeRoundTripFailures: acc.normalizeRoundTripFailures,
    choiceShapeKeys: Array.from(acc.choiceShapes).sort(),
    heritageOptionCounts: acc.heritageOptionCounts,
    classSkillChoose: acc.classSkillChoose,
    unavailableCatalogReferences,
  }
}

function recordNormalizeFailure(
  acc: InventoryAccumulator,
  path: string,
  groups: Parameters<typeof normalizeGrantGroups>[0],
  parentUnlock?: Parameters<typeof normalizeGrantGroups>[1],
): void {
  const normalized = normalizeGrantGroups(groups, parentUnlock)
  if (JSON.stringify(normalized) !== JSON.stringify(groups)) {
    acc.normalizeRoundTripFailures.push(path)
  }
}

function equipmentChoiceShapeKey(grant: ContentGrant): string | undefined {
  if (grant.kind !== 'equipment' || grant.grant.kind !== 'choice') return undefined

  const pool = grant.grant.pool
  if (pool.source === 'filtered' && pool.equipmentKind === 'tool') {
    return 'equipment:filtered:tool'
  }
  return 'equipment:choice'
}

function proficiencyChoiceShapeKey(grant: ContentGrant): string | undefined {
  const isProficiencyGrant =
    grant.kind === 'skillProficiency' ||
    grant.kind === 'toolProficiency' ||
    grant.kind === 'weaponProficiency' ||
    grant.kind === 'armorTraining'

  if (!isProficiencyGrant || grant.grant.kind !== 'choice') return undefined

  return `${grant.kind}:pool:${grant.grant.pool.source}`
}

function grantChoiceShapeKey(grant: ContentGrant): string | undefined {
  if (grant.kind === 'damageType') return 'damageType:heritage'
  if (grant.kind === 'featChoice') return `featChoice:${grant.category}`
  if (grant.kind === 'exclusiveGrantChoice') return 'exclusiveGrantChoice'
  if (grant.kind === 'languageChoice') {
    if (grant.categories?.length) return 'languageChoice:categories'
    if (grant.from?.length) return 'languageChoice:from'
    return 'languageChoice'
  }

  return equipmentChoiceShapeKey(grant) ?? proficiencyChoiceShapeKey(grant)
}

function collectGrantChoiceShapes(grants: ContentGrant[], shapes: Set<string>): void {
  for (const grant of grants) {
    const key = grantChoiceShapeKey(grant)
    if (key) shapes.add(key)
  }
}

type GrantInventoryCarrier = Parameters<typeof resolveGrantGroupsFromContent>[0] & { id: string }

function walkGrantGroupsAtLevel1(
  acc: InventoryAccumulator,
  path: string,
  content: GrantInventoryCarrier,
  parentLevel: number,
  parentUnlock: { level: number } | undefined,
): void {
  if (content.grantGroups?.length) {
    recordNormalizeFailure(acc, path, content.grantGroups, parentUnlock)
  }
  const host = path.includes('/heritage/')
    ? 'heritageOption'
    : path.includes('/feature/')
      ? 'classFeature'
      : 'speciesTrait'
  const ownerId = path.split('/')[0] ?? path
  const trait = {
    kind: content.kind,
    id: content.id,
    grantGroups: content.grantGroups,
  }
  const grants = expandGrantOccurrences(
    [
      {
        trait,
        source: path,
        host,
        ownerId,
        assignmentId: content.id,
        parentLevel,
        unlockAxis: host === 'classFeature' ? 'owning-class' : 'character',
      },
    ],
    { characterLevel: 1, respectRowAvailability: false },
  ).map((occurrence) => occurrence.grant)
  collectGrantChoiceShapes(grants, acc.choiceShapes)
}

function accumulateGrantContent(
  acc: InventoryAccumulator,
  path: string,
  content: GrantInventoryCarrier,
  parentLevel: number,
  parentUnlock: { level: number } | undefined,
): void {
  walkGrantGroupsAtLevel1(acc, path, content, parentLevel, parentUnlock)
}

function accumulateSpecies(species: Species, acc: InventoryAccumulator): void {
  for (const trait of species.traits) {
    accumulateGrantContent(acc, `${species.slug}/trait/${trait.id}`, trait, 1, { level: 1 })
  }

  if (!species.heritage) return

  acc.choiceShapes.add('heritage')
  acc.heritageOptionCounts[species.slug] = species.heritage.options.length

  for (const option of species.heritage.options) {
    accumulateGrantContent(acc, `${species.slug}/heritage/${option.id}`, option, 1, { level: 1 })
  }
}

function accumulateStartingEquipmentChoices(cls: CharacterClass, acc: InventoryAccumulator): void {
  const startingEquipment = cls.characterCreation?.startingEquipment
  if (!startingEquipment) return

  acc.choiceShapes.add('classes/character-creation/starting-equipment')

  for (const option of startingEquipment.options) {
    for (const item of option.items) {
      if (item.kind !== 'choice') continue
      const pool = item.pool
      if (pool.source === 'filtered' && pool.equipmentKind === 'tool') {
        acc.choiceShapes.add('equipment:filtered:tool')
      }
    }
  }
}

function accumulateClassFeatures(cls: CharacterClass, acc: InventoryAccumulator): void {
  for (const feature of cls.features) {
    if (feature.kind !== 'custom') continue
    if (feature.grantGroups?.length) {
      recordNormalizeFailure(acc, `${cls.slug}/feature/${feature.id}`, feature.grantGroups, {
        level: feature.level,
      })
    }
    if (feature.level !== 1) continue

    walkGrantGroupsAtLevel1(acc, `${cls.slug}/feature/${feature.id}`, feature, feature.level, {
      level: feature.level,
    })
  }
}

function accumulateClass(cls: CharacterClass, acc: InventoryAccumulator): void {
  const skillChoice = cls.characterCreation?.proficiencies?.skills?.choices?.[0]
  if (skillChoice && skillChoice.choose > 0) {
    acc.choiceShapes.add('classSkills:choose:from')
    acc.classSkillChoose[cls.slug] = skillChoice.choose
  }

  accumulateStartingEquipmentChoices(cls, acc)
  accumulateClassFeatures(cls, acc)
}

export function buildGrantCoverageInventory(rulesetId: SystemRulesetId): GrantCoverageInventory {
  const acc = createInventoryAccumulator()
  const species = loadSeedSpecies(rulesetId)
  const classes = loadSeedClasses(rulesetId)

  for (const row of species) {
    accumulateSpecies(row, acc)
  }
  for (const cls of classes) {
    accumulateClass(cls, acc)
  }

  const usage = inspectCatalogGrantUsage({
    species,
    classes,
    spells: new Set(),
    equipment: new Set(),
    characterLevel: 1,
  })

  return toGrantCoverageInventory(acc, usage.unavailableReferences.length)
}
