import { DAMAGE_APPLICATION_AMOUNT_PRESENTATION } from '../../../content/lib/resolution/envelope/damage-application-labels'
import {
  formatOrderedOutcomeEffects,
  formatRepeatSaveTransition,
} from '../../../content/lib/resolution/outcomes/format-ordered-outcome-effects'
import type {
  ResolutionEffect,
  ResolutionOutcome,
} from '../../../content/lib/resolution/envelope/schema'
import type { ResolutionOutcomeEffect } from '../../../content/lib/resolution/envelope/resolution-outcome-effect'
import {
  getResolutionOutcomeResultStatBlockLead,
  getResolutionRepeatSaveFailureTierStatBlockLead,
} from '../../../vocab/resolution'
import { resolveStatBlockDamagePart } from '../../../primitives/mechanics/stat-block-average'
import { formatStatBlockDamageComponent } from './format-stat-block-damage'
import {
  statBlockOutcomeLead,
  statBlockProseSpacing,
  type StatBlockProse,
  type StatBlockProseSegment,
} from '../../prose/stat-block-prose'

type DamageEffect = Extract<ResolutionEffect, { kind: 'damage' }>
type SaveOutcome = ResolutionOutcome

type DamagePrint = { effect: DamageEffect; amount: 'full' | 'half' }

function damagePhrase(effect: DamageEffect, amount: 'full' | 'half'): string {
  const part = resolveStatBlockDamagePart(effect.roll, 0)
  const clause = formatStatBlockDamageComponent({
    average: part.average,
    expression: part.expression,
    damageTypeId: effect.damageType,
  })
  if (amount === 'half') return `half of ${clause}`
  return clause
}

function damagePrintForRow(
  row: ResolutionOutcomeEffect,
  effectById: Map<string, ResolutionEffect>,
): DamagePrint | undefined {
  if (row.kind !== 'effect-reference') return undefined
  const effect = effectById.get(row.effectId)
  if (!effect || effect.kind !== 'damage') return undefined
  if (typeof effect.damageType !== 'string' || effect.damageType.length === 0) return undefined
  if (row.amount !== 'full' && row.amount !== 'half') return undefined
  return { effect, amount: row.amount }
}

export function joinStatBlockSaveDamagePhrases(prints: readonly DamagePrint[]): string | undefined {
  if (prints.length === 0) return undefined
  return `${prints.map((print) => damagePhrase(print.effect, print.amount)).join(' plus ')}.`
}

function everyDamageIsHalf(
  rows: readonly ResolutionOutcomeEffect[],
  effectById: Map<string, ResolutionEffect>,
): boolean {
  const prints = rows.flatMap((row) => {
    const print = damagePrintForRow(row, effectById)
    return print ? [print] : []
  })
  return prints.length > 0 && prints.every((print) => print.amount === 'half')
}

/** Damage clauses for one save outcome row, with Half damage collapsed on success. */
export function statBlockSaveOutcomeEffectClauses(
  rows: readonly ResolutionOutcomeEffect[] | undefined,
  effects: readonly ResolutionEffect[],
): string[] {
  const effectById = new Map(effects.map((effect) => [effect.id, effect]))
  const list = rows ?? []
  const collapseHalf = everyDamageIsHalf(list, effectById)
  const clauses: string[] = []
  let damageRun: DamagePrint[] = []
  let emittedHalf = false

  const flushDamage = () => {
    const sentence = joinStatBlockSaveDamagePhrases(damageRun)
    if (sentence) clauses.push(sentence)
    damageRun = []
  }

  for (const row of list) {
    if (row.kind === 'effect-reference') {
      const damage = damagePrintForRow(row, effectById)
      if (!damage) continue
      if (collapseHalf) {
        if (!emittedHalf) {
          clauses.push(`${DAMAGE_APPLICATION_AMOUNT_PRESENTATION.half}.`)
          emittedHalf = true
        }
        continue
      }
      damageRun.push(damage)
      continue
    }
    flushDamage()
    if (row.kind === 'condition' || row.kind === 'note') {
      clauses.push(...formatOrderedOutcomeEffects([row]))
    }
  }
  flushDamage()
  return clauses
}

function proseSentence(text: string | undefined): string | undefined {
  const trimmed = text?.trim()
  if (!trimmed) return undefined
  return trimmed.endsWith('.') ? trimmed : `${trimmed}.`
}

export function statBlockSaveOutcomeProse(
  label: string,
  outcome: SaveOutcome,
  effects: readonly ResolutionEffect[],
): StatBlockProseSegment[] | undefined {
  const clauses = statBlockSaveOutcomeEffectClauses(outcome.effects, effects)
  const body = clauses.join(' ')
  if (!body) return undefined
  return statBlockOutcomeLead(label, body)
}

function secondFailureProse(
  outcome: SaveOutcome,
  effects: readonly ResolutionEffect[],
): StatBlockProseSegment[] | undefined {
  const repeatSave = outcome.repeatSave
  if (!repeatSave) return undefined
  const clauses = [
    ...statBlockSaveOutcomeEffectClauses(repeatSave.secondFailure.effects, effects),
    ...(proseSentence(repeatSave.secondFailure.note)
      ? [proseSentence(repeatSave.secondFailure.note)!]
      : []),
  ]
  if (clauses.length === 0) return undefined
  return statBlockOutcomeLead(
    getResolutionRepeatSaveFailureTierStatBlockLead('secondFailure'),
    clauses.join(' '),
  )
}

function repeatSaveProseSegments(
  outcome: SaveOutcome,
  effects: readonly ResolutionEffect[],
): StatBlockProseSegment[] {
  const repeatSave = outcome.repeatSave
  if (!repeatSave) return []
  const segments: StatBlockProseSegment[] = []
  const pushPlain = (sentence: string) => {
    if (segments.length > 0) segments.push(statBlockProseSpacing())
    segments.push({ kind: 'text', value: sentence })
  }
  pushPlain(formatRepeatSaveTransition(repeatSave.timing))
  const eligibility = proseSentence(repeatSave.eligibilityNote)
  if (eligibility) pushPlain(eligibility)
  if (repeatSave.successOnRepeatEndsEffect) {
    pushPlain('On a success, the target ends the effect on itself.')
  }
  const second = secondFailureProse(outcome, effects)
  if (second) {
    if (segments.length > 0) segments.push(statBlockProseSpacing())
    segments.push(...second)
  }
  return segments
}

export function statBlockSaveFailureOrSuccessProse(
  outcome: SaveOutcome,
  effects: readonly ResolutionEffect[],
): StatBlockProseSegment[] {
  const failureOrSuccessLead = getResolutionOutcomeResultStatBlockLead('failed-or-successful-save')
  const body = statBlockSaveOutcomeEffectClauses(outcome.effects, effects).join(' ')
  return statBlockOutcomeLead(failureOrSuccessLead, body)
}

export function formatStatBlockSaveOutcomesProse(args: {
  effects: readonly ResolutionEffect[]
  outcomes: readonly SaveOutcome[]
}): StatBlockProse {
  const { effects, outcomes } = args
  const failed = outcomes.find((outcome) => outcome.result === 'failed-save')
  const saved = outcomes.find((outcome) => outcome.result === 'successful-save')
  const failureOrSuccess = outcomes.find(
    (outcome) => outcome.result === 'failed-or-successful-save',
  )

  const failureLabel = failed?.repeatSave
    ? getResolutionRepeatSaveFailureTierStatBlockLead('firstFailure')
    : getResolutionOutcomeResultStatBlockLead('failed-save')

  const segments: StatBlockProseSegment[] = []

  if (failed) {
    const failedProse = statBlockSaveOutcomeProse(failureLabel, failed, effects)
    if (failedProse) {
      segments.push(...failedProse)
    }
    const repeat = repeatSaveProseSegments(failed, effects)
    if (repeat.length > 0) {
      if (segments.length > 0) segments.push(statBlockProseSpacing())
      segments.push(...repeat)
    }
  }

  if (saved) {
    if (segments.length > 0) segments.push(statBlockProseSpacing())
    const savedProse = statBlockSaveOutcomeProse(
      getResolutionOutcomeResultStatBlockLead('successful-save'),
      saved,
      effects,
    )
    if (savedProse) segments.push(...savedProse)
  }

  if (failureOrSuccess) {
    if (segments.length > 0) segments.push(statBlockProseSpacing())
    segments.push(...statBlockSaveFailureOrSuccessProse(failureOrSuccess, effects))
  }

  return segments
}
