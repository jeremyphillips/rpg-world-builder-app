import { describe, expect, it } from 'vitest'
import {
  CHALLENGE_RATING_MECHANICS,
  deriveMonsterStatBlock,
  formatCrStatRow,
  formatCreatureTrait,
  formatMonsterAttackAction,
  resolveMonsterInLairExperiencePoints,
  formatMonsterMultiattack,
  formatMonsterParryResponse,
  formatMonsterParryTrigger,
  formatMonsterPresetTrait,
  formatMonsterSaveAction,
  formatMonsterSpeedStatRow,
  formatMonsterStatBlockSubject,
  formatLegendaryActionUsesIntro,
  formatMonsterSpellEntry,
  formatOnceUntilNextTurnSentence,
  formatSpiderClimbRuleClause,
  joinStatBlockProseDocument,
  multiattackStepReferencedActionIds,
  resolveCreatureTraitGrants,
  resolveMonsterActionIdentity,
  renderTraitFacingBlocksHtml,
  resolveTraitFacing,
  systemDefaultArmorClassRules,
  type ContentTrait,
  type CreatureTraitRow,
  type MonsterTrait,
} from '@rpg/contracts'

import type { Equipment } from '@rpg/contracts'
import { loadSeedEquipment } from '../equipment'
import { loadSeedSpells } from '../spells'
import { loadSeedMonsters, seedMonsterSlugs } from './index'

const RULESET = 'srd-cc-5.2.1'

function monsterTraitKind(trait: MonsterTrait): string {
  return 'kind' in trait ? trait.kind : 'preset'
}

function monsterTraitAsCreatureRow(trait: MonsterTrait): CreatureTraitRow {
  if ('kind' in trait) {
    return {
      kind: trait.kind,
      id: trait.id,
      name: 'name' in trait ? trait.name : undefined,
      grantGroups: 'grantGroups' in trait ? trait.grantGroups : undefined,
      templateId: 'templateId' in trait ? trait.templateId : undefined,
      config: 'config' in trait ? trait.config : undefined,
    }
  }
  return { kind: 'preset', id: trait.id }
}

function monsterTraitAsContentTrait(trait: MonsterTrait): ContentTrait {
  if ('kind' in trait) {
    return trait as ContentTrait
  }
  throw new Error(`Unexpected preset trait in facing test: ${trait.id}`)
}

describe('SRD 5.2.1 monster seed', () => {
  const monsters = loadSeedMonsters(RULESET)

  it('loads the system monster seeds validated against monsterSchema', () => {
    expect(monsters).toHaveLength(7)
    expect(seedMonsterSlugs(RULESET)).toEqual(
      new Set([
        'kobold-warrior',
        'skeleton',
        'knight',
        'mage',
        'hell-hound',
        'lich',
        'swarm-of-insects',
      ]),
    )
  })

  it('seeds swarm of insects movement alternative and conditional spider climb facing', () => {
    const swarm = monsters.find((monster) => monster.slug === 'swarm-of-insects')
    expect(swarm).toBeDefined()
    expect(swarm?.movement).toEqual({ walk: 20 })
    expect(swarm?.movementAlternative).toEqual({ modes: ['climb', 'fly'], feet: 20 })
    expect(swarm?.actions).toEqual([])
    expect(swarm?.traits).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ id: 'swarm', definitionId: 'swarm', noun: 'insect' }),
        expect.objectContaining({ id: 'spider-climb', definitionId: 'spider-climb' }),
      ]),
    )

    const subject = formatMonsterStatBlockSubject(swarm!.name)
    const movementContext = {
      movement: swarm!.movement,
      movementAlternative: swarm!.movementAlternative,
    }

    const speed = formatMonsterSpeedStatRow({
      monsterName: swarm!.name,
      sizes: swarm!.sizes,
      movement: swarm!.movement,
      movementAlternative: swarm!.movementAlternative,
      forms: {
        profileFormId: 'profile',
        trueForm: { kind: 'profile' },
        definedForms: [],
      },
      hasShapeShift: false,
    })
    expect(speed).toBe("20 ft., Fly or Climb 20 ft. (GM's choice)")

    const swarmTrait = swarm!.traits.find((row) => row.id === 'swarm')
    const spiderClimbTrait = swarm!.traits.find((row) => row.id === 'spider-climb')
    expect(swarmTrait && 'definitionId' in swarmTrait && swarmTrait.definitionId === 'swarm').toBe(
      true,
    )
    expect(
      spiderClimbTrait &&
        'definitionId' in spiderClimbTrait &&
        spiderClimbTrait.definitionId === 'spider-climb',
    ).toBe(true)

    const swarmSentence = formatCreatureTrait({
      subject,
      trait: { definitionId: 'swarm', noun: 'insect' },
    })?.sentence
    const spiderClimbSentence = formatMonsterPresetTrait(
      subject,
      spiderClimbTrait as { id: string; definitionId: 'spider-climb' },
      movementContext,
    )?.sentence

    expect(swarmSentence).toBe(
      "The swarm of insects can occupy another creature's space and vice versa, and it can move through any opening large enough for a Tiny insect. It can't regain Hit Points or gain Temporary Hit Points.",
    )
    expect(spiderClimbSentence).toBe(
      `If ${subject} has a Climb Speed, ${formatSpiderClimbRuleClause(subject)}`,
    )

    const spiderClimbReplay = formatMonsterPresetTrait(
      subject,
      spiderClimbTrait as { id: string; definitionId: 'spider-climb' },
      movementContext,
    )?.sentence
    expect(spiderClimbReplay).toBe(spiderClimbSentence)
  })

  it('stores the repeated general traits as templates', () => {
    const kobold = monsters.find((monster) => monster.slug === 'kobold-warrior')
    const hound = monsters.find((monster) => monster.slug === 'hell-hound')
    expect(kobold?.traits).toEqual([
      expect.objectContaining({
        id: 'pack-tactics',
        kind: 'template',
        templateId: 'pack-tactics',
      }),
      expect.objectContaining({
        id: 'light-sensitivity',
        kind: 'template',
        templateId: 'light-sensitivity',
        familyId: 'light-sensitivity',
        recognizedPresetId: 'sunlight-sensitivity',
      }),
    ])
    expect(hound?.traits).toEqual([
      expect.objectContaining({ id: 'pack-tactics', kind: 'template', templateId: 'pack-tactics' }),
    ])
  })

  it('derives kobold warrior AC and dagger attack from catalog equipment', () => {
    const kobold = monsters.find((monster) => monster.slug === 'kobold-warrior')
    expect(kobold).toBeDefined()
    const equipmentCatalog = new Map<string, Equipment>(
      loadSeedEquipment(RULESET).map((row: Equipment) => [row.id, row]),
    )
    const block = deriveMonsterStatBlock({
      monster: kobold!,
      equipmentCatalog,
      skillCatalog: new Map(),
      armorClassRules: systemDefaultArmorClassRules(),
      magicPropertyProvider: () => undefined,
    })
    expect(block.ac).toEqual(
      expect.objectContaining({ status: 'resolved', value: expect.objectContaining({ ac: 14 }) }),
    )
    expect(block.attacks.find((line) => line.id === 'dagger')?.attackBonus).toBe(4)
    expect(formatMonsterAttackAction(block.attacks.find((line) => line.id === 'dagger')!)).toBe(
      'Melee or Ranged Attack Roll: +4, reach 5 ft. or range 20/60 ft. Hit: 4 (1d4 + 2) Piercing damage.',
    )
    const skeleton = monsters.find((monster) => monster.slug === 'skeleton')
    const skeletonBlock = deriveMonsterStatBlock({
      monster: skeleton!,
      equipmentCatalog,
      skillCatalog: new Map(),
      armorClassRules: systemDefaultArmorClassRules(),
      magicPropertyProvider: () => undefined,
    })
    expect(
      formatMonsterAttackAction(skeletonBlock.attacks.find((line) => line.id === 'shortsword')!),
    ).toBe('Melee Attack Roll: +5, reach 5 ft. Hit: 6 (1d6 + 3) Piercing damage.')
    expect(
      formatMonsterAttackAction(skeletonBlock.attacks.find((line) => line.id === 'shortbow')!),
    ).toBe('Ranged Attack Roll: +5, range 80/320 ft. Hit: 6 (1d6 + 3) Piercing damage.')
    const koboldTraits = kobold!.traits
    expect(koboldTraits.map(monsterTraitKind)).toEqual(['template', 'template'])
    expect(koboldTraits[0]).not.toHaveProperty('descriptionOverride')
    expect(koboldTraits[1]).not.toHaveProperty('descriptionOverride')
    const monsterTraitHost = {
      host: 'monster' as const,
      subject: 'this creature',
      lairEnabled: false,
    }
    const koboldTraitBody = (index: number) => {
      const facing = resolveTraitFacing(
        monsterTraitAsContentTrait(koboldTraits[index]!),
        monsterTraitHost,
      )
      if (facing.status !== 'ready') return undefined
      return renderTraitFacingBlocksHtml(facing.document.blocks)
    }
    expect(koboldTraitBody(0)).toContain('This creature has Advantage')
    expect(koboldTraitBody(1)).toContain('This creature has Disadvantage')
    const grants = resolveCreatureTraitGrants(
      koboldTraits.map((trait) => ({
        trait: monsterTraitAsCreatureRow(trait),
        source: trait.id,
      })),
    )
    expect(grants.map((row) => row.templateId)).toEqual(['pack-tactics', 'light-sensitivity'])
    expect(grants[0]?.grant).toMatchObject({
      kind: 'rollAdjustment',
      mode: 'advantage',
      rolls: [{ kind: 'attack' }],
    })
    expect(grants[1]?.grant).toMatchObject({
      kind: 'rollAdjustment',
      mode: 'disadvantage',
      circumstance: { kind: 'in-light', exposure: { kind: 'sunlight' } },
    })
  })

  it('derives Knight, Mage, and Hell Hound stat lines from authored inputs', () => {
    const equipmentCatalog = new Map<string, Equipment>(
      loadSeedEquipment(RULESET).map((row: Equipment) => [row.id, row]),
    )
    const derive = (slug: string) => {
      const monster = monsters.find((row) => row.slug === slug)
      expect(monster).toBeDefined()
      return deriveMonsterStatBlock({
        monster: monster!,
        equipmentCatalog,
        skillCatalog: new Map(),
        armorClassRules: systemDefaultArmorClassRules(),
        magicPropertyProvider: () => undefined,
      })
    }

    const knight = derive('knight')
    expect(knight.initiativeLabel).toBe('+0 (10)')
    expect(knight.hp).toBe(52)
    expect(knight.ac).toEqual(
      expect.objectContaining({ status: 'resolved', value: expect.objectContaining({ ac: 18 }) }),
    )
    expect(knight.attacks.find((line) => line.id === 'greatsword')).toMatchObject({
      attackBonus: 5,
      damage: '10',
      damageExpression: '2d6+3',
      onHit: [
        {
          kind: 'damage',
          source: 'action',
          average: 4,
          expression: '1d8',
          damageTypeId: 'radiant',
        },
      ],
    })
    expect(knight.attacks.find((line) => line.id === 'heavy-crossbow')).toMatchObject({
      attackBonus: 2,
      damage: '11',
      damageExpression: '2d10',
      onHit: [{ kind: 'damage', source: 'action', average: 4, expression: '1d8' }],
    })

    const mage = derive('mage')
    expect(mage.initiativeLabel).toBe('+2 (12)')
    expect(mage.hp).toBe(81)
    expect(mage.ac).toEqual(
      expect.objectContaining({ status: 'resolved', value: expect.objectContaining({ ac: 15 }) }),
    )
    expect(mage.attacks.find((line) => line.id === 'arcane-burst')).toMatchObject({
      attackBonus: 6,
      damage: '16',
      damageExpression: '3d8+3',
    })
    expect(
      formatMonsterAttackAction(mage.attacks.find((line) => line.id === 'arcane-burst')!),
    ).toBe(
      'Melee or Ranged Attack Roll: +6, reach 5 ft. or range 120 ft. Hit: 16 (3d8 + 3) Force damage.',
    )
    expect(mage.spellcasting.find((line) => line.id === 'spellcasting')).toMatchObject({
      saveDc: 14,
      attackBonus: 6,
    })

    const hound = derive('hell-hound')
    expect(hound.initiativeLabel).toBe('+1 (11)')
    expect(hound.hp).toBe(58)
    expect(hound.ac).toEqual(
      expect.objectContaining({ status: 'resolved', value: expect.objectContaining({ ac: 15 }) }),
    )
    expect(hound.attacks.find((line) => line.id === 'bite')).toMatchObject({
      attackBonus: 5,
      damage: '7',
      damageExpression: '1d8+3',
      onHit: [{ kind: 'damage', source: 'action', average: 3, expression: '1d6' }],
    })
    expect(formatMonsterAttackAction(hound.attacks.find((line) => line.id === 'bite')!)).toBe(
      'Melee Attack Roll: +5, reach 5 ft. Hit: 7 (1d8 + 3) Piercing damage plus 3 (1d6) Fire damage.',
    )
  })

  it('keeps migrated action ids and generates the agreed stat-block text', () => {
    const equipmentCatalog = new Map<string, Equipment>(
      loadSeedEquipment(RULESET).map((row: Equipment) => [row.id, row]),
    )
    const knight = monsters.find((monster) => monster.slug === 'knight')
    const mage = monsters.find((monster) => monster.slug === 'mage')
    const hound = monsters.find((monster) => monster.slug === 'hell-hound')
    expect(
      knight?.actions.find((action) => action.id === 'parry' || action.kind === 'custom'),
    ).toBeUndefined()
    const parry = knight?.reactions.find((action) => action.id === 'parry')
    expect(parry).toMatchObject({ kind: 'parry', acBonus: 2 })
    expect(parry && 'trigger' in parry).toBe(false)
    if (parry?.kind === 'parry') {
      expect(formatMonsterParryTrigger(knight?.name ?? '')).toBe(
        'The knight is hit by a melee attack roll while holding a weapon.',
      )
      expect(
        formatMonsterParryResponse({ monsterName: knight?.name ?? '', acBonus: parry.acBonus }),
      ).toBe('The knight adds 2 to its AC against that attack, possibly causing it to miss.')
    }

    const formatMultiattack = (monster: NonNullable<typeof knight>) => {
      const action = monster.actions.find((entry) => entry.kind === 'multiattack')
      expect(action?.kind).toBe('multiattack')
      if (action?.kind !== 'multiattack') return ''
      return formatMonsterMultiattack({
        monsterName: monster.name,
        action,
        actions: monster.actions,
        equipment: monster.equipment,
        equipmentCatalog,
      })
    }

    expect(formatMultiattack(knight!)).toBe(
      'The knight makes two attacks, using Greatsword or Heavy Crossbow in any combination.',
    )
    expect(formatMultiattack(mage!)).toBe('The mage makes three Arcane Burst attacks.')
    const spellcasting = mage?.actions.find((action) => action.id === 'spellcasting')
    expect(spellcasting?.kind).toBe('spell')
    if (spellcasting?.kind === 'spell' && mage) {
      const spellsById = new Map(
        loadSeedSpells(RULESET).map((spell) => [
          spell.id,
          {
            name: spell.name,
            level: spell.level,
            castingTime: spell.castingTime,
            resolution: spell.resolution,
          },
        ]),
      )
      const rendered = formatMonsterSpellEntry({
        entry: spellcasting,
        monsterName: mage.name,
        section: 'actions',
        spellsById,
        catalogStatus: 'ready',
        spellsInBody: new Map([[spellcasting.id, spellcasting]]),
        saveDc: 14,
      })
      const spellBody = joinStatBlockProseDocument(rendered.bodyProse)
      expect(spellBody).toContain(
        'The mage casts one of the following spells, using Intelligence as the spellcasting ability (spell save DC 14):',
      )
      expect(spellBody).not.toContain('spell attack')
    }
    expect(formatMultiattack(hound!)).toBe('The hell hound makes two Bite attacks.')

    const breath = hound?.actions.find((action) => action.id === 'fire-breath')
    const bite = hound?.actions.find((action) => action.id === 'bite')
    expect(breath?.kind).toBe('save')
    expect(bite).toMatchObject({ kind: 'natural-weapon', form: 'bite' })
    expect(breath?.provenance?.excerpt?.excerptId).toBe('monsters/hell-hound/fire-breath')
    if (breath?.kind !== 'save' || !hound) return
    const breathName = resolveMonsterActionIdentity({
      action: breath,
      equipmentCatalogStatus: 'ready',
    }).displayName
    const formatted = formatMonsterSaveAction({
      action: breath,
      name: breathName,
      abilityScores: hound.abilityScores,
      proficiencyBonus: CHALLENGE_RATING_MECHANICS[hound.challengeRating].proficiencyBonus,
    })
    expect(formatted.heading).toBe('Fire Breath (Recharge 5–6)')
    expect(formatted.body).toBe(
      'Dexterity Saving Throw: DC 12, each creature in a 15-foot Cone. Failure: 17 (5d6) Fire damage. Success: Half damage.',
    )

    const lich = monsters.find((monster) => monster.slug === 'lich')
    expect(lich).toBeDefined()
    if (lich) {
      const lichBlock = deriveMonsterStatBlock({
        monster: lich,
        equipmentCatalog,
        skillCatalog: new Map(),
        armorClassRules: systemDefaultArmorClassRules(),
        magicPropertyProvider: () => undefined,
      })
      expect(
        lich?.equipment?.some((entry) => entry.equipmentId === 'srd-cc-5.2.1:component-pouch'),
      ).toBe(true)
      expect(lich?.lair?.enabled).toBe(true)
      const lichXp = CHALLENGE_RATING_MECHANICS[lich.challengeRating].xp
      const lichInLairXp = resolveMonsterInLairExperiencePoints({
        challengeRating: lich.challengeRating,
        lair: lich.lair!,
      })
      expect(
        formatCrStatRow({
          challengeRating: lich.challengeRating,
          experiencePoints: lichXp,
          proficiencyBonus: CHALLENGE_RATING_MECHANICS[lich.challengeRating].proficiencyBonus,
          inLairExperiencePoints: lichInLairXp,
        }),
      ).toBe('21 (XP 33,000, or 41,000 in lair; PB +7)')
      expect(lichBlock.hp).toBe(315)
      expect(lichBlock.ac).toEqual(
        expect.objectContaining({
          status: 'resolved',
          value: expect.objectContaining({ ac: 20 }),
        }),
      )
      expect(lichBlock.initiativeLabel).toBe('+3 (13)')
      expect(
        formatMonsterAttackAction(
          lichBlock.attacks.find((line) => line.id === 'paralyzing-touch')!,
        ),
      ).toBe(
        "Melee Attack Roll: +12, reach 5 ft. Hit: 15 (3d6 + 5) Cold damage, and the target has the Paralyzed condition until the start of the lich's next turn.",
      )
      expect(
        formatMonsterAttackAction(lichBlock.attacks.find((line) => line.id === 'eldritch-burst')!),
      ).toBe(
        'Melee or Ranged Attack Roll: +12, reach 5 ft. or range 120 ft. Hit: 31 (4d12 + 5) Force damage.',
      )
      expect(formatMultiattack(lich)).toBe(
        'The lich makes three attacks, using Eldritch Burst or Paralyzing Touch in any combination.',
      )
      const casting = lich.actions.find((action) => action.id === 'spellcasting')
      expect(casting?.kind).toBe('spell')
      if (casting?.kind === 'spell') {
        expect(
          casting.spells.find((spell) => spell.spellId?.endsWith(':fireball'))?.castAtLevel,
        ).toBe(5)
        expect(
          casting.spells.find((spell) => spell.spellId?.endsWith(':lightning-bolt'))?.castAtLevel,
        ).toBe(5)
        expect(
          casting.spells.find((spell) => spell.spellId?.endsWith(':animate-dead'))?.limitedUse,
        ).toMatchObject({
          kind: 'uses',
          count: { kind: 'fixed', value: 2 },
        })
        expect(
          casting.spells.find((spell) => spell.spellId?.endsWith(':chain-lightning'))?.limitedUse,
        ).toMatchObject({
          kind: 'uses',
          count: { kind: 'fixed', value: 1 },
        })
        expect(casting.spells.some((spell) => spell.spellId?.endsWith(':fear'))).toBe(false)
      }
      expect(lich.actions.some((action) => action.name === 'Frightening Gaze')).toBe(false)
      expect(lich.reactions.find((action) => action.id === 'protective-magic')?.kind).toBe('spell')
      expect(lichBlock.spellcasting.find((line) => line.id === 'spellcasting')).toMatchObject({
        saveDc: 20,
        attackBonus: 12,
      })
      expect(lich.legendaryActions?.uses).toMatchObject({ normal: 3, inLair: 4 })
      expect(
        formatLegendaryActionUsesIntro({
          monsterName: lich.name,
          uses: lich.legendaryActions!.uses,
          lairEnabled: true,
        }),
      ).toBe(
        "Legendary Action Uses: 3 (4 in Lair). Immediately after another creature's turn, the lich can expend a use to take one of the following actions. The lich regains all expended uses at the start of each of its turns.",
      )
      const disrupt = lich.legendaryActions?.actions.find((row) => row.id === 'disrupt-life')
      expect(disrupt?.kind).toBe('save')
      if (disrupt?.kind === 'save') {
        const disruptName = resolveMonsterActionIdentity({
          action: disrupt,
          equipmentCatalogStatus: 'ready',
        }).displayName
        const disruptSave = formatMonsterSaveAction({
          action: disrupt,
          name: disruptName,
          abilityScores: lich.abilityScores,
          proficiencyBonus: CHALLENGE_RATING_MECHANICS[lich.challengeRating].proficiencyBonus,
          spellcastingSections: {
            actions: lich.actions,
            bonusActions: lich.bonusActions,
            reactions: lich.reactions,
            legendaryActions: lich.legendaryActions,
          },
        })
        expect(disruptSave.body).toBe(
          "Constitution Saving Throw: DC 20, each creature that isn't an Undead in a 20-foot Emanation. Failure: 31 (9d6) Necrotic damage. Success: Half damage.",
        )
        expect(formatOnceUntilNextTurnSentence({ monsterName: lich.name, kind: 'save' })).toBe(
          "Failure or Success: The lich can't take this action again until the start of its next turn.",
        )
      }
      const frighteningGaze = lich.legendaryActions?.actions.find(
        (row) => row.id === 'frightening-gaze',
      )
      expect(frighteningGaze?.kind).toBe('spell')
      expect(lich.legendaryActions?.actions.some((row) => row.id === 'deathly-teleport')).toBe(true)
    }

    for (const monster of [knight, mage, hound]) {
      if (!monster) continue
      for (const action of monster.actions) {
        if (action.kind !== 'multiattack') continue
        for (const step of action.steps) {
          for (const id of multiattackStepReferencedActionIds(step)) {
            const target = monster.actions.find((entry) => entry.id === id)
            expect(['weapon', 'natural-weapon', 'attack']).toContain(target?.kind)
          }
        }
      }
    }
  })
})

it('stores source-assigned Wizard classifications without changing generic monsters', () => {
  const monsters = loadSeedMonsters(RULESET)
  for (const slug of ['mage', 'lich']) {
    expect(monsters.find((monster) => monster.slug === slug)?.classIds).toEqual([
      'srd-cc-5.2.1:wizard',
    ])
  }
  expect(
    monsters.find((monster) => monster.slug === 'hell-hound')?.creatureFamilyIds,
  ).toBeUndefined()
})
