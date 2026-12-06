import { availableBodyRows } from '../../../content/lib/campaign-access/body-row-availability'
import { monsterActionSectionRows } from '../../../content/monster/sections/action-section-access'
import type {
  MonsterAction,
  MonsterActionSection,
  MonsterBody,
  MonsterBonusAction,
  MonsterLegendaryAction,
  MonsterReaction,
} from '../../../content/monster'
import { findSpellCastingSource } from '../../../content/monster/spellcasting/spell-casting-source'
import { getSkillName } from '../../../content/skill-proficiency'
import { NEUTRAL_ABILITY_SCORE } from '../../../vocab/ability'
import type { Sense } from '../../../vocab/sense'
import {
  CHALLENGE_RATING_MECHANICS,
  proficiencyBonusForChallengeRating,
} from '../../../vocab/challenge-rating'
import { CREATURE_SIZE_HIT_DIE, resolveLargestCreatureSize } from '../../../vocab/creature-size'
import type { ArmorClassRules } from '../../../vocab/mechanics/armor-class-scale'
import { abilityModifier } from '../../creature/ability/ability-modifier'
import { resolveCreatureSenses } from '../../creature/grants/senses'
import { resolveCreatureTraitGrants } from '../../creature/grants/traits'
import { resolveSaveDc } from '../../creature/save-dc/resolve-save-dc'
import { spellAttackBonus } from '../../creature/ability/spell-dc'
import type { MagicPropertyDefinitionProvider } from '../../../content/equipment/instance/magic-property'
import { resolveMonsterArmorClass, type MonsterArmorClassResolution } from './armor-class'
import {
  resolvePassivePerception,
  savingThrowBonus,
  skillModifier,
} from '../../creature/ability/checks'
import type { CreatureEquipmentCatalog } from '../../creature/equipment/equipment'
import { resolveCreatureInitiativeModifier } from '../../creature/ability/initiative'
import type { CreatureSkillCatalog } from '../../creature/proficiency/proficiencies'
import { averageDiceRoll, type DieFace } from '../../../primitives/dice'
import {
  averageStatBlockHitPoints,
  floorStatBlockAverage,
} from '../../../primitives/mechanics/stat-block-average'
import {
  requireDerivedField,
  resolvedField,
  unavailableField,
  type DerivedField,
} from '../../../primitives/mechanics/derived-field'
import { formatSignedModifier } from '../../creature/combat/weapon-attack'
import {
  isMonsterActionAttackKind,
  resolveMonsterActionAttackProfile,
  type MonsterActionAttackProfile,
  type ResolveMonsterActionAttackProfileInput,
  type ResolvedOnHitEffect,
} from '../action/resolve-monster-action-attack-profile'
import { resolveMonsterBaseExperiencePoints } from '../../../vocab/challenge-rating'

export type DerivedMonsterAttackLine = {
  id: string
  section: MonsterActionSection
  name: string
  attackBonus: number
  attackBonusLabel: string
  damage: string
  damageExpression?: string
  damageTypeId: string
  onHit?: ResolvedOnHitEffect[]
  modes: Array<'melee' | 'ranged'>
  reach?: number
  range?: { normal: number; long?: number }
  sourceName: string
}

export type DerivedMonsterStatBlock = {
  ac: DerivedField<MonsterArmorClassResolution>
  hp: number
  hpFormula: string
  hpClampedToMinimum: boolean
  initiativeModifier: number
  initiativeLabel: string
  proficiencyBonus: number
  experiencePoints: number
  passivePerception: number
  savingThrows: Partial<Record<'str' | 'dex' | 'con' | 'int' | 'wis' | 'cha', number>>
  skills: Array<{ skillId: string; label: string; modifier: number }>
  attacks: DerivedMonsterAttackLine[]
  spellcasting: DerivedMonsterSpellcastingLine[]
  senses: Sense[]
}

export type DerivedMonsterSpellcastingLine = {
  id: string
  section: MonsterActionSection
  saveDc: number
  attackBonus: number
}

export type DeriveMonsterStatBlockInput = {
  monster: MonsterBody
  equipmentCatalog: CreatureEquipmentCatalog
  skillCatalog: CreatureSkillCatalog
  armorClassRules: ArmorClassRules
  magicPropertyProvider: MagicPropertyDefinitionProvider
}

function formatInitiativeLabel(modifier: number): string {
  return `${formatSignedModifier(modifier)} (${10 + modifier})`
}

function resolveFixedHitPoints(
  hitPoints: Extract<MonsterBody['hitPoints'], { kind: 'fixed' }>,
): DerivedField<{ hp: number; formula: string; clampedToMinimum: boolean }> {
  if (hitPoints.average === undefined) return unavailableField('missing-input')
  return resolvedField({
    hp: hitPoints.average,
    formula: hitPoints.formula ?? String(hitPoints.average),
    clampedToMinimum: false,
  })
}

export function resolveMonsterHitPoints(
  monster: Pick<MonsterBody, 'hitPoints' | 'sizes' | 'abilityScores'>,
): DerivedField<{ hp: number; formula: string; clampedToMinimum: boolean }> {
  const hitPoints = monster.hitPoints
  if (!hitPoints) return unavailableField('missing-input')

  if (hitPoints.kind === 'fixed') return resolveFixedHitPoints(hitPoints)

  if (hitPoints.count === undefined || hitPoints.count < 1) return unavailableField('missing-input')
  // Largest permitted size on the base stat block chooses the Hit Die. Alternate
  // form sizes are not an input. Werebear stays 18d8 (Medium) and Vampire 23d8
  // (Medium) when a form is Large or Tiny. An instance that later uses a smaller
  // permitted size does not rewrite this formula.
  const largestSize = resolveLargestCreatureSize(monster.sizes ?? [])
  if (!largestSize || monster.abilityScores?.con === undefined)
    return unavailableField('missing-input')

  const dieFaces = CREATURE_SIZE_HIT_DIE[largestSize]
  const conMod = abilityModifier(monster.abilityScores.con)
  const conTotal = hitPoints.count * conMod
  const averageDie = averageDiceRoll({ count: hitPoints.count, faces: dieFaces as DieFace })
  const unclamped = floorStatBlockAverage(averageDie + conTotal)
  const hp = averageStatBlockHitPoints({
    hitDieFaces: dieFaces,
    hitDiceCount: hitPoints.count,
    conModifier: conMod,
  })
  const formula =
    conTotal === 0
      ? `${hitPoints.count}d${dieFaces}`
      : `${hitPoints.count}d${dieFaces} ${formatSignedModifier(conTotal)}`
  return resolvedField({
    hp,
    formula,
    clampedToMinimum: hp === 1 && unclamped < 1,
  })
}

function attackLineFromProfile(
  profile: MonsterActionAttackProfile,
  id: string,
  section: DerivedMonsterAttackLine['section'],
  sourceName: string,
): DerivedMonsterAttackLine {
  return {
    id,
    section,
    name: profile.name,
    sourceName,
    attackBonus: profile.attackBonus,
    attackBonusLabel: formatSignedModifier(profile.attackBonus),
    damage: String(profile.primary.average),
    ...(profile.primary.expression ? { damageExpression: profile.primary.expression } : {}),
    damageTypeId: profile.primary.damageTypeId,
    ...(profile.onHit.length > 0 ? { onHit: profile.onHit } : {}),
    modes: [...profile.modes],
    ...(profile.reach !== undefined ? { reach: profile.reach } : {}),
    ...(profile.range ? { range: profile.range } : {}),
  }
}

function appendAttackLines(
  target: DerivedMonsterAttackLine[],
  actions: readonly (
    | MonsterAction
    | MonsterBonusAction
    | MonsterLegendaryAction
    | MonsterReaction
  )[],
  args: Omit<ResolveMonsterActionAttackProfileInput, 'action'>,
  section: DerivedMonsterAttackLine['section'],
  sourceName: string,
): void {
  for (const action of actions) {
    if (!isMonsterActionAttackKind(action.kind)) continue
    const profile = resolveMonsterActionAttackProfile({
      ...args,
      action: action as MonsterAction,
    })
    if (profile.status !== 'resolved') {
      throw new Error(`Monster attack ${action.id} is unavailable.`)
    }
    target.push(attackLineFromProfile(profile.value, action.id, section, sourceName))
  }
}

export function deriveMonsterStatBlock({
  monster,
  equipmentCatalog,
  skillCatalog,
  armorClassRules,
  magicPropertyProvider,
}: DeriveMonsterStatBlockInput): DerivedMonsterStatBlock {
  const dexScore = monster.abilityScores.dex
  const proficiencyBonus = proficiencyBonusForChallengeRating(monster.challengeRating)

  const armor = resolveMonsterArmorClass({
    monster,
    equipmentCatalog,
    armorClassRules,
    magicPropertyProvider,
  })
  const hitPoints = requireDerivedField('hitPoints', resolveMonsterHitPoints(monster))
  const initiativeModifier = resolveCreatureInitiativeModifier(dexScore)

  const perceptionSkill = skillCatalog.get('perception')
  const perceptionRank = monster.proficiencies.skills.find(
    (entry) => entry.skill === 'perception',
  )?.rank
  const wisScore = monster.abilityScores.wis
  const perceptionMod =
    perceptionSkill != null
      ? skillModifier(wisScore, perceptionRank, proficiencyBonus)
      : abilityModifier(wisScore)

  const savingThrows: DerivedMonsterStatBlock['savingThrows'] = {}
  for (const ability of monster.proficiencies.savingThrows) {
    savingThrows[ability] = savingThrowBonus(monster.abilityScores[ability], true, proficiencyBonus)
  }

  const skills = monster.proficiencies.skills.map((entry) => {
    const skillRow = skillCatalog.get(entry.skill)
    const abilityScore = skillRow
      ? monster.abilityScores[skillRow.ability]
      : monster.abilityScores.wis
    return {
      skillId: entry.skill,
      label: skillRow?.name ?? getSkillName(entry.skill),
      modifier: skillModifier(abilityScore, entry.rank, proficiencyBonus),
    }
  })

  const attacks: DerivedMonsterAttackLine[] = []
  const attackLineArgs = { monster, equipmentCatalog, proficiencyBonus, magicPropertyProvider }
  const sourceName = monster.name
  appendAttackLines(
    attacks,
    availableBodyRows(monster.actions),
    attackLineArgs,
    'actions',
    sourceName,
  )
  appendAttackLines(
    attacks,
    availableBodyRows(monster.bonusActions),
    attackLineArgs,
    'bonusActions',
    sourceName,
  )
  appendAttackLines(
    attacks,
    availableBodyRows(monster.reactions),
    attackLineArgs,
    'reactions',
    sourceName,
  )

  return {
    ac: armor,
    hp: hitPoints.hp,
    hpFormula: hitPoints.formula,
    hpClampedToMinimum: hitPoints.clampedToMinimum,
    initiativeModifier,
    initiativeLabel: formatInitiativeLabel(initiativeModifier),
    proficiencyBonus,
    experiencePoints: resolveMonsterBaseExperiencePoints(monster),
    passivePerception: resolvePassivePerception(perceptionMod),
    savingThrows,
    skills,
    attacks,
    spellcasting: deriveSpellcastingLines(monster, proficiencyBonus),
    senses: resolveCreatureSenses({
      authored: monster.senses,
      grants: resolveCreatureTraitGrants(
        monster.traits.flatMap((trait) =>
          'kind' in trait
            ? [
                {
                  trait,
                  source: trait.id,
                  occurrenceContext: {
                    host: 'monsterTrait' as const,
                    ownerId: monster.name,
                    assignmentId: trait.id,
                  },
                },
              ]
            : [],
        ),
      ).map((resolved) => resolved.grant),
    }),
  }
}

export function deriveSpellcastingLines(
  monster: MonsterBody,
  proficiencyBonus: number,
): DerivedMonsterSpellcastingLine[] {
  const sections = ['actions', 'bonusActions', 'reactions', 'legendaryActions'] as const
  const lines: DerivedMonsterSpellcastingLine[] = []
  for (const section of sections) {
    const rows = monsterActionSectionRows(monster, section) as readonly (
      | MonsterAction
      | MonsterBonusAction
      | MonsterReaction
      | MonsterLegendaryAction
    )[]
    for (const action of availableBodyRows(rows)) {
      if (action.kind !== 'spell' || !action.castingAbility) continue
      const ability =
        action.castingAbility.kind === 'ability'
          ? action.castingAbility.ability
          : findSpellCastingSource(monster, action.castingAbility.entryId)?.ability
      if (!ability) continue
      const score = monster.abilityScores[ability]
      const saveDcResult = resolveSaveDc(
        { kind: 'caster' },
        { spellcastingAbilityScore: score, proficiencyBonus },
      )
      if (saveDcResult?.status !== 'resolved') continue
      lines.push({
        id: action.id,
        section,
        saveDc: saveDcResult.value,
        attackBonus: spellAttackBonus(score, proficiencyBonus),
      })
    }
  }
  return lines
}

export type DerivedDraftAttack = {
  id: string
  section: DerivedMonsterAttackLine['section']
  result: DerivedField<DerivedMonsterAttackLine>
  /** Resolved attack profile retained for form preview metadata — not used on publish. */
  profile?: MonsterActionAttackProfile
}

export type DerivedMonsterDraftStatBlock = {
  ac: DerivedField<MonsterArmorClassResolution>
  hp: DerivedField<{ hp: number; formula: string; clampedToMinimum: boolean }>
  initiative: DerivedField<{ modifier: number; label: string }>
  challenge: DerivedField<{ experiencePoints: number; proficiencyBonus: number }>
  passivePerception: DerivedField<number>
  savingThrows: DerivedField<DerivedMonsterStatBlock['savingThrows']>
  skills: DerivedField<DerivedMonsterStatBlock['skills']>
  attacks: DerivedDraftAttack[]
}

type DraftMonsterSource = {
  sizes?: MonsterBody['sizes']
  abilityScores?: Partial<MonsterBody['abilityScores']>
  armorClass?: MonsterBody['armorClass']
  hitPoints?: MonsterBody['hitPoints']
  challengeRating?: MonsterBody['challengeRating']
  experiencePointsOverride?: number
  equipment?: MonsterBody['equipment']
  proficiencies?: MonsterBody['proficiencies']
  actions?: MonsterAction[]
  bonusActions?: MonsterBonusAction[]
  reactions?: MonsterReaction[]
  legendaryActions?: MonsterBody['legendaryActions']
}

export function resolveMonsterDraftAttackEntry(args: {
  action: MonsterAction | MonsterBonusAction | MonsterReaction | MonsterLegendaryAction
  monster: MonsterBody
  equipmentCatalog: CreatureEquipmentCatalog
  proficiencyBonus: number | undefined
  section: DerivedMonsterAttackLine['section']
  magicPropertyProvider: MagicPropertyDefinitionProvider
}): Pick<DerivedDraftAttack, 'result' | 'profile'> {
  const profile = resolveMonsterActionAttackProfile({
    ...args,
    action: args.action as MonsterAction,
  })
  if (profile.status === 'unavailable') return { result: profile }
  return {
    result: resolvedField(
      attackLineFromProfile(profile.value, args.action.id, args.section, args.monster.name),
    ),
    profile: profile.value,
  }
}

function draftAttacks(
  monster: DraftMonsterSource,
  asBody: MonsterBody,
  equipmentCatalog: CreatureEquipmentCatalog,
  proficiencyBonus: number | undefined,
  magicPropertyProvider: MagicPropertyDefinitionProvider,
): DerivedDraftAttack[] {
  const sections = [
    ['actions', monster.actions ?? []],
    ['bonusActions', monster.bonusActions ?? []],
    ['reactions', monster.reactions ?? []],
  ] as const
  const attacks: DerivedDraftAttack[] = []
  for (const [section, actions] of sections) {
    const rows = actions as readonly (MonsterAction | MonsterBonusAction | MonsterReaction)[]
    for (const action of availableBodyRows(rows)) {
      if (
        action.kind !== 'weapon' &&
        action.kind !== 'natural-weapon' &&
        action.kind !== 'attack'
      ) {
        continue
      }
      attacks.push({
        id: action.id,
        section,
        ...resolveMonsterDraftAttackEntry({
          action,
          monster: asBody,
          equipmentCatalog,
          proficiencyBonus,
          section,
          magicPropertyProvider,
        }),
      })
    }
  }
  return attacks
}

function draftSavingThrows(
  monster: DraftMonsterSource,
  mechanics:
    | (typeof CHALLENGE_RATING_MECHANICS)[keyof typeof CHALLENGE_RATING_MECHANICS]
    | undefined,
): DerivedField<DerivedMonsterStatBlock['savingThrows']> {
  if (!mechanics) return unavailableField('missing-input')
  return resolvedField(
    Object.fromEntries(
      (monster.proficiencies?.savingThrows ?? []).map((ability) => [
        ability,
        savingThrowBonus(
          monster.abilityScores?.[ability] ?? NEUTRAL_ABILITY_SCORE,
          true,
          mechanics.proficiencyBonus,
        ),
      ]),
    ),
  )
}

function draftSkills(
  monster: DraftMonsterSource,
  skillCatalog: CreatureSkillCatalog,
  mechanics:
    | (typeof CHALLENGE_RATING_MECHANICS)[keyof typeof CHALLENGE_RATING_MECHANICS]
    | undefined,
): DerivedField<DerivedMonsterStatBlock['skills']> {
  if (!mechanics) return unavailableField('missing-input')
  return resolvedField(
    (monster.proficiencies?.skills ?? []).map((entry) => {
      const skillRow = skillCatalog.get(entry.skill)
      const abilityScore = skillRow
        ? (monster.abilityScores?.[skillRow.ability] ?? NEUTRAL_ABILITY_SCORE)
        : (monster.abilityScores?.wis ?? NEUTRAL_ABILITY_SCORE)
      return {
        skillId: entry.skill,
        label: skillRow?.name ?? getSkillName(entry.skill),
        modifier: skillModifier(abilityScore, entry.rank, mechanics.proficiencyBonus),
      }
    }),
  )
}

function draftPassivePerception(
  monster: DraftMonsterSource,
  skillCatalog: CreatureSkillCatalog,
  mechanics:
    | (typeof CHALLENGE_RATING_MECHANICS)[keyof typeof CHALLENGE_RATING_MECHANICS]
    | undefined,
): DerivedField<number> {
  const wisScore = monster.abilityScores?.wis
  if (!mechanics || wisScore === undefined) return unavailableField('missing-input')
  const perceptionRank = monster.proficiencies?.skills.find(
    (entry) => entry.skill === 'perception',
  )?.rank
  const perceptionSkill = skillCatalog.get('perception')
  const modifier =
    perceptionSkill != null
      ? skillModifier(wisScore, perceptionRank, mechanics.proficiencyBonus)
      : abilityModifier(wisScore)
  return resolvedField(resolvePassivePerception(modifier))
}

/** Draft derivation over the same resolvers. Incomplete input is unavailable, not thrown. */
export function deriveMonsterDraftStatBlock(args: {
  monster: DraftMonsterSource
  equipmentCatalog: CreatureEquipmentCatalog
  skillCatalog: CreatureSkillCatalog
  armorClassRules: ArmorClassRules
  magicPropertyProvider: MagicPropertyDefinitionProvider
}): DerivedMonsterDraftStatBlock {
  const { monster, equipmentCatalog, skillCatalog, armorClassRules, magicPropertyProvider } = args
  const dexScore = monster.abilityScores?.dex
  const initiative =
    dexScore === undefined
      ? unavailableField<{ modifier: number; label: string }>('missing-input')
      : resolvedField({
          modifier: resolveCreatureInitiativeModifier(dexScore),
          label: formatInitiativeLabel(resolveCreatureInitiativeModifier(dexScore)),
        })

  const challengeRating = monster.challengeRating
  const mechanics = challengeRating ? CHALLENGE_RATING_MECHANICS[challengeRating] : undefined
  const challenge = mechanics
    ? resolvedField({
        experiencePoints: monster.experiencePointsOverride ?? mechanics.xp,
        proficiencyBonus: mechanics.proficiencyBonus,
      })
    : unavailableField<{ experiencePoints: number; proficiencyBonus: number }>('missing-input')

  const asBody = monster as MonsterBody
  const attacks = draftAttacks(
    monster,
    asBody,
    equipmentCatalog,
    mechanics?.proficiencyBonus,
    magicPropertyProvider,
  )
  const savingThrows = draftSavingThrows(monster, mechanics)
  const skills = draftSkills(monster, skillCatalog, mechanics)
  const passivePerception = draftPassivePerception(monster, skillCatalog, mechanics)

  return {
    ac: resolveMonsterArmorClass({
      monster: asBody,
      equipmentCatalog,
      armorClassRules,
      magicPropertyProvider,
    }),
    hp: resolveMonsterHitPoints(asBody),
    initiative,
    challenge,
    passivePerception,
    savingThrows,
    skills,
    attacks,
  }
}
