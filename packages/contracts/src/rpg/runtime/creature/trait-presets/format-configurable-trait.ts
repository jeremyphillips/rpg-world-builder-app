import type { EffectResolution } from '../../../content/lib/resolution/envelope/schema'
import { SAVE_DC_MAX } from '../../../content/lib/saving-throw/schema'
import type { SaveMethodDcSource } from '../../../content/lib/saving-throw/schema'
import { formatSaveDcDisplay, saveDcStatBlockLeadFragment } from '../save-dc/format-save-dc-display'
import { resolveSaveDc, type SaveDcContext } from '../save-dc/resolve-save-dc'
import { formatAreaOccupantCreaturePhrase } from '../../../content/lib/resolution/preview/format-target-composition'
import { completeAreaGeometry, formatAreaGeometry } from '../../../primitives/area-geometry'
import { joinNaturalList } from '../../../primitives/prose'
import { ILLUMINATION_LEVEL_ENTRIES } from '../../../primitives/light-exposure'
import { type Distance } from '../../../primitives/units'
import {
  formatTraitPresetPassageWidthClause,
  formatTraitPresetPassageWidthSentence,
} from './format-trait-preset-passage-width'
import { DAMAGE_AURA_AFFECTED_ENTRIES } from '../../../vocab/damage-aura-affected'
import { ELEMENTAL_FORM_SPACE_ENTRIES } from '../../../vocab/elemental-form-space'
import {
  GRAPPLE_DAMAGE_RELATIONSHIP_ENTRIES,
  type GrappleDamageRelationship,
} from '../../../vocab/grapple-damage-relationship'
import { TRAIT_TURN_TIMING_ENTRIES } from '../../../vocab/trait-turn-timing'
import {
  formatCreatureTraitDuration,
  type CreatureTraitDurationUnit,
} from '../../../content/creature/traits/trait-duration'
import { getDamageTypeLabel } from '../../../vocab/damage/vocabulary'
import {
  completeAuthoringRoll,
  type AuthoringRollPartial,
} from '../../../primitives/mechanics/parse-authoring-roll'
import { resolveStatBlockDamagePart } from '../../../primitives/mechanics/stat-block-average'
import { formatStatBlockDamageComponent } from '../stat-block-text/format-stat-block-damage'
import { formatStatBlockSaveOutcomesProse } from '../stat-block-text/format-stat-block-save-outcomes'
import {
  joinStatBlockProseParagraph,
  statBlockProseSpacing,
  statBlockSaveLead,
  type StatBlockProseSegment,
} from '../../prose/stat-block-prose'
import { getAbilityLabel } from '../../../vocab/ability'
import type { RollValue } from '../../../primitives/mechanics/roll'
export type CreatureTraitFormatRow = {
  definitionId: string
  nameOverride?: string
  uses?: number
  lair?: boolean
  count?: number
  unit?: CreatureTraitDurationUnit
  radius?: number
  longJump?: number
  noun?: string
  hitPoints?: number
  regeneratesAtZeroHp?: boolean
  interruptedByDamageTypes?: readonly string[]
  outsideWaterBreathAmount?: number
  outsideWaterBreathUnit?: CreatureTraitDurationUnit
  attackScope?: 'any' | 'melee'
  direction?: 'material-to-ethereal' | 'both'
  sightRangeFeet?: number
  sounds?: 'animal-and-humanoid' | 'simple-heard'
  insightDc?: number
  space?: 'creature' | 'enemy'
  canBeCalmed?: boolean
  triggerDieFaces?: number
  triggerOn?: number
  creatorDistanceFeet?: number
  persuasionDc?: number
  element?: 'air' | 'fire'
  method?: {
    kind?: string
    ability?: string
    dcSource?: { kind?: string; dc?: number }
  }
  successImmunity?: boolean
  submersionCount?: number
  submersionUnit?: CreatureTraitDurationUnit
  emanationFeet?: number
  damageTypeId?: string
  negateTriggeringDamage?: boolean
  runningStartFeet?: number
  longJumpFeet?: number
  tunnelDiameterFeet?: number
  objectEndDamage?: RollValue
  dcBonus?: number
  speedReductionFeet?: number
  timing?: 'start' | 'end'
  affected?: 'each' | 'choice'
  damageRoll?: RollValue | AuthoringRollPartial
  relationships?: readonly GrappleDamageRelationship[]
  passageWidth?: Distance
  occupiedSpace?: 'any' | 'enemy'
  resolution?: EffectResolution
}

type FormattedTrait = { sentence: string }

function capitalSubject(subject: string): string {
  if (!subject) return subject
  return subject.charAt(0).toUpperCase() + subject.slice(1)
}

function isPositiveInt(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value > 0
}

function durationUnit(value: unknown): CreatureTraitDurationUnit | undefined {
  return value === 'minute' || value === 'hour' ? value : undefined
}

function formatJumpFeet(feet: number): string {
  if (Number.isInteger(feet)) return String(feet)
  return String(Math.round(feet * 10) / 10)
}

function formatHoldBreath(
  subject: string,
  trait: CreatureTraitFormatRow,
): FormattedTrait | undefined {
  const unit = durationUnit(trait.unit)
  if (!isPositiveInt(trait.count) || !unit) return undefined
  return {
    sentence: `${capitalSubject(subject)} can hold its breath for ${formatCreatureTraitDuration(trait.count, unit)}.`,
  }
}

function formatIllumination(
  subject: string,
  trait: CreatureTraitFormatRow,
): FormattedTrait | undefined {
  if (!isPositiveInt(trait.radius)) return undefined
  return {
    sentence: `${capitalSubject(subject)} sheds ${ILLUMINATION_LEVEL_ENTRIES.bright.sentence.singular} in a ${trait.radius}-foot radius and ${ILLUMINATION_LEVEL_ENTRIES.dim.sentence.singular} for an additional ${trait.radius} feet.`,
  }
}

function formatStandingLeap(
  subject: string,
  trait: CreatureTraitFormatRow,
): FormattedTrait | undefined {
  if (!isPositiveInt(trait.longJump)) return undefined
  const high = trait.longJump / 2
  return {
    sentence: `With or without a running start, ${subject} can Long Jump up to ${formatJumpFeet(trait.longJump)} feet and High Jump up to ${formatJumpFeet(high)} feet.`,
  }
}

function formatSwarm(subject: string, trait: CreatureTraitFormatRow): FormattedTrait | undefined {
  const noun = trait.noun?.trim()
  if (!noun) return undefined
  return {
    sentence: `${capitalSubject(subject)} can occupy another creature's space and vice versa, and it can move through any opening large enough for a Tiny ${noun}. It can't regain Hit Points or gain Temporary Hit Points.`,
  }
}

function interruptingDamageTypes(value: readonly string[] | undefined): string[] {
  if (!value) return []
  return value.filter((id) => id.length > 0)
}

function formatRegeneration(
  subject: string,
  trait: CreatureTraitFormatRow,
): FormattedTrait | undefined {
  if (!isPositiveInt(trait.hitPoints)) return undefined
  const capital = capitalSubject(subject)
  const atZero = trait.regeneratesAtZeroHp === true
  const regain = atZero
    ? `${capital} regains ${trait.hitPoints} Hit Points at the start of each of its turns.`
    : `${capital} regains ${trait.hitPoints} Hit Points at the start of each of its turns if it has at least 1 Hit Point.`
  const damageTypes = interruptingDamageTypes(trait.interruptedByDamageTypes)
  const interruption =
    damageTypes.length > 0
      ? `If ${subject} takes ${joinNaturalList(
          damageTypes.map((id) => getDamageTypeLabel(id)),
          { conjunction: 'or' },
        )} damage, this trait doesn't function on ${subject}'s next turn.`
      : ''
  const death = atZero
    ? `${capital} dies only if it starts its turn with 0 Hit Points and doesn't regenerate.`
    : ''
  return {
    sentence: [regain, interruption, death].filter((clause) => clause.length > 0).join(' '),
  }
}

function formatBloodiedFury(
  subject: string,
  trait: CreatureTraitFormatRow,
): FormattedTrait | undefined {
  if (trait.attackScope !== 'any' && trait.attackScope !== 'melee') return undefined
  const rolls = trait.attackScope === 'melee' ? 'melee attack rolls' : 'attack rolls'
  return {
    sentence: `While Bloodied, ${subject} has Advantage on ${rolls}.`,
  }
}

function formatEtherealSight(
  subject: string,
  trait: CreatureTraitFormatRow,
): FormattedTrait | undefined {
  if (trait.direction !== 'material-to-ethereal' && trait.direction !== 'both') return undefined
  if (!isPositiveInt(trait.sightRangeFeet)) return undefined
  const range = trait.sightRangeFeet
  const sentence =
    trait.direction === 'both'
      ? `${capitalSubject(subject)} can see ${range} feet into the Ethereal Plane while on the Material Plane and vice versa.`
      : `${capitalSubject(subject)} can see ${range} feet into the Ethereal Plane when it is on the Material Plane.`
  return { sentence: sentence }
}

function formatMimicry(subject: string, trait: CreatureTraitFormatRow): FormattedTrait | undefined {
  if (!isPositiveInt(trait.insightDc) || trait.insightDc > 30) return undefined
  const capital = capitalSubject(subject)
  if (trait.sounds === 'animal-and-humanoid') {
    return {
      sentence: `${capital} can mimic animal sounds and humanoid voices. A creature that hears the sounds can tell they are imitations only with a successful DC ${trait.insightDc} Wisdom (Insight) check.`,
    }
  }
  if (trait.sounds === 'simple-heard') {
    return {
      sentence: `${capital} can mimic simple sounds it has heard, such as a whisper or chitter. A hearer can discern the sounds are imitations with a successful DC ${trait.insightDc} Wisdom (Insight) check.`,
    }
  }
  return undefined
}

function possessiveSubject(subject: string): string {
  if (subject.endsWith('s')) return `${subject}'`
  return `${subject}'s`
}

function formatTraitPresetDamagePhrase(roll: unknown, damageTypeId: string): string | undefined {
  const complete = completeAuthoringRoll(roll)
  if (!complete) return undefined
  const part = resolveStatBlockDamagePart(complete, 0)
  return formatStatBlockDamageComponent({ ...part, damageTypeId })
}

function formatDamageAura(
  subject: string,
  trait: CreatureTraitFormatRow,
): FormattedTrait | undefined {
  if (
    !isPositiveInt(trait.emanationFeet) ||
    !trait.timing ||
    !trait.affected ||
    !trait.damageRoll
  ) {
    return undefined
  }
  const typeId = trait.damageTypeId?.trim()
  if (!typeId) return undefined
  const damage = formatTraitPresetDamagePhrase(trait.damageRoll, typeId)
  if (!damage) return undefined
  const typeLabel = getDamageTypeLabel(typeId)
  const timing = TRAIT_TURN_TIMING_ENTRIES[trait.timing].sentence.singular
  const possessive = possessiveSubject(subject)
  const affected =
    trait.affected === 'choice'
      ? `each creature of ${possessive} choice`
      : DAMAGE_AURA_AFFECTED_ENTRIES.each.sentence.singular
  return {
    sentence: `${timing.replace('its', possessive)}, ${affected} in a ${trait.emanationFeet}-foot Emanation originating from ${subject} takes ${damage} ${typeLabel} damage.`,
  }
}

function formatGrappleDamage(
  subject: string,
  trait: CreatureTraitFormatRow,
): FormattedTrait | undefined {
  const relationships = trait.relationships?.filter(Boolean) ?? []
  if (relationships.length === 0 || !trait.damageRoll) return undefined
  const typeId = trait.damageTypeId?.trim()
  if (!typeId) return undefined
  const damage = formatTraitPresetDamagePhrase(trait.damageRoll, typeId)
  if (!damage) return undefined
  const typeLabel = getDamageTypeLabel(typeId)
  const clauses = relationships.map(
    (id) => GRAPPLE_DAMAGE_RELATIONSHIP_ENTRIES[id].sentence.singular,
  )
  const target = clauses.length === 1 ? clauses[0] : joinNaturalList(clauses, { conjunction: 'or' })
  return {
    sentence: `At the start of each of its turns, ${subject} deals ${damage} ${typeLabel} damage to ${target}.`,
  }
}

function formatElementalForm(
  subject: string,
  trait: CreatureTraitFormatRow,
): FormattedTrait | undefined {
  const width = trait.passageWidth
  if (!width || !trait.occupiedSpace) return undefined
  const space = ELEMENTAL_FORM_SPACE_ENTRIES[trait.occupiedSpace].sentence.singular
  return {
    sentence: `${capitalSubject(subject)} can enter ${space} and stop there. It can ${formatTraitPresetPassageWidthClause(width)}.`,
  }
}

function formatFlexibleForm(
  subject: string,
  trait: CreatureTraitFormatRow,
): FormattedTrait | undefined {
  const width = trait.passageWidth
  if (!width) return undefined
  return { sentence: formatTraitPresetPassageWidthSentence(subject, width, capitalSubject) }
}

function formatBerserk(subject: string, trait: CreatureTraitFormatRow): FormattedTrait | undefined {
  const faces = trait.triggerDieFaces
  const trigger = trait.triggerOn
  if (!isPositiveInt(faces) || !isPositiveInt(trigger) || trigger > faces) return undefined
  const die = `1d${faces}`
  const opening = `Whenever ${subject} starts its turn Bloodied, roll ${die}. On a ${trigger}, it goes berserk. On each of its turns while berserk, it attacks the nearest creature it can see. If no creature is near enough to move to and attack, it attacks an object.`
  let ending =
    'Once it goes berserk, it continues to be berserk until it is destroyed or it is no longer Bloodied.'
  if (trait.canBeCalmed === true) {
    const distance = trait.creatorDistanceFeet
    const dc = trait.persuasionDc
    if (!isPositiveInt(distance) || !isPositiveInt(dc)) return undefined
    ending = `Once it goes berserk, it remains so until it is destroyed or it is no longer Bloodied. Its creator, if within ${distance} feet of it, can try to calm it by taking an action to make a DC ${dc} Charisma (Persuasion) check; it must be able to hear its creator. If this check succeeds, it ceases being berserk until the start of its next turn, at which point it resumes rolling for the Berserk trait again if it is still Bloodied.`
  }
  return { sentence: `${opening} ${ending}` }
}

function formatAmphibiousness(
  subject: string,
  trait: CreatureTraitFormatRow,
): FormattedTrait | undefined {
  const unit = durationUnit(trait.submersionUnit)
  const hasInterval = isPositiveInt(trait.submersionCount) && unit
  const base = `${capitalSubject(subject)} can breathe air and water`
  const sentence = hasInterval
    ? `${base}, but it must be submerged at least once every ${formatCreatureTraitDuration(trait.submersionCount!, unit!)} to avoid suffocating outside water.`
    : `${base}.`
  return { sentence: sentence }
}

function formatDifficultTerrainAura(
  subject: string,
  trait: CreatureTraitFormatRow,
): FormattedTrait | undefined {
  if (!isPositiveInt(trait.emanationFeet)) return undefined
  return {
    sentence: `The ground in a ${trait.emanationFeet}-foot Emanation originating from ${subject} is Difficult Terrain.`,
  }
}

function formatDamageAbsorption(
  subject: string,
  trait: CreatureTraitFormatRow,
): FormattedTrait | undefined {
  const typeId = trait.damageTypeId?.trim()
  if (!typeId) return undefined
  const typeLabel = getDamageTypeLabel(typeId)
  const sentence = trait.negateTriggeringDamage
    ? `Whenever ${subject} is subjected to ${typeLabel} damage, it takes no damage and instead regains a number of Hit Points equal to the ${typeLabel} damage dealt.`
    : `Whenever ${subject} is subjected to ${typeLabel} damage, it regains a number of Hit Points equal to the ${typeLabel} damage dealt.`
  return { sentence: sentence }
}

function formatRunningLeap(
  subject: string,
  trait: CreatureTraitFormatRow,
): FormattedTrait | undefined {
  if (!isPositiveInt(trait.runningStartFeet) || !isPositiveInt(trait.longJumpFeet)) return undefined
  return {
    sentence: `With a ${trait.runningStartFeet}-foot running start, ${subject} can Long Jump up to ${trait.longJumpFeet} feet.`,
  }
}

function formatTunneler(
  subject: string,
  trait: CreatureTraitFormatRow,
): FormattedTrait | undefined {
  if (!isPositiveInt(trait.tunnelDiameterFeet)) return undefined
  return {
    sentence: `${capitalSubject(subject)} can burrow through solid rock at half its Burrow Speed and leaves a ${trait.tunnelDiameterFeet}-foot-diameter tunnel in its wake.`,
  }
}

function formatIncorporealMovement(
  subject: string,
  trait: CreatureTraitFormatRow,
): FormattedTrait | undefined {
  const roll = trait.objectEndDamage
  if (!roll) return undefined
  const part = resolveStatBlockDamagePart(roll, 0)
  const damage = formatStatBlockDamageComponent({ ...part, damageTypeId: 'force' })
  return {
    sentence: `${capitalSubject(subject)} can move through other creatures and objects as if they were Difficult Terrain. It takes ${damage} if it ends its turn inside an object.`,
  }
}

function formatUndeadFortitude(
  subject: string,
  trait: CreatureTraitFormatRow,
): FormattedTrait | undefined {
  if (trait.dcBonus === undefined || !Number.isInteger(trait.dcBonus) || trait.dcBonus < 0) {
    return undefined
  }
  return {
    sentence: `If damage reduces ${subject} to 0 Hit Points, it makes a Constitution saving throw (DC ${trait.dcBonus} plus the damage taken) unless the damage is Radiant or from a Critical Hit. On a successful save, it drops to 1 Hit Point instead.`,
  }
}

function formatFreeze(subject: string, trait: CreatureTraitFormatRow): FormattedTrait | undefined {
  if (!isPositiveInt(trait.speedReductionFeet)) return undefined
  return {
    sentence: `If ${subject} takes Cold damage, its Speed decreases by ${trait.speedReductionFeet} feet until the end of its next turn.`,
  }
}

function formatAuraOfAuthority(
  subject: string,
  trait: CreatureTraitFormatRow,
): FormattedTrait | undefined {
  if (!isPositiveInt(trait.emanationFeet)) return undefined
  return {
    sentence: `While in a ${trait.emanationFeet}-foot Emanation originating from ${subject}, it and its allies have Advantage on attack rolls and saving throws, provided it doesn't have the Incapacitated condition.`,
  }
}

function isDeathBurstSaveComplete(save: EffectResolution, context: SaveDcContext): boolean {
  if (!save.method || save.method.kind !== 'saving-throw') return false
  const dc = resolveSaveDc(save.method.dcSource, context)
  if (!dc || dc.status !== 'resolved') return false
  const areaOfEffect = completeAreaGeometry(save.areaOfEffect)
  if (!areaOfEffect || save.selectionMode !== 'self') return false
  return Boolean(save.effects?.length && save.outcomes?.length)
}

function formatDeathBurst(
  subject: string,
  trait: CreatureTraitFormatRow,
  context: SaveDcContext,
): FormattedTrait | undefined {
  const lead = `${capitalSubject(subject)} explodes when it dies.`
  const save = trait.resolution
  if (!save || !isDeathBurstSaveComplete(save, context)) {
    return { sentence: lead }
  }

  const method = save.method
  if (method.kind !== 'saving-throw') {
    return { sentence: lead }
  }
  const dcDisplay = formatSaveDcDisplay(method.dcSource, context)
  const dc = dcDisplay.kind === 'resolved' ? dcDisplay.value : undefined
  const dcText = saveDcStatBlockLeadFragment(dcDisplay)
  const abilityLabel = getAbilityLabel(method.ability)
  const areaOfEffect = completeAreaGeometry(save.areaOfEffect)!
  const occupant = formatAreaOccupantCreaturePhrase(save.occupantRequirements)
  const targets = `each ${occupant} in a ${formatAreaGeometry(areaOfEffect, 'stat-block')} originating from ${subject}`
  const outcomeProse = formatStatBlockSaveOutcomesProse({
    effects: save.effects,
    outcomes: save.outcomes,
  })

  const segments: StatBlockProseSegment[] = [
    { kind: 'text', value: lead },
    statBlockProseSpacing(),
    ...statBlockSaveLead(abilityLabel, dc, targets, dcText),
  ]
  if (outcomeProse.length > 0) {
    segments.push(statBlockProseSpacing(), ...outcomeProse)
  }

  return { sentence: joinStatBlockProseParagraph(segments) }
}

function resolveTraitLockedSentenceSaveDc(
  trait: CreatureTraitFormatRow,
  context: SaveDcContext,
): number | undefined {
  const method = trait.method
  if (method?.kind !== 'saving-throw' || !method.dcSource) return undefined
  const resolved = resolveSaveDc(method.dcSource as SaveMethodDcSource, context)
  return resolved?.status === 'resolved' ? resolved.value : undefined
}

function formatFearAura(
  subject: string,
  trait: CreatureTraitFormatRow,
  context: SaveDcContext,
): FormattedTrait | undefined {
  const dc = resolveTraitLockedSentenceSaveDc(trait, context)
  if (!isPositiveInt(trait.emanationFeet) || dc === undefined) return undefined
  return {
    sentence: `${capitalSubject(subject)} emanates an aura in a ${trait.emanationFeet}-foot Emanation while it doesn't have the Incapacitated condition. Wisdom Saving Throw: DC ${dc}, any enemy that starts its turn in the aura. Failure: The target has the Frightened condition until the start of its next turn. Success: The target is immune to this creature's aura for 24 hours.`,
  }
}

function formatElementalRestoration(
  subject: string,
  trait: CreatureTraitFormatRow,
): FormattedTrait | undefined {
  if (trait.element === 'air') {
    return {
      sentence: `If ${subject} dies outside the Elemental Plane of Air, its body dissolves into mist, and it gains a new body in 1d4 days, reviving with all its Hit Points somewhere on the Plane of Air.`,
    }
  }
  if (trait.element === 'fire') {
    return {
      sentence: `If ${subject} dies outside the Elemental Plane of Fire, its body dissolves into ash, and it gains a new body in 1d4 days, reviving with all its Hit Points somewhere on the Plane of Fire.`,
    }
  }
  return undefined
}

function formatStench(
  subject: string,
  trait: CreatureTraitFormatRow,
  context: SaveDcContext,
): FormattedTrait | undefined {
  const dc = resolveTraitLockedSentenceSaveDc(trait, context)
  if (dc === undefined || dc > SAVE_DC_MAX || !isPositiveInt(trait.radius)) return undefined
  const immunity =
    trait.successImmunity === true
      ? " Success: The target is immune to this creature's Stench for 24 hours."
      : ''
  return {
    sentence: `Constitution Saving Throw: DC ${dc}, any creature that starts its turn in a ${trait.radius}-foot Emanation originating from ${subject}. Failure: The target has the Poisoned condition until the start of its next turn.${immunity}`,
  }
}

function formatWaterBreathing(
  subject: string,
  trait: CreatureTraitFormatRow,
): FormattedTrait | undefined {
  const unit = durationUnit(trait.outsideWaterBreathUnit)
  const amount = trait.outsideWaterBreathAmount
  const outside =
    isPositiveInt(amount) && unit
      ? ` It can hold its breath for ${formatCreatureTraitDuration(amount, unit)} outside water.`
      : ''
  return {
    sentence: `${capitalSubject(subject)} can breathe only underwater.${outside}`,
  }
}

const CONFIGURABLE_TRAIT_FORMATTERS: Record<
  string,
  (subject: string, trait: CreatureTraitFormatRow) => FormattedTrait | undefined
> = {
  'hold-breath': formatHoldBreath,
  illumination: formatIllumination,
  'standing-leap': formatStandingLeap,
  swarm: formatSwarm,
  regeneration: formatRegeneration,
  'water-breathing': formatWaterBreathing,
  'bloodied-fury': formatBloodiedFury,
  'ethereal-sight': formatEtherealSight,
  mimicry: formatMimicry,
  berserk: formatBerserk,
  'damage-aura': formatDamageAura,
  'grapple-damage': formatGrappleDamage,
  'elemental-form': formatElementalForm,
  'flexible-form': formatFlexibleForm,
  'elemental-restoration': formatElementalRestoration,
  amphibiousness: formatAmphibiousness,
  'difficult-terrain-aura': formatDifficultTerrainAura,
  'damage-absorption': formatDamageAbsorption,
  'running-leap': formatRunningLeap,
  tunneler: formatTunneler,
  'incorporeal-movement': formatIncorporealMovement,
  'undead-fortitude': formatUndeadFortitude,
  freeze: formatFreeze,
  'aura-of-authority': formatAuraOfAuthority,
}

/** Stat-block name and sentence for a configurable preset. Undefined when required fields are missing. */
export function formatConfigurableCreatureTrait(
  subject: string,
  trait: CreatureTraitFormatRow,
  context: SaveDcContext = {},
): FormattedTrait | undefined {
  if (trait.definitionId === 'death-burst') {
    return formatDeathBurst(subject, trait, context)
  }
  if (trait.definitionId === 'fear-aura') {
    return formatFearAura(subject, trait, context)
  }
  if (trait.definitionId === 'stench') {
    return formatStench(subject, trait, context)
  }
  return CONFIGURABLE_TRAIT_FORMATTERS[trait.definitionId]?.(subject, trait)
}
