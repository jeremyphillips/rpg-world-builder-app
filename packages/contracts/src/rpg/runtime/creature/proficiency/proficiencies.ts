import type { Equipment } from '../../../content/equipment'
import { isArmorEquipment } from '../../../content/equipment'
import type { ArmorCategory } from '../../../vocab/armor/category'
import { ARMOR_CATEGORIES } from '../../../vocab/armor/category'
import { resolveCreatureArmorSlot } from '../../../content/equipment/armor-slot'
import type {
  CreatureWeaponProficiencies,
  CreatureWeaponProficiencyTarget,
} from '../../../content/creature'
import type { WeaponCategory } from '../../../vocab/weapon/category'
import type { SkillProficiency } from '../../../content/skill-proficiency'
import type {
  ArmorTrainingPool,
  SkillProficiencyPool,
  ToolProficiencyPool,
  WeaponProficiencyPool,
} from '../../../content/lib/grants/proficiency-grant'
import { getSkillName } from '../../../content/skill-proficiency'
import type { ToolCategory } from '../../../vocab/equipment/tool-category'
import type { CreatureEquipmentCatalog } from '../equipment/equipment'
import { equipmentIdMatchesReference } from '../equipment/equipment-id-match'
import { toEquipmentContentId } from '../equipment/equipment'

// ---------------------------------------------------------------------------
// Creature proficiency primitives — expands grant pools against catalog
// vocabulary. Reusable across character, NPC, and monster runtime surfaces; no
// builder or character-sheet dependencies.
// ---------------------------------------------------------------------------

export type CreatureSkillCatalog = ReadonlyMap<string, SkillProficiency>

/** Neutral tool-proficiency target shared by character sheets and future monster stat blocks. */
export type CreatureToolProficiencyTarget = {
  toolId?: string
  toolCategory?: ToolCategory
}

function toolIdMatchesEquipment(
  toolId: string,
  equipment: Extract<Equipment, { kind: 'tool' }>,
): boolean {
  return equipmentIdMatchesReference({
    reference: toolId,
    equipment,
    rulesetId: equipment.rulesetId,
  })
}

function weaponIdMatchesEquipment(
  weaponId: string,
  equipment: Extract<Equipment, { kind: 'weapon' }>,
): boolean {
  return (
    weaponId === equipment.id ||
    weaponId === equipment.slug ||
    toEquipmentContentId(equipment.rulesetId, weaponId) === equipment.id
  )
}

/** Returns true when weapon proficiency targets cover a catalog weapon row. */
export function isWeaponProficient(
  weapon: Extract<Equipment, { kind: 'weapon' }>,
  targets: readonly CreatureWeaponProficiencyTarget[],
): boolean {
  return targets.some(
    (entry) =>
      (entry.weaponId !== undefined && weaponIdMatchesEquipment(entry.weaponId, weapon)) ||
      (entry.weaponCategory !== undefined && entry.weaponCategory === weapon.category),
  )
}

/** Expands a grant set to XOR target rows (categories first, then items; sorted within each bucket). */
export function creatureWeaponProficiencyTargetsFromGrantSet(
  grant: CreatureWeaponProficiencies,
): CreatureWeaponProficiencyTarget[] {
  const categories = [...grant.categories].sort() as WeaponCategory[]
  const items = [...grant.items].sort()
  return [
    ...categories.map((weaponCategory) => ({ weaponCategory })),
    ...items.map((weaponId) => ({ weaponId })),
  ]
}

/** Folds target rows into a deduped grant set (sorted categories and items). */
export function creatureWeaponProficiencyGrantSetFromTargets(
  targets: readonly CreatureWeaponProficiencyTarget[],
): CreatureWeaponProficiencies {
  const categories = new Set<WeaponCategory>()
  const items = new Set<string>()
  for (const target of targets) {
    if (target.weaponCategory !== undefined) categories.add(target.weaponCategory)
    if (target.weaponId !== undefined) items.add(target.weaponId)
  }
  return {
    categories: [...categories].sort(),
    items: [...items].sort(),
  }
}

/** Returns true when a monster/class weapon grant set covers a catalog weapon row. */
export function isWeaponProficientFromGrantSet(
  weapon: Extract<Equipment, { kind: 'weapon' }>,
  grant: CreatureWeaponProficiencies,
): boolean {
  return isWeaponProficient(weapon, creatureWeaponProficiencyTargetsFromGrantSet(grant))
}

/** Returns true when proficiency rows cover a catalog tool row. */
export function isToolProficient(args: {
  equipment: Extract<Equipment, { kind: 'tool' }>
  proficiencies: readonly CreatureToolProficiencyTarget[]
}): boolean {
  const { equipment, proficiencies } = args

  return proficiencies.some(
    (entry) =>
      (entry.toolCategory !== undefined && entry.toolCategory === equipment.toolCategory) ||
      (entry.toolId !== undefined && toolIdMatchesEquipment(entry.toolId, equipment)),
  )
}

function findSkillByIdOrSlug(
  skills: CreatureSkillCatalog,
  skillId: string,
): SkillProficiency | undefined {
  const byId = skills.get(skillId)
  if (byId) return byId

  for (const skill of skills.values()) {
    if (skill.slug === skillId) return skill
  }

  return undefined
}

/** Returns catalog skill rows matching a skill proficiency grant pool. */
export function listSkillsMatchingPool(args: {
  pool: SkillProficiencyPool
  skills: CreatureSkillCatalog
}): SkillProficiency[] {
  const { pool, skills } = args

  if (pool.source === 'explicit') {
    return pool.skillIds.flatMap((skillId) => {
      const skill = findSkillByIdOrSlug(skills, skillId)
      return skill ? [skill] : []
    })
  }

  return [...skills.values()]
}

/** Returns catalog weapon equipment rows matching a weapon proficiency grant pool. */
export function listWeaponsMatchingPool(args: {
  pool: WeaponProficiencyPool
  equipment: CreatureEquipmentCatalog
  rulesetId: string
}): Equipment[] {
  const { pool, equipment, rulesetId } = args

  if (pool.source === 'explicit') {
    return pool.weaponSlugs.flatMap((slug) => {
      const equipmentId = toEquipmentContentId(rulesetId, slug)
      const row = equipment.get(equipmentId)
      return row?.kind === 'weapon' ? [row] : []
    })
  }

  return [...equipment.values()].filter(
    (row) =>
      row.kind === 'weapon' && (!pool.weaponCategory || row.category === pool.weaponCategory),
  )
}

/** Returns catalog tool equipment rows matching a tool proficiency grant pool. */
export function listToolsMatchingPool(args: {
  pool: ToolProficiencyPool
  equipment: CreatureEquipmentCatalog
  rulesetId: string
}): Equipment[] {
  const { pool, equipment, rulesetId } = args

  if (pool.source === 'explicit') {
    return pool.toolSlugs.flatMap((slug) => {
      const row = findToolEquipmentBySlug(slug, equipment, rulesetId)
      return row ? [row] : []
    })
  }

  if (pool.source === 'any') {
    return [...equipment.values()].filter((row) => row.kind === 'tool')
  }

  const categories = new Set(pool.toolCategories ?? [])
  const explicitSlugs = pool.toolSlugs ?? []

  const fromExplicit = explicitSlugs.flatMap((slug) => {
    const row = findToolEquipmentBySlug(slug, equipment, rulesetId)
    return row ? [row] : []
  })

  const fromCategories =
    categories.size === 0
      ? []
      : [...equipment.values()].filter(
          (row) => row.kind === 'tool' && categories.has(row.toolCategory),
        )

  return dedupeToolsByEquipmentId([...fromExplicit, ...fromCategories])
}

function findToolEquipmentBySlug(
  slug: string,
  equipment: CreatureEquipmentCatalog,
  rulesetId: string,
): Extract<Equipment, { kind: 'tool' }> | undefined {
  const equipmentId = toEquipmentContentId(rulesetId, slug)
  const byId = equipment.get(equipmentId)
  if (byId?.kind === 'tool') return byId

  for (const row of equipment.values()) {
    if (row.kind === 'tool' && row.slug === slug) return row
  }

  return undefined
}

function dedupeToolsByEquipmentId(tools: readonly Equipment[]): Equipment[] {
  const seen = new Set<string>()
  const deduped: Equipment[] = []

  for (const row of tools) {
    if (row.kind !== 'tool' || seen.has(row.id)) continue
    seen.add(row.id)
    deduped.push(row)
  }

  return deduped
}

/**
 * Armor categories implied by owned body armor and shields.
 * Equipped state does not matter, and nothing is stored on the monster.
 */
export function resolveMonsterArmorProficiencyCategories(
  equipment: readonly { equipmentId: string }[],
  catalog: CreatureEquipmentCatalog,
): ArmorCategory[] {
  const owned = new Set<ArmorCategory>()
  for (const entry of equipment) {
    const item = catalog.get(entry.equipmentId)
    if (!item || !isArmorEquipment(item) || !resolveCreatureArmorSlot(item)) continue
    owned.add(item.category)
  }
  return ARMOR_CATEGORIES.filter((category) => owned.has(category))
}

/** Returns catalog armor equipment rows matching an armor training grant pool. */
export function listArmorMatchingPool(args: {
  pool: ArmorTrainingPool
  equipment: CreatureEquipmentCatalog
  rulesetId: string
}): Equipment[] {
  const { pool, equipment, rulesetId } = args

  if (pool.source === 'explicit') {
    return pool.armorSlugs.flatMap((slug) => {
      const equipmentId = toEquipmentContentId(rulesetId, slug)
      const row = equipment.get(equipmentId)
      return row && isArmorEquipment(row) ? [row] : []
    })
  }

  return [...equipment.values()].filter(
    (row) => isArmorEquipment(row) && (!pool.armorCategory || row.category === pool.armorCategory),
  )
}

export type CreatureProficiencyPoolOption = {
  id: string
  label: string
}

/** Maps expanded skill pool rows to selectable option ids and labels. */
export function skillPoolChoiceOptions(
  skills: readonly SkillProficiency[],
): CreatureProficiencyPoolOption[] {
  return skills
    .map((skill) => ({
      id: skill.id,
      label: skill.name ?? getSkillName(skill.slug),
    }))
    .sort((left, right) => left.label.localeCompare(right.label))
}

/** Maps expanded weapon pool rows to selectable option ids and labels. */
export function weaponPoolChoiceOptions(
  weapons: readonly Equipment[],
): CreatureProficiencyPoolOption[] {
  return weapons
    .filter((row): row is Extract<Equipment, { kind: 'weapon' }> => row.kind === 'weapon')
    .map((weapon) => ({
      id: weapon.id,
      label: weapon.name,
    }))
    .sort((left, right) => left.label.localeCompare(right.label))
}

/** Maps expanded tool pool rows to selectable option ids and labels. */
export function toolPoolChoiceOptions(
  tools: readonly Equipment[],
): CreatureProficiencyPoolOption[] {
  return tools
    .filter((row): row is Extract<Equipment, { kind: 'tool' }> => row.kind === 'tool')
    .map((tool) => ({
      id: tool.id,
      label: tool.name,
    }))
    .sort((left, right) => left.label.localeCompare(right.label))
}

/** Maps expanded armor pool rows to selectable option ids and labels. */
export function armorPoolChoiceOptions(
  armorRows: readonly Equipment[],
): CreatureProficiencyPoolOption[] {
  return armorRows
    .filter(isArmorEquipment)
    .map((armor) => ({
      id: armor.id,
      label: armor.name,
    }))
    .sort((left, right) => left.label.localeCompare(right.label))
}
