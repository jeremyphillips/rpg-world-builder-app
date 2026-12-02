import {
  resolveAbilityReference,
  type SpellcastingProfileIndex,
} from '../../content/lib/ability-reference'
import {
  saveMethodDcSourceSchema,
  type SaveMethodDcSource,
} from '../../content/lib/saving-throw/schema'
import {
  spellcastingProfileIndex,
  type SpellCastingSections,
} from '../../content/monster/spell-casting-source'
import type { Ability } from '../../vocab/ability'
import { getAbilityCompactLabel } from '../../vocab/ability'
import { getTermCompactLabel } from '../../vocab/types'
import { PROFICIENCY_BONUS_TERM } from '../../vocab/mechanics/proficiency-bonus'
import type { AbilityPreviewMissing } from './resolve-ability-preview'
import { resolveSaveDc, type SaveDcContext } from './resolve-save-dc'

export type SaveDcDisplay =
  | { kind: 'resolved'; text: string; value: number }
  | {
      kind: 'symbolic'
      text: string
      missing: AbilityPreviewMissing | 'spellcasting-reference'
    }
  | { kind: 'unavailable'; reason: 'invalid-config' }

const PB_LABEL = getTermCompactLabel(PROFICIENCY_BONUS_TERM)

function profileIndex(context: SaveDcContext): SpellcastingProfileIndex | undefined {
  if (context.profileIndex) return context.profileIndex
  if (context.spellcastingSections) return spellcastingProfileIndex(context.spellcastingSections)
  return undefined
}

function governingAbilityFromSource(
  dcSource: Extract<SaveMethodDcSource, { kind: 'ability' }>,
  context: SaveDcContext,
): Ability | undefined {
  const reference = dcSource.reference
  if (reference.kind === 'ability') return reference.ability
  const index = profileIndex(context)
  if (!index) return undefined
  return resolveAbilityReference(reference, index)
}

function joinSymbolicParts(parts: readonly string[]): string {
  return parts.filter((part) => part.length > 0).join(' + ')
}

function symbolicAbilitySaveDcFormula(input: {
  ability?: Ability
  proficient: boolean | undefined
}): string {
  const parts: string[] = ['8']
  if (input.ability) {
    parts.push(`${getAbilityCompactLabel(input.ability)} mod`)
  }
  if (input.proficient === true) {
    parts.push(PB_LABEL)
  } else if (input.proficient === undefined) {
    parts.push(PB_LABEL)
  }
  return joinSymbolicParts(parts)
}

function symbolicCasterSaveDcFormula(): string {
  return joinSymbolicParts(['8', 'spellcasting mod', PB_LABEL])
}

function symbolicSpellcastingReferenceFormula(): string {
  return joinSymbolicParts(['8', 'spellcasting mod', PB_LABEL])
}

function unavailable(): SaveDcDisplay {
  return { kind: 'unavailable', reason: 'invalid-config' }
}

/** Authoring and facing display for a save DC from canonical `method.dcSource`. */
export function formatSaveDcDisplay(
  dcSource: SaveMethodDcSource | undefined,
  context: SaveDcContext,
): SaveDcDisplay {
  if (!dcSource) return unavailable()

  const parsed = saveMethodDcSourceSchema.safeParse(dcSource)
  if (!parsed.success) return unavailable()

  const resolved = resolveSaveDc(parsed.data, context)
  if (!resolved) return unavailable()

  if (resolved.status === 'resolved') {
    const value = resolved.value
    return { kind: 'resolved', text: `DC ${value}`, value }
  }

  const missing = resolved.missing

  if (parsed.data.kind === 'fixed') {
    return unavailable()
  }

  if (parsed.data.kind === 'caster') {
    return {
      kind: 'symbolic',
      text: `DC ${symbolicCasterSaveDcFormula()}`,
      missing,
    }
  }

  const ability = governingAbilityFromSource(parsed.data, context)
  if (!ability && missing === 'spellcasting-reference') {
    return {
      kind: 'symbolic',
      text: `DC ${symbolicSpellcastingReferenceFormula()}`,
      missing,
    }
  }

  if (!ability) {
    return unavailable()
  }

  return {
    kind: 'symbolic',
    text: `DC ${symbolicAbilitySaveDcFormula({
      ability,
      proficient: parsed.data.proficient,
    })}`,
    missing,
  }
}

/** Stat-block lead fragment (value or formula) from a save DC display. */
export function saveDcStatBlockLeadFragment(
  display: SaveDcDisplay | undefined,
): string | undefined {
  if (!display || display.kind === 'unavailable') return undefined
  if (display.kind === 'resolved') return String(display.value)
  return display.text.replace(/^DC\s+/i, '')
}
