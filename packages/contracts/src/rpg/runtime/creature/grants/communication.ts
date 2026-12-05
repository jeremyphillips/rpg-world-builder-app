import { formatTelepathyRange } from '../../../content/creature/profile/communication'
import type { CreatureLanguageProficiencyEntry } from '../../../content/creature/proficiencies/proficiencies'
import { getTermSentenceForm, vocabularyTermLabel } from '../../../vocab/types'
import { EXPERIENCE_POINTS_TERM } from '../../../vocab/mechanics/experience-points'
import { PASSIVE_PERCEPTION_TERM } from '../../../vocab/mechanics/passive-perception'
import { PROFICIENCY_BONUS_TERM } from '../../../vocab/mechanics/proficiency-bonus'
import { TELEPATHY_TERM } from '../../../vocab/mechanics/telepathy'
import { getTermCompactLabel } from '../../../vocab/types'
import { formatGroupedNumber } from '../../../primitives/number-format'
import { formatSignedModifier } from '../combat/weapon-attack'

export { formatTelepathyRange } from '../../../content/creature/profile/communication'

export function formatExperiencePoints(value: number): string {
  return `${getTermCompactLabel(EXPERIENCE_POINTS_TERM)} ${formatGroupedNumber(value)}`
}

export function formatProficiencyBonus(value: number): string {
  return `${getTermCompactLabel(PROFICIENCY_BONUS_TERM)} ${formatSignedModifier(value)}`
}

/** Stat-block passive Perception phrase (`Passive Perception 12`). */
export function formatPassivePerceptionStatPhrase(value: number): string {
  return `${vocabularyTermLabel(PASSIVE_PERCEPTION_TERM)} ${value}`
}

export type FormatCreatureCommunicationOptions = {
  formatLanguageLabel: (languageId: string) => string
}

export type FormatCreatureCommunicationInput = {
  languages: readonly CreatureLanguageProficiencyEntry[]
  telepathy?: number
  additionalLanguageCount?: number
  /** Appended after spoken languages, e.g. "(can't speak in bear form)". */
  speechQualifier?: string
}

/**
 * Composes the Languages line for creature stat blocks: spoken languages,
 * understands-only clauses, and telepathy. Returns undefined when empty.
 */
export function formatCreatureCommunication(
  input: FormatCreatureCommunicationInput,
  options: FormatCreatureCommunicationOptions,
): string | undefined {
  const { languages, telepathy, additionalLanguageCount } = input

  if (languages.length === 0 && telepathy == null) {
    return undefined
  }

  const speaking = languages.filter((entry) => entry.speaks !== false)
  const understandsOnly = languages.filter((entry) => entry.speaks === false)

  const parts: string[] = []
  if (speaking.length > 0) {
    const names = speaking.map((entry) => options.formatLanguageLabel(entry.language)).join(', ')
    const extra =
      additionalLanguageCount === 1
        ? ' plus one other language'
        : additionalLanguageCount && additionalLanguageCount > 1
          ? ` plus ${additionalLanguageCount} other languages`
          : ''
    const qualifier = input.speechQualifier?.trim()
    parts.push(`${names}${extra}${qualifier ? ` ${qualifier}` : ''}`)
  }
  if (understandsOnly.length > 0) {
    const labels = understandsOnly
      .map((entry) => options.formatLanguageLabel(entry.language))
      .join(', ')
    parts.push(`understands ${labels} but can't speak`)
  }
  if (telepathy != null) {
    const telepathyWord = getTermSentenceForm(TELEPATHY_TERM, 1)
    parts.push(`${telepathyWord} ${formatTelepathyRange(telepathy)}`)
  }
  return parts.join('; ')
}
