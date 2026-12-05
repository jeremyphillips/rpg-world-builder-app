import type { CharacterBuilderDraft } from './draft'

/**
 * Merges only runtime-allowlisted draft fields. Graph-owned keys (`class`, `species`,
 * `choiceSelections`, `equipment`) are ignored even when present on the patch object.
 */
export function applyBuilderFieldPatch(
  draft: CharacterBuilderDraft,
  patch: Partial<CharacterBuilderDraft>,
): CharacterBuilderDraft {
  let next = draft

  if (patch.identity !== undefined) {
    next = { ...next, identity: { ...next.identity, ...patch.identity } }
  }
  if (patch.abilities !== undefined) {
    next = { ...next, abilities: { ...next.abilities, ...patch.abilities } }
  }
  if (patch.relationshipEdges !== undefined) {
    next = { ...next, relationshipEdges: patch.relationshipEdges }
  }
  if (patch.npcTemplateId !== undefined) {
    next = { ...next, npcTemplateId: patch.npcTemplateId }
  }
  if (patch.currentStepId !== undefined) {
    next = { ...next, currentStepId: patch.currentStepId }
  }
  if (patch.touchedStepIds !== undefined) {
    next = { ...next, touchedStepIds: patch.touchedStepIds }
  }

  return next
}
