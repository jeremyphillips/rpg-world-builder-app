import { isBodyRowAvailable } from '@rpg/contracts'
import type { FieldGroupSummary } from '@rpg/ui/form'

import { resolveVocabularyAvailabilitySummary } from '@/lib/campaign-availability/availability-status-summary.lib'

/** Maps persisted body-row availability to form state (omitted/true → true). */
export function mapBodyRowAvailableToForm(available: boolean | undefined): boolean {
  return available !== false
}

/** Maps form availability to persisted body shape (omit when true). */
export function mapBodyRowAvailableFromForm(available: boolean | undefined): boolean | undefined {
  return available === false ? false : undefined
}

/** Campaign availability disclosure summary for body rows (omitted → Available). */
export function resolveBodyRowAvailabilitySummaryFromForm(
  values: Record<string, unknown>,
): FieldGroupSummary {
  const available = values.available
  return resolveVocabularyAvailabilitySummary(
    isBodyRowAvailable({
      available: typeof available === 'boolean' ? available : undefined,
    }),
  )
}
