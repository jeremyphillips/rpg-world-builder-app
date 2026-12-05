import { describe, expect, it } from 'vitest'

import {
  featureDescription,
  requireCustomClassFeature,
  requireCustomSubclassFeature,
} from './class-seed-test-helpers'
import type { ContentGrant } from '@rpg/contracts'

import { expectRichTextHtml } from '../lib/expect-rich-text-html'
import {
  getClassBySlug,
  getSubclassBySlug,
  loadSeedClasses,
  loadSeedSubclasses,
  seedClassSlugs,
} from './index'
import {
  normalizeGrantGroups,
  subclassChoiceFeatureId,
  skillSlugsFromClassChoices,
  listToolsMatchingPool,
  assembleStartingEquipment,
  buildChoiceSetId,
  createEmptyCharacterBuilderDraft,
  indexCharacterBuildCatalog,
  isStartingGoldOption,
  startingEquipmentChoiceSetId,
  startingEquipmentGrantProficiencyChoiceId,
  resolveProgressionTableColumnValue,
  isProgressionContentTable,
  resolveClassSpellcasting,
  resolveSpellsAvailableFromClass,
  type CharacterClass,
  type ProgressionTableColumn,
} from '@rpg/contracts'
import type { Equipment } from '@rpg/contracts'
import { loadSeedEquipment } from '../equipment'
import { resolveIndexedCampaignSpellcastingProgressionConfig } from '../spellcasting-progressions'

const RULESET = 'srd-cc-5.2.1'
const SPELLCASTING_PROGRESSION = resolveIndexedCampaignSpellcastingProgressionConfig(
  RULESET,
  undefined,
)

function spellsAvailableAtClassLevel(cls: CharacterClass, level: number): number {
  if (!cls.spellcasting) return 0
  const resolved = resolveClassSpellcasting(cls, SPELLCASTING_PROGRESSION)
  if (!resolved) return 0
  return resolveSpellsAvailableFromClass(resolved, level)
}

function spellcastingFeatureIntro(cls: CharacterClass): string | undefined {
  const feature = cls.features.find(
    (entry) => entry.id === 'spellcasting' || entry.id === 'pact-magic',
  )
  return feature?.kind === 'spellcasting' ? feature.intro : undefined
}

function asiLevelsFromFeatures(cls: CharacterClass): number[] {
  return cls.features
    .filter((feature) => feature.kind === 'asi')
    .map((feature) => feature.level)
    .sort((a, b) => a - b)
}

function isSubclassChoiceFeature(cls: CharacterClass, feature: CharacterClass['features'][number]) {
  return feature.id === subclassChoiceFeatureId(cls.slug)
}

function expectSubclassChoiceKind(cls: CharacterClass): void {
  const feature = cls.features.find((f) => isSubclassChoiceFeature(cls, f))
  expect(feature?.kind).toBe('subclass-choice')
}

function featureTableColumn(
  cls: CharacterClass,
  featureId: string,
  tableId: string,
  columnId: string,
): ProgressionTableColumn | undefined {
  const feature = cls.features.find((entry) => entry.id === featureId)
  if (!feature || feature.kind !== 'custom') return undefined
  const table = feature.tables?.find((entry) => entry.id === tableId)
  if (!table || !isProgressionContentTable(table)) return undefined
  return table.columns.find((column) => column.id === columnId)
}

function expectNumberColumnEntries(
  cls: CharacterClass,
  featureId: string,
  tableId: string,
  columnId: string,
  entries: { level: number; value: number }[],
): void {
  const column = featureTableColumn(cls, featureId, tableId, columnId)
  expect(column?.valueType).toBe('number')
  if (column?.valueType === 'number') {
    expect(column.entries).toEqual(entries)
  }
}

function expectDiceColumnEntries(
  cls: CharacterClass,
  featureId: string,
  tableId: string,
  columnId: string,
  entries: { level: number; value: { count: number; faces: number } }[],
): void {
  const column = featureTableColumn(cls, featureId, tableId, columnId)
  expect(column?.valueType).toBe('dice')
  if (column?.valueType === 'dice') {
    expect(column.entries).toEqual(entries)
  }
}

function expectClassFeatureDescriptions(cls: CharacterClass): void {
  for (const feature of cls.features) {
    if (feature.kind === 'subclass-choice') {
      expect('description' in feature).toBe(false)
    } else if (feature.kind === 'spellcasting') {
      expect(feature.intro && feature.intro.length > 0).toBe(true)
      expect('description' in feature).toBe(false)
    } else if (feature.kind === 'asi' || feature.kind === 'custom') {
      expect(feature.description && feature.description.length > 0).toBe(true)
    }
  }
}

describe('SRD 5.2.1 class seed', () => {
  const classes = loadSeedClasses(RULESET)
  const subclasses = loadSeedSubclasses(RULESET)

  it('ships all 12 classes and their subclasses (validated against the schema at load)', () => {
    expect(classes).toHaveLength(12)
    expect(subclasses).toHaveLength(12)
    for (const cls of classes) {
      expectSubclassChoiceKind(cls)
    }
  })

  it('uses deterministic system ids and null campaignId', () => {
    for (const cls of classes) {
      expect(cls.id).toBe(`${RULESET}:${cls.slug}`)
      expect(cls.catalogLayer).toBe('system')
      expect(cls.campaignId).toBeNull()
      expect(cls.rulesetId).toBe(RULESET)
    }
  })

  it('does not ship legacy top-level resources', () => {
    for (const cls of classes) {
      expect(Object.hasOwn(cls as Record<string, unknown>, 'resources')).toBe(false)
    }
  })

  it('Wizard has no feature tables after resource migration', () => {
    const wizard = getClassBySlug(RULESET, 'wizard')
    expect(
      wizard.features.every((feature) => feature.kind !== 'custom' || !feature.tables?.length),
    ).toBe(true)
  })

  it('Ranger, Rogue, and Paladin ship flat Weapon Mastery progression tables', () => {
    for (const slug of ['ranger', 'rogue', 'paladin'] as const) {
      expectNumberColumnEntries(
        getClassBySlug(RULESET, slug),
        'weapon-mastery',
        'weapon-mastery-progression',
        'masteries',
        [{ level: 1, value: 2 }],
      )
    }
  })

  it('has unique class slugs', () => {
    const slugs = classes.map((c) => c.slug)
    expect(new Set(slugs).size).toBe(slugs.length)
    expect(seedClassSlugs(RULESET).size).toBe(12)
  })

  it('references existing parent class ids from every subclass', () => {
    const classIds = new Set(classes.map((c) => c.id))
    for (const sub of subclasses) {
      expect(classIds.has(sub.classId)).toBe(true)
    }
  })

  it('stores non-empty descriptions as rich-text HTML', () => {
    for (const cls of classes) {
      expectRichTextHtml(cls.description)
      for (const feature of cls.features) {
        if (
          feature.kind === 'subclass-choice' ||
          feature.kind === 'spellcasting' ||
          !('description' in feature)
        ) {
          continue
        }
        expectRichTextHtml(feature.description)
      }
    }
    for (const sub of subclasses) {
      expectRichTextHtml(sub.description)
      for (const feature of sub.features) {
        expectRichTextHtml(feature.description)
      }
    }
  })

  it('Bard ships full feature prose, prepared spells, and Bardic Die resource', () => {
    const bard = getClassBySlug(RULESET, 'bard')
    expect(bard.features).toHaveLength(15)
    expectClassFeatureDescriptions(bard)
    expect(spellcastingFeatureIntro(bard)).toContain('cast spells through your bardic arts')
    expect(bard.spellcasting?.recommendations).toEqual([
      {
        target: 'cantrips',
        spellIds: ['srd-cc-5.2.1:dancing-lights', 'srd-cc-5.2.1:vicious-mockery'],
      },
      {
        target: 'level1Plus',
        spellIds: [
          'srd-cc-5.2.1:charm-person',
          'srd-cc-5.2.1:color-spray',
          'srd-cc-5.2.1:dissonant-whispers',
          'srd-cc-5.2.1:healing-word',
        ],
      },
    ])
    expect(asiLevelsFromFeatures(bard)).toEqual([4, 8, 12, 16])
    expect(spellsAvailableAtClassLevel(bard, 1)).toBe(4)
    expect(spellsAvailableAtClassLevel(bard, 20)).toBe(22)
    expectDiceColumnEntries(bard, 'bardic-inspiration', 'bardic-inspiration-progression', 'die', [
      { level: 1, value: { count: 1, faces: 6 } },
      { level: 5, value: { count: 1, faces: 8 } },
      { level: 10, value: { count: 1, faces: 10 } },
      { level: 15, value: { count: 1, faces: 12 } },
    ])
    const words = requireCustomClassFeature(bard.features, 'words-of-creation')
    const spellGrant = words.grantGroups?.[0]?.grants?.find(
      (g: ContentGrant) => g.kind === 'spells',
    )
    expect(spellGrant).toMatchObject({
      kind: 'spells',
      availability: 'always_prepared',
      spellIds: ['srd-cc-5.2.1:power-word-heal', 'srd-cc-5.2.1:power-word-kill'],
    })
  })

  it('seeds spellcasting recommendations for other SRD casters', () => {
    expect(getClassBySlug(RULESET, 'cleric').spellcasting?.recommendations).toEqual([
      {
        target: 'cantrips',
        spellIds: [
          'srd-cc-5.2.1:guidance',
          'srd-cc-5.2.1:sacred-flame',
          'srd-cc-5.2.1:thaumaturgy',
        ],
      },
      {
        target: 'level1Plus',
        spellIds: [
          'srd-cc-5.2.1:bless',
          'srd-cc-5.2.1:cure-wounds',
          'srd-cc-5.2.1:guiding-bolt',
          'srd-cc-5.2.1:shield-of-faith',
        ],
      },
    ])
    expect(getClassBySlug(RULESET, 'druid').spellcasting?.recommendations).toEqual([
      {
        target: 'cantrips',
        spellIds: ['srd-cc-5.2.1:druidcraft', 'srd-cc-5.2.1:produce-flame'],
      },
      {
        target: 'level1Plus',
        spellIds: [
          'srd-cc-5.2.1:animal-friendship',
          'srd-cc-5.2.1:cure-wounds',
          'srd-cc-5.2.1:faerie-fire',
          'srd-cc-5.2.1:thunderwave',
        ],
      },
    ])
    expect(getClassBySlug(RULESET, 'paladin').spellcasting?.recommendations).toEqual([
      {
        target: 'level1Plus',
        spellIds: ['srd-cc-5.2.1:heroism', 'srd-cc-5.2.1:searing-smite'],
      },
    ])
    expect(getClassBySlug(RULESET, 'ranger').spellcasting?.recommendations).toEqual([
      {
        target: 'level1Plus',
        spellIds: ['srd-cc-5.2.1:cure-wounds', 'srd-cc-5.2.1:ensnaring-strike'],
      },
    ])
    expect(getClassBySlug(RULESET, 'sorcerer').spellcasting?.recommendations).toEqual([
      {
        target: 'cantrips',
        spellIds: [
          'srd-cc-5.2.1:light',
          'srd-cc-5.2.1:prestidigitation',
          'srd-cc-5.2.1:shocking-grasp',
          'srd-cc-5.2.1:sorcerous-burst',
        ],
      },
      {
        target: 'level1Plus',
        spellIds: ['srd-cc-5.2.1:burning-hands', 'srd-cc-5.2.1:detect-magic'],
      },
    ])
    expect(getClassBySlug(RULESET, 'warlock').spellcasting?.recommendations).toEqual([
      {
        target: 'cantrips',
        spellIds: ['srd-cc-5.2.1:eldritch-blast', 'srd-cc-5.2.1:prestidigitation'],
      },
      {
        target: 'level1Plus',
        spellIds: ['srd-cc-5.2.1:charm-person', 'srd-cc-5.2.1:hex'],
      },
    ])
    expect(getClassBySlug(RULESET, 'wizard').spellcasting?.recommendations).toEqual([
      {
        target: 'cantrips',
        spellIds: ['srd-cc-5.2.1:light', 'srd-cc-5.2.1:mage-hand', 'srd-cc-5.2.1:ray-of-frost'],
      },
      {
        target: 'level1Plus',
        spellIds: [
          'srd-cc-5.2.1:detect-magic',
          'srd-cc-5.2.1:feather-fall',
          'srd-cc-5.2.1:mage-armor',
          'srd-cc-5.2.1:magic-missile',
          'srd-cc-5.2.1:sleep',
          'srd-cc-5.2.1:thunderwave',
        ],
      },
    ])
  })

  it('College of Lore ships four subclass features with rich-text HTML', () => {
    const lore = getSubclassBySlug(RULESET, 'college-of-lore')
    expect(lore.features).toHaveLength(4)
    expect(lore.features.map((f) => f.id)).toEqual([
      'bonus-proficiencies',
      'cutting-words',
      'magical-discoveries',
      'peerless-skill',
    ])
    expect(lore.description).toContain('libraries and universities')
  })

  it('Ranger ships spellcasting prose, prepared spells, and Favored Enemy resource', () => {
    const ranger = getClassBySlug(RULESET, 'ranger')
    expect(ranger.features).toHaveLength(20)
    expectClassFeatureDescriptions(ranger)
    expect(asiLevelsFromFeatures(ranger)).toEqual([4, 8, 12, 16])
    expect(spellcastingFeatureIntro(ranger)).toContain('channel the magical essence of nature')
    expect(spellsAvailableAtClassLevel(ranger, 1)).toBe(2)
    expect(spellsAvailableAtClassLevel(ranger, 19)).toBe(15)
    const favoredEnemy = requireCustomClassFeature(ranger.features, 'favored-enemy')
    const spellGrant = favoredEnemy.grantGroups?.[0]?.grants?.find(
      (g: ContentGrant) => g.kind === 'spells',
    )
    expect(spellGrant).toMatchObject({
      kind: 'spells',
      availability: 'always_prepared',
      spellIds: ['srd-cc-5.2.1:hunters-mark'],
      casting: {
        mode: 'free_cast',
        limitedUse: {
          kind: 'uses',
          count: { kind: 'proficiency-bonus' },
          recovery: { minimumRest: 'long' },
        } as const,
      },
    })
    expectNumberColumnEntries(ranger, 'favored-enemy', 'favored-enemy-progression', 'uses', [
      { level: 1, value: 2 },
      { level: 5, value: 3 },
      { level: 9, value: 4 },
      { level: 13, value: 5 },
      { level: 17, value: 6 },
    ])
  })

  it('Hunter ships five subclass features with rich-text HTML', () => {
    const hunter = getSubclassBySlug(RULESET, 'hunter')
    expect(hunter.tagline).toBe('Protect Nature and People from Destruction')
    expect(hunter.features).toHaveLength(5)
    expect(hunter.features.map((f) => f.id)).toEqual([
      'hunters-lore',
      'hunters-prey',
      'defensive-tactics',
      'superior-hunters-prey',
      'superior-hunters-defense',
    ])
    expect(hunter.description).toContain('protect nature and people')
  })

  it('Rogue ships full feature prose and a subclass choice entry', () => {
    const rogue = getClassBySlug(RULESET, 'rogue')
    expect(rogue.features).toHaveLength(22)
    expectClassFeatureDescriptions(rogue)
    expect(asiLevelsFromFeatures(rogue)).toEqual([4, 8, 10, 12, 16])
    expect(rogue.features.map((f) => f.id)).toContain('rogue-subclass')
    expect(rogue.proficiencies.tools).toEqual({
      categories: [],
      items: ['thieves-tools'],
    })
    const cunningStrike = rogue.features.find((f) => f.id === 'cunning-strike')
    expect(featureDescription(cunningStrike)).toContain('<strong>Poison (Cost: 1d6).</strong>')
    const expertise = rogue.features.find((f) => f.id === 'expertise')
    expect(featureDescription(expertise)).toContain('At Rogue level 6')
  })

  it('Thief ships five subclass features with rich-text HTML', () => {
    const thief = getSubclassBySlug(RULESET, 'thief')
    expect(thief.tagline).toBe('Hunt for Treasure as a Classic Adventurer')
    expect(thief.features).toHaveLength(5)
    expect(thief.features.map((f) => f.id)).toEqual([
      'fast-hands',
      'second-story-work',
      'supreme-sneak',
      'use-magic-device',
      'thiefs-reflexes',
    ])
    expect(thief.description).toContain('burglar, treasure hunter, and explorer')
    const useMagicDevice = thief.features.find((f) => f.id === 'use-magic-device')
    expect(featureDescription(useMagicDevice)).toContain('<em>Spell Scroll</em>')
  })

  it('Barbarian ships full feature prose, resource columns, and no ASI entry', () => {
    const barbarian = getClassBySlug(RULESET, 'barbarian')
    expect(barbarian.features).toHaveLength(23)
    expectClassFeatureDescriptions(barbarian)
    expect(asiLevelsFromFeatures(barbarian)).toEqual([4, 8, 12, 16])
    const rage = barbarian.features.find((f) => f.id === 'rage')
    expect(featureDescription(rage)).toContain('<strong>Damage Resistance.</strong>')
    expect(featureDescription(rage)).toContain('<strong>Duration.</strong>')
    const brutalStrike = barbarian.features.find((f) => f.id === 'brutal-strike')
    expect(featureDescription(brutalStrike)).toContain('<strong>Forceful Blow.</strong>')
    expectNumberColumnEntries(barbarian, 'rage', 'rage-progression', 'uses', [
      { level: 1, value: 2 },
      { level: 3, value: 3 },
      { level: 6, value: 4 },
      { level: 12, value: 5 },
      { level: 17, value: 6 },
    ])
    expectNumberColumnEntries(barbarian, 'rage', 'rage-progression', 'damage-bonus', [
      { level: 1, value: 2 },
      { level: 9, value: 3 },
      { level: 16, value: 4 },
    ])
    expectNumberColumnEntries(
      barbarian,
      'weapon-mastery',
      'weapon-mastery-progression',
      'masteries',
      [
        { level: 1, value: 2 },
        { level: 4, value: 3 },
        { level: 10, value: 4 },
      ],
    )
    const rageUses = featureTableColumn(barbarian, 'rage', 'rage-progression', 'uses')
    const rageDamage = featureTableColumn(barbarian, 'rage', 'rage-progression', 'damage-bonus')
    expect(rageUses && resolveProgressionTableColumnValue(rageUses, 1)).toBe(2)
    expect(rageUses && resolveProgressionTableColumnValue(rageUses, 12)).toBe(5)
    expect(rageDamage && resolveProgressionTableColumnValue(rageDamage, 9)).toBe(3)
    expect(rageDamage?.valueType === 'number' && rageDamage.format).toBe('signed')
    const weaponMasteries = featureTableColumn(
      barbarian,
      'weapon-mastery',
      'weapon-mastery-progression',
      'masteries',
    )
    expect(weaponMasteries && resolveProgressionTableColumnValue(weaponMasteries, 10)).toBe(4)
  })

  it('Path of the Berserker ships four subclass features with rich-text HTML', () => {
    const berserker = getSubclassBySlug(RULESET, 'path-of-the-berserker')
    expect(berserker.tagline).toBe('Channel Rage into Violent Fury')
    expect(berserker.features).toHaveLength(4)
    expect(berserker.features.map((f) => f.id)).toEqual([
      'frenzy',
      'mindless-rage',
      'retaliation',
      'intimidating-presence',
    ])
    expect(berserker.description).toContain('direct their Rage primarily toward violence')
  })

  it('Cleric ships spellcasting prose, prepared spells, Channel Divinity resource, and features', () => {
    const cleric = getClassBySlug(RULESET, 'cleric')
    expect(cleric.features).toHaveLength(14)
    expectClassFeatureDescriptions(cleric)
    expect(asiLevelsFromFeatures(cleric)).toEqual([4, 8, 12, 16])
    expect(spellcastingFeatureIntro(cleric)).toContain('cast spells through prayer and meditation')
    expect(spellsAvailableAtClassLevel(cleric, 1)).toBe(4)
    expect(spellsAvailableAtClassLevel(cleric, 20)).toBe(22)
    const channelDivinity = cleric.features.find((f) => f.id === 'channel-divinity')
    expect(featureDescription(channelDivinity)).toContain('<strong>Divine Spark.</strong>')
    expect(featureDescription(channelDivinity)).toContain('<strong>Turn Undead.</strong>')
    expectNumberColumnEntries(cleric, 'channel-divinity', 'channel-divinity-progression', 'uses', [
      { level: 2, value: 2 },
      { level: 6, value: 3 },
      { level: 18, value: 4 },
    ])
    const greaterIntervention = cleric.features.find((f) => f.id === 'greater-divine-intervention')
    expect(featureDescription(greaterIntervention)).toContain('<em>Wish</em>')
  })

  it('Life Domain ships five subclass features with domain spell grants', () => {
    const life = getSubclassBySlug(RULESET, 'life-domain')
    expect(life.tagline).toBe('Preserve and Heal Those in Need')
    expect(life.features).toHaveLength(5)
    expect(life.features.map((f) => f.id)).toEqual([
      'disciple-of-life',
      'life-domain-spells',
      'preserve-life',
      'blessed-healer',
      'supreme-healing',
    ])
    expect(life.description).toContain('positive energy that helps sustain all life')
    const domainSpells = life.features.find((f) => f.id === 'life-domain-spells')
    // level-3 entry → default group (= feature level); 5/7/9 → level-gated groups
    expect(domainSpells?.grantGroups).toHaveLength(4)
    expect(domainSpells?.grantGroups?.[0]?.grants[0]).toMatchObject({
      kind: 'spells',
      availability: 'always_prepared',
      spellIds: [
        'srd-cc-5.2.1:aid',
        'srd-cc-5.2.1:bless',
        'srd-cc-5.2.1:cure-wounds',
        'srd-cc-5.2.1:lesser-restoration',
      ],
    })
    expect(domainSpells?.grantGroups?.[1]).toMatchObject({
      unlock: { level: 5 },
      grants: [
        {
          kind: 'spells',
          availability: 'always_prepared',
          spellIds: ['srd-cc-5.2.1:mass-healing-word', 'srd-cc-5.2.1:revivify'],
        },
      ],
    })
    expect(domainSpells?.grantGroups?.[3]?.unlock).toEqual({ level: 9 })
  })

  it('Druid ships spellcasting prose, prepared spells, Wild Shape resource, and features', () => {
    const druid = getClassBySlug(RULESET, 'druid')
    expect(druid.features).toHaveLength(16)
    expectClassFeatureDescriptions(druid)
    expect(asiLevelsFromFeatures(druid)).toEqual([4, 8, 12, 16])
    expect(spellcastingFeatureIntro(druid)).toContain('studying the mystical forces of nature')
    expect(spellsAvailableAtClassLevel(druid, 1)).toBe(4)
    expect(spellsAvailableAtClassLevel(druid, 20)).toBe(22)
    const druidic = requireCustomClassFeature(druid.features, 'druidic')
    const druidicGrants = druidic.grantGroups?.[0]?.grants ?? []
    const druidicSpell = druidicGrants.find((g: ContentGrant) => g.kind === 'spells')
    expect(druidicSpell).toMatchObject({
      kind: 'spells',
      availability: 'always_prepared',
      spellIds: ['srd-cc-5.2.1:speak-with-animals'],
    })
    const druidicLanguage = druidicGrants.find((g: ContentGrant) => g.kind === 'languages')
    expect(druidicLanguage).toEqual({
      id: 'druidic-language',
      kind: 'languages',
      languageIds: ['druidic'],
    })
    const wildShape = druid.features.find((f) => f.id === 'wild-shape')
    expect(featureDescription(wildShape)).toContain('<strong>Beast Shapes.</strong>')
    expect(featureDescription(wildShape)).toContain('<strong>Game Statistics.</strong>')
    expectNumberColumnEntries(druid, 'wild-shape', 'wild-shape-progression', 'uses', [
      { level: 2, value: 2 },
      { level: 6, value: 3 },
      { level: 17, value: 4 },
    ])
  })

  it('Circle of the Land ships five subclass features with land spell tables', () => {
    const land = getSubclassBySlug(RULESET, 'circle-of-the-land')
    expect(land.tagline).toBe('Celebrate Connection to the Natural World')
    expect(land.features).toHaveLength(5)
    expect(land.features.map((f) => f.id)).toEqual([
      'circle-of-the-land-spells',
      'lands-aid',
      'natural-recovery',
      'natures-ward',
      'natures-sanctuary',
    ])
    expect(land.description).toContain('safeguard ancient knowledge and rites')
    const circleSpells = land.features.find((f) => f.id === 'circle-of-the-land-spells')
    expect(featureDescription(circleSpells)).toContain('<strong>Arid Land.</strong>')
    expect(featureDescription(circleSpells)).toContain('<em>Fireball</em>')
    const naturesWard = land.features.find((f) => f.id === 'natures-ward')
    expect(featureDescription(naturesWard)).toContain('Temperate: Lightning')
  })

  it('Fighter ships full feature prose, resource columns, and no ASI entry', () => {
    const fighter = getClassBySlug(RULESET, 'fighter')
    expect(fighter.features).toHaveLength(20)
    expectClassFeatureDescriptions(fighter)
    expect(asiLevelsFromFeatures(fighter)).toEqual([4, 6, 8, 12, 14, 16])
    expect(fighter.features.map((f) => f.id)).toEqual([
      'fighting-style',
      'second-wind',
      'weapon-mastery',
      'action-surge',
      'tactical-mind',
      'fighter-subclass',
      'ability-score-improvement-4',
      'extra-attack',
      'tactical-shift',
      'ability-score-improvement-6',
      'ability-score-improvement-8',
      'indomitable',
      'tactical-master',
      'two-extra-attacks',
      'ability-score-improvement-12',
      'studied-attacks',
      'ability-score-improvement-14',
      'ability-score-improvement-16',
      'epic-boon',
      'three-extra-attacks',
    ])
    expectNumberColumnEntries(fighter, 'second-wind', 'second-wind-progression', 'uses', [
      { level: 1, value: 2 },
      { level: 4, value: 3 },
      { level: 10, value: 4 },
    ])
    expectNumberColumnEntries(
      fighter,
      'weapon-mastery',
      'weapon-mastery-progression',
      'masteries',
      [
        { level: 1, value: 3 },
        { level: 4, value: 4 },
        { level: 10, value: 5 },
        { level: 16, value: 6 },
      ],
    )
    expectNumberColumnEntries(fighter, 'indomitable', 'indomitable-progression', 'uses', [
      { level: 9, value: 1 },
      { level: 13, value: 2 },
      { level: 17, value: 3 },
    ])
    const fightingStyle = requireCustomClassFeature(fighter.features, 'fighting-style')
    const fightingStyleGrant = fightingStyle.grantGroups?.[0]?.grants?.find(
      (g) => g.kind === 'featChoice',
    )
    expect(fightingStyleGrant).toMatchObject({
      kind: 'featChoice',
      category: 'fighting-style',
      choose: 1,
      replaceable: true,
      recommendedFeatIds: ['defense'],
    })
    const epicBoon = requireCustomClassFeature(fighter.features, 'epic-boon')
    const epicGrant = epicBoon.grantGroups?.[0]?.grants?.find(
      (g: ContentGrant) => g.kind === 'featChoice',
    )
    expect(epicGrant).toMatchObject({
      kind: 'featChoice',
      category: 'epic-boon',
      choose: 1,
      allowAnyQualifying: true,
      recommendedFeatIds: ['boon-of-combat-prowess'],
    })
  })

  it('Champion ships six subclass features with rich-text HTML', () => {
    const champion = getSubclassBySlug(RULESET, 'champion')
    expect(champion.tagline).toBe('Pursue Physical Excellence in Combat')
    expect(champion.features).toHaveLength(6)
    expect(champion.features.map((f) => f.id)).toEqual([
      'improved-critical',
      'remarkable-athlete',
      'additional-fighting-style',
      'heroic-warrior',
      'superior-critical',
      'survivor',
    ])
    expect(champion.description).toContain('relentless pursuit of victory')
    const survivor = champion.features.find((f) => f.id === 'survivor')
    expect(featureDescription(survivor)).toContain('<strong>Defy Death.</strong>')
    expect(featureDescription(survivor)).toContain('<strong>Heroic Rally.</strong>')
    const additionalFightingStyle = requireCustomSubclassFeature(
      champion.features,
      'additional-fighting-style',
    )
    const champFightingStyleGrant = additionalFightingStyle.grantGroups?.[0]?.grants?.find(
      (g: ContentGrant) => g.kind === 'featChoice',
    )
    expect(champFightingStyleGrant).toMatchObject({
      kind: 'featChoice',
      category: 'fighting-style',
      choose: 1,
    })
  })

  it('Monk ships feature prose and Martial Arts, Focus Points, and Unarmored Movement resources', () => {
    const monk = getClassBySlug(RULESET, 'monk')
    expect(monk.features).toHaveLength(25)
    expectClassFeatureDescriptions(monk)
    expect(asiLevelsFromFeatures(monk)).toEqual([4, 8, 12, 16])
    const martialArts = monk.features.find((f) => f.id === 'martial-arts')
    expect(featureDescription(martialArts)).toContain('<strong>Martial Arts Die.</strong>')
    const monksFocus = monk.features.find((f) => f.id === 'monks-focus')
    expect(featureDescription(monksFocus)).toContain('<strong>Flurry of Blows.</strong>')
    expectDiceColumnEntries(monk, 'martial-arts', 'martial-arts-progression', 'die', [
      { level: 1, value: { count: 1, faces: 6 } },
      { level: 5, value: { count: 1, faces: 8 } },
      { level: 11, value: { count: 1, faces: 10 } },
      { level: 17, value: { count: 1, faces: 12 } },
    ])
    const focusPoints = featureTableColumn(monk, 'monks-focus', 'monks-focus-progression', 'points')
    expect(focusPoints?.valueType).toBe('number')
    if (focusPoints?.valueType === 'number') {
      expect(focusPoints.entries).toHaveLength(19)
      expect(focusPoints.entries.at(-1)).toEqual({ level: 20, value: 20 })
    }
    expectNumberColumnEntries(
      monk,
      'unarmored-movement',
      'unarmored-movement-progression',
      'speed',
      [
        { level: 2, value: 10 },
        { level: 6, value: 15 },
        { level: 10, value: 20 },
        { level: 14, value: 25 },
        { level: 18, value: 30 },
      ],
    )
  })

  it('Warrior of the Open Hand ships four subclass features with rich-text HTML', () => {
    const openHand = getSubclassBySlug(RULESET, 'warrior-of-the-open-hand')
    expect(openHand.tagline).toBe('Master Unarmed Combat Techniques')
    expect(openHand.features).toHaveLength(4)
    expect(openHand.features.map((f) => f.id)).toEqual([
      'open-hand-technique',
      'wholeness-of-body',
      'fleet-step',
      'quivering-palm',
    ])
    expect(openHand.description).toContain('masters of unarmed combat')
    const technique = openHand.features.find((f) => f.id === 'open-hand-technique')
    expect(featureDescription(technique)).toContain('<strong>Addle.</strong>')
    expect(featureDescription(technique)).toContain('<strong>Topple.</strong>')
  })

  it('Paladin ships spellcasting prose, prepared spells, Channel Divinity resource, and features', () => {
    const paladin = getClassBySlug(RULESET, 'paladin')
    expect(paladin.features).toHaveLength(20)
    expectClassFeatureDescriptions(paladin)
    expect(asiLevelsFromFeatures(paladin)).toEqual([4, 8, 12, 16])
    expect(spellcastingFeatureIntro(paladin)).toContain('cast spells through prayer and meditation')
    expect(spellsAvailableAtClassLevel(paladin, 1)).toBe(2)
    expect(spellsAvailableAtClassLevel(paladin, 19)).toBe(15)
    const channelDivinity = paladin.features.find((f) => f.id === 'channel-divinity')
    expect(featureDescription(channelDivinity)).toContain('<strong>Divine Sense.</strong>')
    const paladinsSmite = requireCustomClassFeature(paladin.features, 'paladins-smite')
    const smiteSpell = paladinsSmite.grantGroups?.[0]?.grants?.find(
      (g: ContentGrant) => g.kind === 'spells',
    )
    expect(smiteSpell).toMatchObject({
      kind: 'spells',
      availability: 'always_prepared',
      spellIds: ['srd-cc-5.2.1:divine-smite'],
    })
    expectNumberColumnEntries(paladin, 'channel-divinity', 'channel-divinity-progression', 'uses', [
      { level: 3, value: 2 },
      { level: 11, value: 3 },
    ])
  })

  it('Oath of Devotion ships five subclass features with oath spell grants', () => {
    const devotion = getSubclassBySlug(RULESET, 'oath-of-devotion')
    expect(devotion.tagline).toBe('Uphold the Ideals of Justice and Order')
    expect(devotion.features).toHaveLength(5)
    expect(devotion.features.map((f) => f.id)).toEqual([
      'oath-of-devotion-spells',
      'sacred-weapon',
      'aura-of-devotion',
      'smite-of-protection',
      'holy-nimbus',
    ])
    expect(devotion.description).toContain('knight in shining armor')
    const oathSpells = devotion.features.find((f) => f.id === 'oath-of-devotion-spells')
    // level-3 entry → default group; 5/9/13/17 → level-gated groups
    expect(oathSpells?.grantGroups).toHaveLength(5)
    expect(oathSpells?.grantGroups?.[0]?.grants[0]).toMatchObject({
      kind: 'spells',
      availability: 'always_prepared',
      spellIds: ['srd-cc-5.2.1:protection-from-evil-and-good', 'srd-cc-5.2.1:shield-of-faith'],
    })
    expect(oathSpells?.grantGroups?.[4]).toMatchObject({
      unlock: { level: 17 },
      grants: [
        {
          kind: 'spells',
          availability: 'always_prepared',
          spellIds: ['srd-cc-5.2.1:commune', 'srd-cc-5.2.1:flame-strike'],
        },
      ],
    })
    const holyNimbus = devotion.features.find((f) => f.id === 'holy-nimbus')
    expect(featureDescription(holyNimbus)).toContain('<strong>Holy Ward.</strong>')
    expect(featureDescription(holyNimbus)).toContain('<strong>Sunlight.</strong>')
  })

  it('Sorcerer ships spellcasting prose, prepared spells, Sorcery Points resource, and features', () => {
    const sorcerer = getClassBySlug(RULESET, 'sorcerer')
    expect(sorcerer.features).toHaveLength(13)
    expectClassFeatureDescriptions(sorcerer)
    expect(asiLevelsFromFeatures(sorcerer)).toEqual([4, 8, 12, 16])
    expect(sorcerer.features.map((f) => f.id)).toContain('sorcerer-subclass')
    expect(spellcastingFeatureIntro(sorcerer)).toContain('Drawing from your innate magic')
    expect(spellsAvailableAtClassLevel(sorcerer, 1)).toBe(2)
    expect(spellsAvailableAtClassLevel(sorcerer, 20)).toBe(22)
    const fontOfMagic = sorcerer.features.find((f) => f.id === 'font-of-magic')
    expect(featureDescription(fontOfMagic)).toContain('<strong>Creating Spell Slots.</strong>')
    expect(featureDescription(fontOfMagic)).toContain('Min. Sorcerer Level 9')
    const innateSorcery = sorcerer.features.find((f) => f.id === 'innate-sorcery')
    expect(featureDescription(innateSorcery)).toContain(
      'spell save DC of your Sorcerer spells increases by 1',
    )
    expectNumberColumnEntries(sorcerer, 'font-of-magic', 'font-of-magic-progression', 'points', [
      { level: 2, value: 2 },
      { level: 3, value: 3 },
      { level: 4, value: 4 },
      { level: 5, value: 5 },
      { level: 6, value: 6 },
      { level: 7, value: 7 },
      { level: 8, value: 8 },
      { level: 9, value: 9 },
      { level: 10, value: 10 },
      { level: 11, value: 11 },
      { level: 12, value: 12 },
      { level: 13, value: 13 },
      { level: 14, value: 14 },
      { level: 15, value: 15 },
      { level: 16, value: 16 },
      { level: 17, value: 17 },
      { level: 18, value: 18 },
      { level: 19, value: 19 },
      { level: 20, value: 20 },
    ])
  })

  it('Draconic Sorcery ships five subclass features with draconic spell grants', () => {
    const draconic = getSubclassBySlug(RULESET, 'draconic-sorcery')
    expect(draconic.tagline).toBe('Breathe the Magic of Dragons')
    expect(draconic.features).toHaveLength(5)
    expect(draconic.features.map((f) => f.id)).toEqual([
      'draconic-resilience',
      'draconic-spells',
      'elemental-affinity',
      'dragon-wings',
      'dragon-companion',
    ])
    expect(draconic.description).toContain('gift of a dragon')
    const draconicSpells = draconic.features.find((f) => f.id === 'draconic-spells')
    expect(featureDescription(draconicSpells)).toContain('<strong>Draconic Spells.</strong>')
    // level-3 entry → default group; 5/7/9 → level-gated groups
    expect(draconicSpells?.grantGroups).toHaveLength(4)
    expect(draconicSpells?.grantGroups?.[0]?.grants[0]).toMatchObject({
      kind: 'spells',
      availability: 'always_prepared',
      spellIds: [
        'srd-cc-5.2.1:alter-self',
        'srd-cc-5.2.1:chromatic-orb',
        'srd-cc-5.2.1:command',
        'srd-cc-5.2.1:dragons-breath',
      ],
    })
    expect(draconicSpells?.grantGroups?.[3]?.unlock).toEqual({ level: 9 })
    const dragonCompanion = requireCustomClassFeature(draconic.features, 'dragon-companion')
    expect(featureDescription(dragonCompanion)).toContain('<em>Summon Dragon</em>')
    const dragonSpell = dragonCompanion.grantGroups?.[0]?.grants?.find(
      (g: ContentGrant) => g.kind === 'spells',
    )
    expect(dragonSpell).toMatchObject({
      kind: 'spells',
      casting: {
        mode: 'free_cast',
        limitedUse: {
          kind: 'uses',
          count: { kind: 'fixed', value: 1 },
          recovery: { minimumRest: 'long' },
        } as const,
      },
      spellIds: ['srd-cc-5.2.1:summon-dragon'],
    })
  })

  it('Warlock ships Pact Magic prose, prepared spells, Eldritch Invocations resource, and features', () => {
    const warlock = getClassBySlug(RULESET, 'warlock')
    expect(warlock.features).toHaveLength(12)
    expectClassFeatureDescriptions(warlock)
    expect(asiLevelsFromFeatures(warlock)).toEqual([4, 8, 12, 16])
    expect(warlock.features.map((f) => f.id)).toContain('warlock-subclass')
    const warlockResolved = resolveClassSpellcasting(warlock, SPELLCASTING_PROGRESSION)
    expect(
      warlockResolved?.choiceProgressions.some(
        (progression) => progression.destination === 'repertoire',
      ),
    ).toBe(true)
    expect(spellcastingFeatureIntro(warlock)).toContain('formed a pact with a mysterious entity')
    expect(spellsAvailableAtClassLevel(warlock, 1)).toBe(2)
    expect(spellsAvailableAtClassLevel(warlock, 19)).toBe(15)
    const invocations = warlock.features.find((f) => f.id === 'eldritch-invocations')
    expect(featureDescription(invocations)).toContain('<strong>Prerequisites.</strong>')
    expect(featureDescription(invocations)).toContain(
      '<strong>Replacing and Gaining Invocations.</strong>',
    )
    const contactPatron = requireCustomClassFeature(warlock.features, 'contact-patron')
    const contactGrants = contactPatron.grantGroups?.[0]?.grants ?? []
    expect(contactGrants).toHaveLength(1)
    expect(contactGrants[0]).toMatchObject({
      kind: 'spells',
      availability: 'always_prepared',
      casting: {
        mode: 'free_cast',
        limitedUse: {
          kind: 'uses',
          count: { kind: 'fixed', value: 1 },
          recovery: { minimumRest: 'long' },
        } as const,
      },
      spellIds: ['srd-cc-5.2.1:contact-other-plane'],
    })
    expectNumberColumnEntries(
      warlock,
      'eldritch-invocations',
      'eldritch-invocations-progression',
      'count',
      [
        { level: 1, value: 1 },
        { level: 2, value: 3 },
        { level: 5, value: 5 },
        { level: 7, value: 6 },
        { level: 9, value: 7 },
        { level: 12, value: 8 },
        { level: 15, value: 9 },
        { level: 18, value: 10 },
      ],
    )
  })

  it('Fiend Patron ships five subclass features with fiend spell grants', () => {
    const fiend = getSubclassBySlug(RULESET, 'fiend-patron')
    expect(fiend.tagline).toBe('Make a Deal with the Lower Planes')
    expect(fiend.features).toHaveLength(5)
    expect(fiend.features.map((f) => f.id)).toEqual([
      'dark-ones-blessing',
      'fiend-spells',
      'dark-ones-own-luck',
      'fiendish-resilience',
      'hurl-through-hell',
    ])
    expect(fiend.description).toContain('realms of perdition')
    const fiendSpells = fiend.features.find((f) => f.id === 'fiend-spells')
    expect(featureDescription(fiendSpells)).toContain('<strong>Fiend Spells.</strong>')
    // level-3 entry → default group; 5/7/9 → level-gated groups
    expect(fiendSpells?.grantGroups).toHaveLength(4)
    expect(fiendSpells?.grantGroups?.[0]?.grants[0]).toMatchObject({
      kind: 'spells',
      availability: 'always_prepared',
      spellIds: [
        'srd-cc-5.2.1:burning-hands',
        'srd-cc-5.2.1:command',
        'srd-cc-5.2.1:scorching-ray',
        'srd-cc-5.2.1:suggestion',
      ],
    })
    expect(fiendSpells?.grantGroups?.[3]?.unlock).toEqual({ level: 9 })
    const hurlThroughHell = fiend.features.find((f) => f.id === 'hurl-through-hell')
    expect(featureDescription(hurlThroughHell)).toContain('8d10 Psychic damage')
  })

  it('School of Evocation ships five subclass features with rich-text HTML', () => {
    const evoker = getSubclassBySlug(RULESET, 'school-of-evocation')
    expect(evoker.tagline).toBe('Create Explosive Elemental Effects')
    expect(evoker.features).toHaveLength(5)
    expect(evoker.features.map((f) => f.id)).toEqual([
      'evocation-savant',
      'potent-cantrip',
      'sculpt-spells',
      'empowered-evocation',
      'overchannel',
    ])
    expect(evoker.description).toContain('bitter cold, searing flame')
    const overchannel = evoker.features.find((f) => f.id === 'overchannel')
    expect(featureDescription(overchannel)).toContain('2d12 Necrotic damage')
  })

  it('Wizard ships spellcasting prose, prepared spells, and features', () => {
    const wizard = getClassBySlug(RULESET, 'wizard')
    expect(wizard.features).toHaveLength(13)
    expectClassFeatureDescriptions(wizard)
    expect(asiLevelsFromFeatures(wizard)).toEqual([4, 8, 12, 16])
    expect(wizard.features.map((f) => f.id)).toContain('wizard-subclass')
    expect(spellcastingFeatureIntro(wizard)).toContain('student of arcane magic')
    expect(spellsAvailableAtClassLevel(wizard, 1)).toBe(4)
    expect(spellsAvailableAtClassLevel(wizard, 20)).toBe(25)
    const arcaneRecovery = wizard.features.find((f) => f.id === 'arcane-recovery')
    expect(featureDescription(arcaneRecovery)).toContain('half your Wizard level')
    const signatureSpells = wizard.features.find((f) => f.id === 'signature-spells')
    expect(featureDescription(signatureSpells)).toContain('Short or Long Rest')
  })

  it('stores class skill options under characterCreation.proficiencies', () => {
    for (const cls of classes) {
      const from = skillSlugsFromClassChoices(cls)
      const choice = cls.characterCreation?.proficiencies?.skills?.choices?.[0]
      if (from.length === 0) {
        expect(choice).toBeUndefined()
        continue
      }
      expect(choice?.from).toEqual(from)
      expect(choice?.choose).toBeGreaterThan(0)
    }
  })

  it('Bard stores three musical-instrument tool proficiency choices', () => {
    const bard = getClassBySlug(RULESET, 'bard')
    expect(bard.characterCreation?.proficiencies?.tools?.choices?.[0]).toMatchObject({
      id: 'class-tools',
      label: 'Musical Instruments',
      choose: 3,
      pool: {
        source: 'filtered',
        toolCategories: ['musical_instrument'],
      },
    })
  })

  it('Monk stores one artisan-or-instrument tool proficiency choice', () => {
    const monk = getClassBySlug(RULESET, 'monk')
    expect(monk.characterCreation?.proficiencies?.tools?.choices?.[0]).toMatchObject({
      id: 'class-tools',
      label: "Artisan's Tools or Musical Instrument",
      choose: 1,
      pool: {
        source: 'filtered',
        toolCategories: ['artisan', 'musical_instrument'],
      },
    })
  })

  it('Monk tool pool resolves to artisan and musical-instrument seed tools', () => {
    const monk = getClassBySlug(RULESET, 'monk')
    const choice = monk.characterCreation?.proficiencies?.tools?.choices?.[0]
    expect(choice?.pool).toMatchObject({
      source: 'filtered',
      toolCategories: ['artisan', 'musical_instrument'],
    })

    const equipment = new Map<string, Equipment>(
      loadSeedEquipment(RULESET).map((row: Equipment) => [row.id, row]),
    )
    const resolved = listToolsMatchingPool({
      pool: choice!.pool!,
      equipment,
      rulesetId: RULESET,
    })

    expect(resolved).toHaveLength(27)
    expect(
      resolved.every(
        (row) =>
          row.kind === 'tool' &&
          (row.toolCategory === 'artisan' || row.toolCategory === 'musical_instrument'),
      ),
    ).toBe(true)
    expect(choice!.choose).toBeLessThanOrEqual(resolved.length)
  })

  it('Bard tool pool resolves to all musical-instrument seed tools', () => {
    const bard = getClassBySlug(RULESET, 'bard')
    const choice = bard.characterCreation?.proficiencies?.tools?.choices?.[0]
    expect(choice?.pool).toMatchObject({
      source: 'filtered',
      toolCategories: ['musical_instrument'],
    })

    const equipment = new Map<string, Equipment>(
      loadSeedEquipment(RULESET).map((row: Equipment) => [row.id, row]),
    )
    const resolved = listToolsMatchingPool({
      pool: choice!.pool!,
      equipment,
      rulesetId: RULESET,
    })

    expect(resolved).toHaveLength(10)
    expect(
      resolved.every((row) => row.kind === 'tool' && row.toolCategory === 'musical_instrument'),
    ).toBe(true)
    expect(choice!.choose).toBeLessThanOrEqual(resolved.length)
  })

  it('ships starting equipment for every class with at least two options', () => {
    for (const cls of classes) {
      const startingEquipment = cls.characterCreation?.startingEquipment
      expect(
        startingEquipment,
        `${cls.slug} missing characterCreation.startingEquipment`,
      ).toBeDefined()
      expect(startingEquipment!.choose).toBe(1)
      expect(startingEquipment!.options.length).toBeGreaterThanOrEqual(2)
      expect(new Set(startingEquipment!.options.map((option) => option.id)).size).toBe(
        startingEquipment!.options.length,
      )
    }
  })

  it('Fighter ships three distinct starting equipment packages', () => {
    const fighter = getClassBySlug(RULESET, 'fighter')
    const startingEquipment = fighter.characterCreation?.startingEquipment
    expect(startingEquipment).toBeDefined()
    expect(startingEquipment!.options.map((option) => option.id)).toEqual([
      'heavy-armor',
      'skirmisher',
      'starting-gold',
    ])
  })

  it('stores explicit SRD ability score order on every class', () => {
    const expectedOrders: Record<string, string[]> = {
      barbarian: ['str', 'con', 'dex', 'wis', 'int', 'cha'],
      bard: ['cha', 'dex', 'int', 'con', 'wis', 'str'],
      cleric: ['wis', 'str', 'con', 'cha', 'int', 'dex'],
      druid: ['wis', 'con', 'int', 'dex', 'cha', 'str'],
      fighter: ['str', 'dex', 'con', 'cha', 'wis', 'int'],
      monk: ['dex', 'wis', 'con', 'str', 'int', 'cha'],
      paladin: ['str', 'cha', 'con', 'wis', 'dex', 'int'],
      ranger: ['dex', 'wis', 'con', 'str', 'cha', 'int'],
      rogue: ['dex', 'int', 'con', 'str', 'wis', 'cha'],
      sorcerer: ['cha', 'con', 'dex', 'wis', 'str', 'int'],
      warlock: ['cha', 'dex', 'con', 'int', 'wis', 'str'],
      wizard: ['int', 'wis', 'con', 'dex', 'cha', 'str'],
    }

    for (const cls of classes) {
      expect(cls.characterCreation?.abilityScoreOrder, cls.slug).toEqual(expectedOrders[cls.slug])
    }
  })

  it('wealth-only starting-gold alternatives match SRD starting wealth amounts', () => {
    const expectedGoldGp: Record<string, number> = {
      barbarian: 75,
      bard: 90,
      cleric: 110,
      druid: 50,
      fighter: 155,
      monk: 50,
      paladin: 150,
      ranger: 150,
      rogue: 100,
      sorcerer: 50,
      warlock: 100,
      wizard: 55,
    }

    for (const cls of classes) {
      const startingEquipment = cls.characterCreation?.startingEquipment
      const goldOption = startingEquipment?.options.find(isStartingGoldOption)
      expect(goldOption, `${cls.slug} missing wealth-only starting equipment option`).toBeDefined()
      expect(goldOption!.wealth).toEqual({ gp: expectedGoldGp[cls.slug] })
    }
  })

  it('Monk standard package includes a proficiency-linked tool grant', () => {
    const monk = getClassBySlug(RULESET, 'monk')
    const startingEquipment = monk.characterCreation?.startingEquipment
    expect(startingEquipment).toBeDefined()

    const standard = startingEquipment!.options.find((option) => option.id === 'standard-equipment')
    expect(standard?.items.length).toBeGreaterThan(0)

    const linkedGrant = standard?.items.find(
      (item) =>
        item.kind === 'grant' && startingEquipmentGrantProficiencyChoiceId(item) === 'class-tools',
    )
    expect(linkedGrant).toMatchObject({
      kind: 'grant',
      target: { source: 'proficiency_choice', choiceId: 'class-tools' },
      quantity: 1,
    })
    expect(standard?.items.some((item) => item.kind === 'choice')).toBe(false)
  })

  it('Monk linked starting equipment resolves from the tool proficiency answer', () => {
    const monk = getClassBySlug(RULESET, 'monk')
    const equipment = loadSeedEquipment(RULESET)
    const lute = equipment.find((row) => row.slug === 'lute')
    expect(lute).toBeDefined()

    const catalogIndex = indexCharacterBuildCatalog({
      species: [],
      classes: [monk],
      spells: [],
      equipment,
      skillProficiencies: [],
      organizations: [],
      feats: [],
      languages: [],
    })

    const monkToolChoiceSetId = buildChoiceSetId('class', monk.id, 'class-tools')
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      class: { classId: monk.id, level: 1 as const },
      choiceSelections: {
        [startingEquipmentChoiceSetId(monk.id)]: ['standard-equipment'],
        [monkToolChoiceSetId]: [lute!.id],
      },
    }

    const { equipment: inventory } = assembleStartingEquipment(draft, catalogIndex)
    expect(inventory.tools.some((row) => row.equipmentId === lute!.id)).toBe(true)
  })

  it('all seed grantGroups are already in canonical form (normalizeGrantGroups round-trip is identity)', () => {
    for (const cls of classes) {
      for (const feature of cls.features) {
        if (feature.kind !== 'custom' || !feature.grantGroups) continue
        expect(normalizeGrantGroups(feature.grantGroups), `${cls.slug} > ${feature.id}`).toEqual(
          feature.grantGroups,
        )
      }
    }
    for (const sub of subclasses) {
      for (const feature of sub.features) {
        if (!feature.grantGroups) continue
        expect(normalizeGrantGroups(feature.grantGroups), `${sub.slug} > ${feature.id}`).toEqual(
          feature.grantGroups,
        )
      }
    }
  })
})
