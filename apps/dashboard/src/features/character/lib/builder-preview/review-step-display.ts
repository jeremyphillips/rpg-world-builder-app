import {
  getAbilityGenerationMethodDisplayName,
  getAlignmentLabel,
  validateCharacterBuild,
  type CharacterBuildContext,
  type CharacterBuilderDraft,
  type CharacterBuildResolution,
} from '@rpg/contracts'
import type { CharacterBuildValidationIssue } from '@rpg/contracts/rpg/character-builder'

import { getBuilderChromeCopyForContext } from '../builder/builder-chrome-copy'

export function resolveReviewReadyMessage(
  draft: CharacterBuilderDraft,
  context: CharacterBuildContext,
  displayIssues: readonly CharacterBuildValidationIssue[],
  resolution: CharacterBuildResolution,
): string | null {
  const chrome = getBuilderChromeCopyForContext(context)

  if (displayIssues.length > 0) return null

  const validation = validateCharacterBuild(draft, context, 'finalSubmit', { resolution })

  return validation.ok ? chrome.reviewReadyMessage : chrome.reviewBlockedMessage
}

export function formatAbilityMethodLabel(
  method: CharacterBuilderDraft['abilities']['method'],
): string {
  return getAbilityGenerationMethodDisplayName(method)
}

export function resolveCatalogEntryName(
  entries: ReadonlyArray<{ id: string; name: string }>,
  entryId: string | undefined,
): string {
  return entries.find((entry) => entry.id === entryId)?.name ?? 'Not selected'
}

export function formatReviewAlignment(
  alignment: CharacterBuilderDraft['identity']['alignment'],
): string {
  return alignment ? getAlignmentLabel(alignment) : 'Not set'
}
