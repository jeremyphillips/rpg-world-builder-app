import { dieFaceSchema, diceSchema, type DieFace } from '../dice'
import {
  isRollFlatAmountPresent,
  joinSignedRollFlat,
  type RollFlatOperator,
} from './roll-form-flat'
import { rollSchema, type RollValue } from './roll'

const EMPTY_NUMBER_SENTINEL = '' as unknown as number

/** In-progress roll bound by form atoms (authoring) or a stored domain roll. */
export type AuthoringRollInput = {
  dice?: {
    count?: number
    faces?: unknown
  }
  flat?: number
  flatOperator?: RollFlatOperator
  flatAmount?: unknown
}

/** Draft-persisted partial roll — domain fields plus incomplete authoring flat atoms. */
export type AuthoringRollPartial = {
  dice?: {
    count?: number
    faces?: DieFace
  }
  flat?: number
  flatOperator?: RollFlatOperator
  flatAmount?: number
}

export type ParseAuthoringRollOutcome = 'empty' | 'partial' | 'malformed' | 'complete'

export type ParseAuthoringRollResult =
  | { outcome: 'empty' }
  | { outcome: 'malformed' }
  | { outcome: 'partial'; value: AuthoringRollPartial }
  | { outcome: 'complete'; value: RollValue }

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function diceAtomsStarted(dice: AuthoringRollInput['dice'] | undefined): boolean {
  if (dice === undefined) return false
  return dice.count !== undefined || dice.faces !== undefined
}

function domainFlatStarted(flat: number | undefined): boolean {
  return flat !== undefined && flat !== EMPTY_NUMBER_SENTINEL
}

function authoringFlatStarted(roll: AuthoringRollInput): boolean {
  return roll.flatOperator !== undefined || isRollFlatAmountPresent(roll.flatAmount)
}

function anyAtomStarted(roll: AuthoringRollInput): boolean {
  return diceAtomsStarted(roll.dice) || domainFlatStarted(roll.flat) || authoringFlatStarted(roll)
}

function parseDieFace(faces: unknown): DieFace | undefined {
  const parsed = dieFaceSchema.safeParse(faces)
  return parsed.success ? parsed.data : undefined
}

function diceIsComplete(dice: AuthoringRollInput['dice'] | undefined): boolean {
  if (dice === undefined) return false
  return (
    dice.count !== undefined &&
    dice.count >= 1 &&
    Number.isInteger(dice.count) &&
    parseDieFace(dice.faces) !== undefined
  )
}

function resolveDomainFlat(flat: number | undefined): number | undefined {
  if (!domainFlatStarted(flat)) return undefined
  if (!Number.isInteger(flat)) return undefined
  return flat
}

function resolveAuthoringFlat(roll: AuthoringRollInput): number | undefined {
  return joinSignedRollFlat(roll.flatOperator, roll.flatAmount as number | undefined)
}

function resolveStoredFlat(roll: AuthoringRollInput): number | undefined {
  const fromAuthoring = resolveAuthoringFlat(roll)
  if (fromAuthoring !== undefined) return fromAuthoring
  return resolveDomainFlat(roll.flat)
}

function tryPassthroughDomainRoll(roll: AuthoringRollInput): RollValue | undefined {
  if (authoringFlatStarted(roll)) return undefined

  if (roll.dice !== undefined && !isPlainObject(roll.dice)) return undefined
  if (roll.dice !== undefined) {
    const diceParsed = diceSchema.safeParse(roll.dice)
    if (!diceParsed.success) return undefined
  }

  const candidate: RollValue = {}
  if (roll.dice !== undefined) {
    candidate.dice = diceSchema.parse(roll.dice)
  }
  const flat = resolveDomainFlat(roll.flat)
  if (flat !== undefined) {
    candidate.flat = flat
  }

  const parsed = rollSchema.safeParse(candidate)
  if (!parsed.success) return undefined

  return roll as RollValue
}

function buildRollValueCandidate(roll: AuthoringRollInput): RollValue {
  const candidate: RollValue = {}

  if (diceIsComplete(roll.dice)) {
    candidate.dice = {
      count: roll.dice!.count!,
      faces: parseDieFace(roll.dice!.faces)!,
    }
  }

  const flat = resolveStoredFlat(roll)
  if (flat !== undefined) {
    candidate.flat = flat
  }

  return candidate
}

function hasMixedCompleteAndIncompleteAtoms(roll: AuthoringRollInput): boolean {
  const diceStarted = diceAtomsStarted(roll.dice)
  const diceComplete = diceIsComplete(roll.dice)
  const flatResolved = resolveStoredFlat(roll)
  const flatStarted = domainFlatStarted(roll.flat) || authoringFlatStarted(roll)

  if (diceStarted && !diceComplete && flatResolved !== undefined) return true
  if (diceComplete && flatStarted && flatResolved === undefined) return true

  return false
}

function buildPartialValue(roll: AuthoringRollInput): AuthoringRollPartial {
  const value: AuthoringRollPartial = {}

  if (diceAtomsStarted(roll.dice)) {
    const dice: AuthoringRollPartial['dice'] = {}
    if (roll.dice?.count !== undefined) {
      dice.count = roll.dice.count
    }
    const faces = parseDieFace(roll.dice?.faces)
    if (faces !== undefined) {
      dice.faces = faces
    }
    if (dice.count !== undefined || dice.faces !== undefined) {
      value.dice = dice
    }
  }

  if (authoringFlatStarted(roll)) {
    if (roll.flatOperator !== undefined) {
      value.flatOperator = roll.flatOperator
    }
    if (isRollFlatAmountPresent(roll.flatAmount)) {
      value.flatAmount = Number(roll.flatAmount)
    }
  } else {
    const domainFlat = resolveDomainFlat(roll.flat)
    if (domainFlat !== undefined) {
      value.flat = domainFlat
    }
  }

  return value
}

function isMalformedRollInput(roll: AuthoringRollInput): boolean {
  if (roll.dice !== undefined && !isPlainObject(roll.dice)) return true
  if (
    roll.dice?.count !== undefined &&
    (!Number.isInteger(roll.dice.count) || roll.dice.count < 1)
  ) {
    return true
  }
  if (
    isRollFlatAmountPresent(roll.flatAmount) &&
    (!Number.isInteger(Number(roll.flatAmount)) || Number(roll.flatAmount) < 0)
  ) {
    return true
  }
  if (
    roll.flat !== undefined &&
    roll.flat !== EMPTY_NUMBER_SENTINEL &&
    !Number.isInteger(roll.flat)
  ) {
    return true
  }
  return false
}

/**
 * Interprets authoring or stored roll input into empty, partial, malformed, or
 * complete outcomes. Domain rolls that already satisfy {@link rollSchema} pass
 * through unchanged (no operator split).
 */
export function parseAuthoringRoll(input: unknown): ParseAuthoringRollResult {
  if (input === undefined || input === null) {
    return { outcome: 'empty' }
  }

  if (!isPlainObject(input)) {
    return { outcome: 'malformed' }
  }

  const roll = input as AuthoringRollInput

  if (roll.dice !== undefined && !isPlainObject(roll.dice)) {
    return { outcome: 'malformed' }
  }

  const passthrough = tryPassthroughDomainRoll(roll)
  if (passthrough !== undefined) {
    return { outcome: 'complete', value: passthrough }
  }

  if (!anyAtomStarted(roll)) {
    return { outcome: 'empty' }
  }

  if (isMalformedRollInput(roll)) {
    return { outcome: 'malformed' }
  }

  if (hasMixedCompleteAndIncompleteAtoms(roll)) {
    return { outcome: 'partial', value: buildPartialValue(roll) }
  }

  const candidate = buildRollValueCandidate(roll)
  const parsed = rollSchema.safeParse(candidate)
  if (parsed.success && !hasMixedCompleteAndIncompleteAtoms(roll)) {
    return { outcome: 'complete', value: parsed.data }
  }

  if (diceAtomsStarted(roll.dice) && !diceIsComplete(roll.dice)) {
    return { outcome: 'partial', value: buildPartialValue(roll) }
  }

  if (authoringFlatStarted(roll) && resolveAuthoringFlat(roll) === undefined) {
    return { outcome: 'partial', value: buildPartialValue(roll) }
  }

  if (!parsed.success && anyAtomStarted(roll)) {
    return { outcome: 'partial', value: buildPartialValue(roll) }
  }

  return { outcome: 'malformed' }
}

/** Complete {@link RollValue} from authoring or stored input, when present. */
export function completeAuthoringRoll(value: unknown): RollValue | undefined {
  const parsed = parseAuthoringRoll(value)
  return parsed.outcome === 'complete' ? parsed.value : undefined
}
