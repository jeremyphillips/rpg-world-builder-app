import { contextualCountSchema } from '../../primitives/contextual-count'
import type { LimitedUse } from '../../primitives/limited-use'
import { formatLimitedUseNotation } from '../../primitives/limited-use'
import { LAIR_TERM } from '../../vocab/mechanics/lair'
import type { CreatureFormsDraft } from '../../content/creature/profile/forms'
import { legendaryResistanceLimitedUse } from '../../content/creature/traits/legendary-resistance-limited-use'
import {
  formatMonsterEntryHeading,
  type ResolveMonsterEntryHeadingInput,
} from '../monster/presentation/format-monster-entry-heading'

export type HeadingNotation =
  | { kind: 'limited-use'; limitedUse: LimitedUse }
  | { kind: 'form-qualifier'; input: Omit<ResolveMonsterEntryHeadingInput, 'name'> }
  | { kind: 'contextual-count'; path: 'uses'; context: 'lair'; uses: unknown; lairEnabled: boolean }

function formatLegendaryResistanceDayPart(uses: number): string {
  return formatLimitedUseNotation(
    legendaryResistanceLimitedUse({ uses: { normal: uses } }, { inLair: false }),
    'stat-block',
  )
}

function interpretContextualCount(
  descriptor: Extract<HeadingNotation, { kind: 'contextual-count' }>,
): string | undefined {
  const parsed = contextualCountSchema.safeParse(descriptor.uses)
  if (!parsed.success) return undefined
  const uses = parsed.data
  const normal = formatLegendaryResistanceDayPart(uses.normal)
  if (!descriptor.lairEnabled || uses.inLair === undefined) {
    return normal
  }
  const inLair = formatLegendaryResistanceDayPart(uses.inLair)
  return `${normal}, or ${inLair} in ${LAIR_TERM.label}`
}

function interpretFormQualifier(
  descriptor: Extract<HeadingNotation, { kind: 'form-qualifier' }>,
  identityName: string,
): string | undefined {
  const resolved = formatMonsterEntryHeading({
    name: identityName,
    ...descriptor.input,
  })
  return resolved.formQualifier?.trim() || undefined
}

/** Turns closed heading descriptors into notation fragments (not full headings). */
export function interpretHeadingNotations(
  identityName: string,
  descriptors: readonly HeadingNotation[],
): readonly string[] {
  const parts: string[] = []
  for (const descriptor of descriptors) {
    switch (descriptor.kind) {
      case 'limited-use': {
        const notation = formatLimitedUseNotation(descriptor.limitedUse, 'stat-block')
        if (notation) parts.push(notation)
        break
      }
      case 'form-qualifier': {
        const qualifier = interpretFormQualifier(descriptor, identityName)
        if (qualifier) parts.push(qualifier)
        break
      }
      case 'contextual-count': {
        if (descriptor.path !== 'uses' || descriptor.context !== 'lair') break
        const notation = interpretContextualCount(descriptor)
        if (notation) parts.push(notation)
        break
      }
      default: {
        const _exhaustive: never = descriptor
        return _exhaustive
      }
    }
  }
  return parts
}

export type TraitHeadingContext =
  | { surface: 'species' }
  | {
      surface: 'monster'
      lairEnabled: boolean
      subject: string
      forms?: CreatureFormsDraft
      creatureName: string
      onlyInFormIds?: readonly string[]
    }
