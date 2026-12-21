import {
  availableClassFeatures,
  type EquipmentCatalogContext,
  type EquipmentCatalogScope,
  presentEquipmentReferenceDisplayName,
  resolveEquipmentSlugReference,
  formatToolProficiencyPoolLabel,
  getAbilityCompactLabel,
  getAbilityLabel,
  getArmorCategoryEntry,
  getToolCategoryEntry,
  getWeaponCategoryEntry,
  classSkillChoiceDisplaySummary,
  isMeaningfulToolProficiencyChoice,
  getProficiencyDomainCompactLabel,
  type CharacterClass,
  type ClassBodyFeature,
  type ClassFeature,
  type FacingResolution,
  type ProficiencyChoice,
  type ResolvedSpellcastingProgressionConfig,
  resolveClassFeatureName,
  type AuthoringSpellCatalogStatus,
  type Spell,
  type GrantRulesProseContext,
} from '@rpg/contracts'

import { isSubclassChoiceFeatureRow } from './class-subclass-choice-features'
import {
  classFeatureDetailTitle,
  resolveClassFeatureDetailFacing,
} from './class-display-facing.lib'

import type { ContentStatRowData } from '../../lib/detail/metadata/content-stat-rows'
import { joinInlineMetadata } from '@rpg/contracts/primitives'

export const CLASS_STAT_LABELS = {
  hitDie: 'Hit Die',
  primaryAbilities: 'Primary Abilities',
  savingThrows: 'Saving Throws',
} as const

export const CLASS_SECTION_LABELS = {
  proficiencies: 'Proficiencies',
} as const

export const CLASS_PROFICIENCY_GROUP_LABELS = {
  granted: 'Granted Proficiencies',
  choices: 'Proficiency Choices',
} as const

export const CLASS_PROFICIENCY_ROW_LABELS = {
  armorTraining: 'Armor Training',
  weapons: 'Weapons',
  tools: 'Tools',
  skills: getProficiencyDomainCompactLabel('skill'),
  languages: 'Languages',
} as const

export const CLASS_DISPLAY_NONE = 'None' as const

export type ClassDisplaySurface = 'content-detail' | 'builder-sheet'

/** Fields the detail view model actually reads — preview may supply an in-memory source. */
export type ClassDetailViewModelSource = Pick<
  CharacterClass,
  'name' | 'hitDie' | 'primaryAbilities' | 'proficiencies' | 'features'
> & {
  description?: string
  characterCreation?: CharacterClass['characterCreation']
}

export type ClassDisplayVocabulary = {
  resolveEquipmentLabel: (slug: string) => string
  resolveSkillName?: GrantRulesProseContext['resolveSkillName']
  equipmentReferences?: GrantRulesProseContext['equipmentReferences']
}

export function buildClassEquipmentVocabulary(
  catalog: EquipmentCatalogContext,
  expectedScope: EquipmentCatalogScope,
): ClassDisplayVocabulary {
  return {
    equipmentReferences: { catalog, scope: expectedScope },
    resolveEquipmentLabel: (slug) =>
      presentEquipmentReferenceDisplayName(
        resolveEquipmentSlugReference(slug, catalog, expectedScope),
      ),
  }
}

export type ClassProficiencyGrantRow = {
  id: 'armor-training' | 'weapons' | 'tools'
  label: string
  value: string
}

export type ClassProficiencyChoiceRow = {
  id: 'skills' | 'tools' | 'languages'
  label: string
  choose: number
  optionSlugs: string[]
  compactSummary: string
  choicePrefix: string
}

export type ClassProficienciesViewModel = {
  id: 'proficiencies'
  title: string
  granted: ClassProficiencyGrantRow[]
  choices: ClassProficiencyChoiceRow[]
}

export type ClassFeatureDetailItem = {
  id: string
  level: number
  title: string
  facing: FacingResolution
}

export type ClassCardViewModel = {
  label: string
  description: string
}

export type ClassDetailViewModel = {
  statRows: ContentStatRowData[]
  descriptionHtml?: string
  sections: Array<
    ClassProficienciesViewModel | { id: 'features'; title: string; items: ClassFeatureDetailItem[] }
  >
}

export type BuildClassDetailViewModelOptions = {
  surface?: ClassDisplaySurface
  features?: CharacterClass['features']
  spellcastingProgression?: ResolvedSpellcastingProgressionConfig
  characterClass?: CharacterClass
  equipmentReferences?: GrantRulesProseContext['equipmentReferences']
  resolveSkillName?: GrantRulesProseContext['resolveSkillName']
  spellCatalogStatus?: AuthoringSpellCatalogStatus
  spellsById?: ReadonlyMap<string, Spell>
}

function formatArmorCategoryDisplay(category: string): string {
  if (category === 'shields') return 'Shields'

  const label = getArmorCategoryEntry(category)?.label
  if (label) {
    return label.replace(/ Armor$/, ' armor')
  }

  return category
}

function formatWeaponCategoryDisplay(category: string): string {
  const label = getWeaponCategoryEntry(category)?.label
  if (label) {
    return label.replace(/ Weapon$/, ' weapons')
  }

  return category
}

function formatToolCategoryDisplay(category: string): string {
  const label = getToolCategoryEntry(category)?.label
  return label ?? category
}

function joinDisplayList(values: string[]): string {
  return values.length > 0 ? values.join(', ') : CLASS_DISPLAY_NONE
}

function formatGrantedArmorValue(
  armor: ClassDetailViewModelSource['proficiencies']['armor'],
  vocabulary: ClassDisplayVocabulary,
): string {
  const parts = [
    ...armor.categories.map(formatArmorCategoryDisplay),
    ...armor.items.map(vocabulary.resolveEquipmentLabel),
  ]
  return joinDisplayList(parts)
}

function formatGrantedWeaponsValue(
  weapons: ClassDetailViewModelSource['proficiencies']['weapons'],
  vocabulary: ClassDisplayVocabulary,
): string {
  const parts = [
    ...weapons.categories.map(formatWeaponCategoryDisplay),
    ...weapons.items.map(vocabulary.resolveEquipmentLabel),
  ]

  return joinDisplayList(parts)
}

function formatGrantedToolsValue(
  tools: NonNullable<ClassDetailViewModelSource['proficiencies']['tools']>,
  vocabulary: ClassDisplayVocabulary,
): string {
  const parts = [
    ...tools.categories.map(formatToolCategoryDisplay),
    ...tools.items.map(vocabulary.resolveEquipmentLabel),
  ]

  return joinDisplayList(parts)
}

function hasGrantedTools(
  tools: ClassDetailViewModelSource['proficiencies']['tools'] | undefined,
): boolean {
  if (!tools) return false
  return tools.categories.length > 0 || tools.items.length > 0
}

function buildGrantedProficiencyRows(
  characterClass: ClassDetailViewModelSource,
  vocabulary: ClassDisplayVocabulary,
): ClassProficiencyGrantRow[] {
  const { proficiencies } = characterClass
  const rows: ClassProficiencyGrantRow[] = [
    {
      id: 'armor-training',
      label: CLASS_PROFICIENCY_ROW_LABELS.armorTraining,
      value: formatGrantedArmorValue(proficiencies.armor, vocabulary),
    },
    {
      id: 'weapons',
      label: CLASS_PROFICIENCY_ROW_LABELS.weapons,
      value: formatGrantedWeaponsValue(proficiencies.weapons, vocabulary),
    },
  ]

  if (hasGrantedTools(proficiencies.tools)) {
    rows.push({
      id: 'tools',
      label: CLASS_PROFICIENCY_ROW_LABELS.tools,
      value: formatGrantedToolsValue(proficiencies.tools!, vocabulary),
    })
  }

  return rows
}

function buildChoicePrefix(choose: number): string {
  return `Choose ${choose} from`
}

function buildCompactSummary(choose: number, optionCount: number): string {
  if (choose === 0 || optionCount === 0) return CLASS_DISPLAY_NONE
  return `${buildChoicePrefix(choose)} ${optionCount} options`
}

function buildProficiencyChoiceRow({
  id,
  label,
  choose,
  optionSlugs,
}: {
  id: ClassProficiencyChoiceRow['id']
  label: string
  choose: number
  optionSlugs: string[]
}): ClassProficiencyChoiceRow {
  return {
    id,
    label,
    choose,
    optionSlugs,
    choicePrefix: choose > 0 && optionSlugs.length > 0 ? buildChoicePrefix(choose) : '',
    compactSummary: buildCompactSummary(choose, optionSlugs.length),
  }
}

function buildSkillsChoiceRow(
  characterClass: ClassDetailViewModelSource,
): ClassProficiencyChoiceRow {
  const { choose, optionSlugs } = classSkillChoiceDisplaySummary({
    slug: '',
    characterCreation: characterClass.characterCreation,
  })

  return buildProficiencyChoiceRow({
    id: 'skills',
    label: CLASS_PROFICIENCY_ROW_LABELS.skills,
    choose,
    optionSlugs,
  })
}

function buildToolsChoiceRow(
  characterClass: ClassDetailViewModelSource,
): ClassProficiencyChoiceRow {
  const choice = (characterClass.characterCreation?.proficiencies?.tools?.choices ?? []).find(
    isMeaningfulToolProficiencyChoice,
  )

  if (!choice) {
    return buildProficiencyChoiceRow({
      id: 'tools',
      label: CLASS_PROFICIENCY_ROW_LABELS.tools,
      choose: 0,
      optionSlugs: [],
    })
  }

  if (choice.pool) {
    const poolLabel = formatToolProficiencyPoolLabel(choice.pool)
    return {
      id: 'tools',
      label: CLASS_PROFICIENCY_ROW_LABELS.tools,
      choose: choice.choose,
      optionSlugs: [],
      choicePrefix: `Choose ${choice.choose} from`,
      compactSummary: `Choose ${choice.choose} from ${poolLabel}`,
    }
  }

  const legacyFrom = (choice as ProficiencyChoice).from ?? []
  return buildProficiencyChoiceRow({
    id: 'tools',
    label: CLASS_PROFICIENCY_ROW_LABELS.tools,
    choose: choice.choose,
    optionSlugs: legacyFrom,
  })
}

function buildLanguagesChoiceRow(): ClassProficiencyChoiceRow {
  return buildProficiencyChoiceRow({
    id: 'languages',
    label: CLASS_PROFICIENCY_ROW_LABELS.languages,
    choose: 0,
    optionSlugs: [],
  })
}

function buildProficiencyChoiceRows(
  characterClass: ClassDetailViewModelSource,
  surface: ClassDisplaySurface,
): ClassProficiencyChoiceRow[] {
  const skills = buildSkillsChoiceRow(characterClass)
  const tools = buildToolsChoiceRow(characterClass)
  const languages = buildLanguagesChoiceRow()

  if (surface === 'builder-sheet') {
    return [skills, tools].filter((row) => row.compactSummary !== CLASS_DISPLAY_NONE)
  }

  return [skills, tools, languages]
}

function buildClassStatRows(
  characterClass: ClassDetailViewModelSource,
  surface: ClassDisplaySurface,
): ContentStatRowData[] {
  const hitDieValue =
    surface === 'builder-sheet'
      ? `d${characterClass.hitDie}`
      : `d${characterClass.hitDie} per level`

  return [
    {
      label: CLASS_STAT_LABELS.hitDie,
      value: hitDieValue,
    },
    {
      label: CLASS_STAT_LABELS.primaryAbilities,
      value: characterClass.primaryAbilities.map(getAbilityLabel).join(', '),
    },
    {
      label: CLASS_STAT_LABELS.savingThrows,
      value: characterClass.proficiencies.savingThrows.map(getAbilityLabel).join(', '),
    },
  ]
}

function mapFeatureToDetailItem(
  feature: ClassFeature,
  options: {
    className: string
    characterClass?: CharacterClass
    spellcastingProgression?: ResolvedSpellcastingProgressionConfig
    equipmentReferences?: GrantRulesProseContext['equipmentReferences']
    resolveSkillName?: GrantRulesProseContext['resolveSkillName']
    spellCatalogStatus?: AuthoringSpellCatalogStatus
    spellsById?: ReadonlyMap<string, Spell>
  },
): ClassFeatureDetailItem {
  const facing = resolveClassFeatureDetailFacing(feature, options)
  const title = classFeatureDetailTitle(feature, facing, options.className)

  return {
    id: feature.id,
    level: feature.level,
    title,
    facing,
  }
}

function sortFeatures(features: readonly ClassFeature[], className: string): ClassFeature[] {
  return [...features].sort(
    (a, b) =>
      a.level - b.level ||
      resolveClassFeatureName(a, className).localeCompare(resolveClassFeatureName(b, className)),
  )
}

function buildFeaturesSection(
  characterClass: ClassDetailViewModelSource,
  features: readonly ClassFeature[],
  options?: BuildClassDetailViewModelOptions,
): Extract<ClassDetailViewModel['sections'][number], { id: 'features' }> {
  return {
    id: 'features',
    title: `${characterClass.name} Class Features`,
    items: sortFeatures(features, characterClass.name).map((feature) =>
      mapFeatureToDetailItem(feature, {
        className: characterClass.name,
        characterClass: options?.characterClass,
        spellcastingProgression: options?.spellcastingProgression,
        spellCatalogStatus: options?.spellCatalogStatus,
        equipmentReferences: options?.equipmentReferences,
        resolveSkillName: options?.resolveSkillName,
        spellsById: options?.spellsById,
      }),
    ),
  }
}

export type ProjectVisibleClassFeaturesOptions = {
  subclassingEnabled?: boolean
  surface?: 'content-detail' | 'builder-sheet'
}

/** Campaign-available class features for display and progression surfaces. */
export function projectVisibleClassFeatures(
  features: readonly ClassBodyFeature[],
  options: ProjectVisibleClassFeaturesOptions = {},
): ClassBodyFeature[] {
  let visible = availableClassFeatures(features)
  if (options.subclassingEnabled === false) {
    visible = visible.filter((feature) => !isSubclassChoiceFeatureRow(feature))
  }
  if (options.surface === 'builder-sheet') {
    visible = visible.filter((feature) => feature.level === 1)
  }
  return visible
}

export function buildClassCardViewModel(characterClass: CharacterClass): ClassCardViewModel {
  const abilities = characterClass.primaryAbilities.map(getAbilityCompactLabel).join(' or ')

  return {
    label: characterClass.name,
    description: joinInlineMetadata([`${abilities}`, `d${characterClass.hitDie} Hit Die`]),
  }
}

export function buildClassDetailViewModel(
  characterClass: ClassDetailViewModelSource,
  vocabulary: ClassDisplayVocabulary,
  options: BuildClassDetailViewModelOptions = {},
): ClassDetailViewModel {
  const surface = options.surface ?? 'content-detail'
  const features = options.features ?? characterClass.features
  const visibleFeatures = projectVisibleClassFeatures(features, { surface })
  const characterClassForRules =
    options.characterClass ??
    ('spellcasting' in characterClass ? (characterClass as CharacterClass) : undefined)

  const sections: ClassDetailViewModel['sections'] = [
    {
      id: 'proficiencies',
      title: CLASS_SECTION_LABELS.proficiencies,
      granted: buildGrantedProficiencyRows(characterClass, vocabulary),
      choices: buildProficiencyChoiceRows(characterClass, surface),
    },
  ]

  if (visibleFeatures.length > 0) {
    sections.push(
      buildFeaturesSection(characterClass, visibleFeatures, {
        ...options,
        equipmentReferences: vocabulary.equipmentReferences,
        resolveSkillName: vocabulary.resolveSkillName,
        characterClass: characterClassForRules,
      }),
    )
  }

  return {
    statRows: buildClassStatRows(characterClass, surface),
    descriptionHtml: characterClass.description,
    sections,
  }
}
