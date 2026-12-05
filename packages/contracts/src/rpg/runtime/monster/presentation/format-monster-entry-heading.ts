import type { HeadingNotation } from '../../facing/heading-notation'
import { limitedUseSchema } from '../../../primitives/limited-use/schema'
import { formatMonsterQualifiedHeading } from './spell-entry-presentation'

import type { CreatureFormsDraft } from '../../../content/creature/profile/forms'
import { monsterFormLabelById } from '../../creature/forms/form-labels'
import { formatMonsterFormQualifier } from './format-monster-form-qualifier'

import { CREATURE_UNTITLED_FORM_LABEL } from '../../../content/creature/profile/forms'

export const MONSTER_UNTITLED_FORM_LABEL = CREATURE_UNTITLED_FORM_LABEL

export function formatMonsterMissingFormLabel(id: string): string {
  return `Missing form (${id})`
}

export type ResolvedMonsterEntryHeading = {
  name: string
  formQualifier?: string
}

export type ResolveMonsterEntryHeadingInput = {
  /** Base name from the action or trait name authority. Not persisted. */
  name: string
  onlyInFormIds?: readonly string[]
  forms?: CreatureFormsDraft
  creatureName: string
}

/** Semantic heading for one monster action or trait. Formatting stays with `formatMonsterQualifiedHeading`. */
export function formatMonsterEntryHeading(
  input: ResolveMonsterEntryHeadingInput,
): ResolvedMonsterEntryHeading {
  const name = input.name.trim()
  const ids = input.onlyInFormIds?.filter((id) => id.trim())
  if (!ids || ids.length === 0) return { name }

  const known = input.forms ? monsterFormLabelById(input.forms, input.creatureName) : new Map()
  const formQualifier = formatMonsterFormQualifier(
    ids.map((id) => known.get(id) ?? formatMonsterMissingFormLabel(id)),
  )
  return formQualifier ? { name, formQualifier } : { name }
}

function headingSource(row: unknown): {
  limitedUse: unknown
  onlyInFormIds: readonly string[] | undefined
} {
  if (!row || typeof row !== 'object') return { limitedUse: undefined, onlyInFormIds: undefined }
  const source = row as { limitedUse?: unknown; onlyInFormIds?: unknown }
  const ids = Array.isArray(source.onlyInFormIds)
    ? source.onlyInFormIds.filter((id): id is string => typeof id === 'string')
    : undefined
  return { limitedUse: source.limitedUse, onlyInFormIds: ids }
}

export function monsterEntryHeadingNotations(
  monster: { name: string; forms?: CreatureFormsDraft },
  row: unknown,
): HeadingNotation[] {
  const { limitedUse, onlyInFormIds } = headingSource(row)
  const parsed = limitedUseSchema.safeParse(limitedUse)
  const notations: HeadingNotation[] = []
  if (parsed.success) notations.push({ kind: 'limited-use', limitedUse: parsed.data })
  if (onlyInFormIds?.length) {
    notations.push({
      kind: 'form-qualifier',
      input: { onlyInFormIds, forms: monster.forms, creatureName: monster.name },
    })
  }
  return notations
}

/** Stat-block heading qualifiers shared by detail view models and rules previews. */
export function applyMonsterEntryHeadingQualifiers(
  monster: { name: string; forms?: CreatureFormsDraft },
  name: string,
  row: unknown,
): string {
  const source = headingSource(row)
  const parsed = limitedUseSchema.safeParse(source.limitedUse)
  const heading = formatMonsterEntryHeading({
    name,
    onlyInFormIds: source.onlyInFormIds,
    forms: monster.forms,
    creatureName: monster.name,
  })
  return formatMonsterQualifiedHeading(heading.name, {
    limitedUse: parsed.success ? parsed.data : undefined,
    formQualifier: heading.formQualifier,
  })
}
