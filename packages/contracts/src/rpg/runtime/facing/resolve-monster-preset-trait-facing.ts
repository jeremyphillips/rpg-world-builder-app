import { limitedUseSchema } from '../../primitives/limited-use'
import type { CreatureMovementDefinition } from '../../vocab/movement-mode'
import type { CreatureFormsDraft } from '../../content/creature/profile/forms'
import type { MonsterPresetTraitForFormat } from '../../content/creature/trait-presets/trait-preset-schema'
import { resolveCreatureTraitAssignmentDisplayName } from '../../content/naming/resolve-trait-display-name'
import { resolvedDisplayNameName } from '../../primitives/identity/resolved-display-name'
import { FacingDocument } from './facing-document'
import type { FacingBlock, FacingResolution } from './facing-document'
import type { HeadingNotation } from './heading-notation'
import { parseAuthoringRoll } from '../../primitives/mechanics/parse-authoring-roll'
import { formatMonsterEntryHeading } from '../monster/presentation/format-monster-entry-heading'
import { formatMonsterPresetTrait } from '../monster/presentation/format-monster-preset-trait'
import type { TraitFacingHost } from './trait-facing-host'

const PRESET_TRAIT_DAMAGE_ROLL_DEFINITION_IDS = new Set(['grapple-damage', 'damage-aura'])

function presetTraitDamageRollFacingReady(trait: MonsterPresetTraitForFormat): boolean {
  if (!PRESET_TRAIT_DAMAGE_ROLL_DEFINITION_IDS.has(trait.definitionId)) return true
  if (!('damageRoll' in trait) || trait.damageRoll === undefined) return false
  return parseAuthoringRoll(trait.damageRoll).outcome === 'complete'
}

export type MonsterPresetTraitFacingPresentation = {
  onlyInFormIds?: readonly string[]
  limitedUse?: unknown
  forms?: CreatureFormsDraft
  creatureName?: string
}

function presetTraitHeadingNotations(
  presentation: MonsterPresetTraitFacingPresentation,
  identityName: string,
): readonly HeadingNotation[] {
  const onlyInFormIds = presentation.onlyInFormIds
  const notations: HeadingNotation[] = []
  const limitedUse = limitedUseSchema.safeParse(presentation.limitedUse)
  if (limitedUse.success) {
    notations.push({ kind: 'limited-use', limitedUse: limitedUse.data })
  }
  if (onlyInFormIds?.length) {
    notations.push({
      kind: 'form-qualifier',
      input: {
        onlyInFormIds,
        forms: presentation.forms,
        creatureName: presentation.creatureName ?? '',
      },
    })
  }
  if (notations.length > 0) return notations

  const heading = formatMonsterEntryHeading({
    name: identityName,
    onlyInFormIds,
    forms: presentation.forms,
    creatureName: presentation.creatureName ?? '',
  })
  if (heading.formQualifier) {
    notations.push({
      kind: 'form-qualifier',
      input: {
        onlyInFormIds,
        forms: presentation.forms,
        creatureName: presentation.creatureName ?? '',
      },
    })
  }
  return notations
}

function facingBlocksFromSentence(sentence: string): FacingBlock[] {
  const prose = sentence.trim()
  if (!prose) return []
  return [
    {
      kind: 'rules',
      document: [[{ kind: 'text', value: prose }]],
    },
  ]
}

/** Rules-facing resolution for a monster preset trait row and movement context. */
export function resolveMonsterPresetTraitFacing(input: {
  subject: string
  trait: MonsterPresetTraitForFormat
  movement: CreatureMovementDefinition
  host: TraitFacingHost
  presentation?: MonsterPresetTraitFacingPresentation
}): FacingResolution {
  const saveDcContext = input.host.host === 'monster' ? (input.host.saveDcContext ?? {}) : {}
  if (!presetTraitDamageRollFacingReady(input.trait)) {
    return { status: 'incomplete', reason: { code: 'incomplete-trait' } }
  }
  const formatted = formatMonsterPresetTrait(
    input.subject,
    input.trait,
    input.movement,
    saveDcContext,
  )
  if (!formatted) {
    return { status: 'incomplete', reason: { code: 'incomplete-trait' } }
  }
  const identity = resolveCreatureTraitAssignmentDisplayName(input.trait)
  const blocks = facingBlocksFromSentence(formatted.sentence)
  if (blocks.length === 0) {
    return { status: 'incomplete', reason: { code: 'incomplete-trait' } }
  }
  const notations = presetTraitHeadingNotations(
    input.presentation ?? {},
    resolvedDisplayNameName(identity),
  )
  return {
    status: 'ready',
    document: FacingDocument.create(identity, notations, blocks),
  }
}
