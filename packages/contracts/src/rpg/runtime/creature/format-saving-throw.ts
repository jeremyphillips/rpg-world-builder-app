import type { SaveMethodDcSource, SavingThrowEffect } from '../../content/lib/saving-throw/schema'
import type { Ability } from '../../vocab/ability'
import { getAbilityLabel } from '../../vocab/ability'
import { getResolutionOutcomeResultStatBlockLead } from '../../vocab/resolution'
import { resolveSaveDc, type SaveDcContext } from './resolve-save-dc'
import {
  joinStatBlockProsePlainText,
  statBlockOutcomeLead,
  statBlockProseSpacing,
  statBlockSaveLead,
  type StatBlockProse,
  type StatBlockProseSegment,
} from '../prose/stat-block-prose'
import { abilitySaveDc } from './spell-dc'

function ensurePeriod(text: string): string {
  const trimmed = text.trim()
  if (!trimmed) return ''
  return /[.!?]$/.test(trimmed) ? trimmed : `${trimmed}.`
}

/** Resolves a published prose saving throw DC from the canonical method. */
export function resolveProseSavingThrowDcFromMethod(
  dcSource: SaveMethodDcSource | undefined,
  context: SaveDcContext,
): number | undefined {
  if (!dcSource) return undefined
  const result = resolveSaveDc(dcSource, context)
  return result?.status === 'resolved' ? result.value : undefined
}

/**
 * @deprecated Use `resolveProseSavingThrowDcFromMethod` with `effect.method.dcSource`.
 * Legacy fixed/spellcasting-only helper kept until spell closure deletes it.
 */
export function resolveProseSavingThrowDc(args: {
  source: Extract<SaveMethodDcSource, { kind: 'fixed' | 'spellcasting' }>
  spellcastingAbilityScore?: number
  proficiencyBonus: number | undefined
}): number | undefined {
  if (args.source.kind === 'fixed') return args.source.dc
  if (args.spellcastingAbilityScore === undefined) return undefined
  if (args.proficiencyBonus === undefined) return undefined
  return abilitySaveDc(args.spellcastingAbilityScore, args.proficiencyBonus)
}

export function formatProseSavingThrowClauses(
  effect: SavingThrowEffect,
  context: SaveDcContext,
): StatBlockProse | undefined {
  const method = effect.method
  if (method.kind !== 'saving-throw' || !method.ability) return undefined
  if (!effect.targets.trim() || !effect.failure.trim()) return undefined
  const dc = resolveProseSavingThrowDcFromMethod(method.dcSource, context)
  return formatSavingThrowClausesProse({
    abilityLabel: getAbilityLabel(method.ability as Ability),
    dc,
    targets: effect.targets,
    failure: effect.failure,
    success: effect.success,
  })
}

/** Structured stat-block saving throw paragraph for presentation. */
export function formatSavingThrowClausesProse(args: {
  abilityLabel: string
  dc: number | undefined
  targets: string
  failure: string
  success?: string
}): StatBlockProse {
  const prose: StatBlockProseSegment[] = [
    ...statBlockSaveLead(args.abilityLabel, args.dc, args.targets),
  ]
  prose.push(
    statBlockProseSpacing(),
    ...statBlockOutcomeLead(
      getResolutionOutcomeResultStatBlockLead('failed-save'),
      ensurePeriod(args.failure),
    ),
  )
  if (args.success?.trim()) {
    prose.push(
      statBlockProseSpacing(),
      ...statBlockOutcomeLead(
        getResolutionOutcomeResultStatBlockLead('successful-save'),
        ensurePeriod(args.success),
      ),
    )
  }
  return prose
}

/**
 * Stat-block clauses for a prose saving throw.
 * The parent places this paragraph around its own rules text.
 */
export function formatSavingThrowClauses(args: {
  abilityLabel: string
  dc: number | undefined
  targets: string
  failure: string
  success?: string
}): string {
  return joinStatBlockProsePlainText(formatSavingThrowClausesProse(args))
}
