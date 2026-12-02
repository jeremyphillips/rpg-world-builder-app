import type { SaveMethodDcSource, SavingThrowEffect } from '../../content/lib/saving-throw/schema'
import type { Ability } from '../../vocab/ability'
import { getAbilityLabel } from '../../vocab/ability'
import { getResolutionOutcomeResultStatBlockLead } from '../../vocab/resolution'
import { formatSaveDcDisplay, saveDcStatBlockLeadFragment } from './format-save-dc-display'
import type { SaveDcContext } from './resolve-save-dc'
import {
  joinStatBlockProsePlainText,
  statBlockOutcomeLead,
  statBlockProseSpacing,
  statBlockSaveLead,
  type StatBlockProse,
  type StatBlockProseSegment,
} from '../prose/stat-block-prose'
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
  const display = formatSaveDcDisplay(dcSource, context)
  return display.kind === 'resolved' ? display.value : undefined
}

function proseSaveDcLeadParts(
  dcSource: SaveMethodDcSource | undefined,
  context: SaveDcContext,
): { dc?: number; dcText?: string } {
  const display = formatSaveDcDisplay(dcSource, context)
  if (display.kind === 'resolved') return { dc: display.value }
  const dcText = saveDcStatBlockLeadFragment(display)
  if (dcText) return { dcText }
  return {}
}

export function formatProseSavingThrowClauses(
  effect: SavingThrowEffect,
  context: SaveDcContext,
): StatBlockProse | undefined {
  const method = effect.method
  if (method.kind !== 'saving-throw' || !method.ability) return undefined
  if (!effect.targets.trim() || !effect.failure.trim()) return undefined
  const { dc, dcText } = proseSaveDcLeadParts(method.dcSource, context)
  return formatSavingThrowClausesProse({
    abilityLabel: getAbilityLabel(method.ability as Ability),
    dc,
    dcText,
    targets: effect.targets,
    failure: effect.failure,
    success: effect.success,
  })
}

/** Structured stat-block saving throw paragraph for presentation. */
export function formatSavingThrowClausesProse(args: {
  abilityLabel: string
  dc: number | undefined
  dcText?: string
  targets: string
  failure: string
  success?: string
}): StatBlockProse {
  const prose: StatBlockProseSegment[] = [
    ...statBlockSaveLead(args.abilityLabel, args.dc, args.targets, args.dcText),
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
  dcText?: string
  targets: string
  failure: string
  success?: string
}): string {
  return joinStatBlockProsePlainText(formatSavingThrowClausesProse(args))
}
