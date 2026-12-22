import {
  applyBuilderGraphChange,
  characterBuilderLevelMessages,
  formatFieldMessage,
  type BuilderGraphProposal,
  type BuilderLevelConstraints,
  type CharacterBuildContext,
  type CharacterBuilderDraft,
} from '@rpg/contracts'
import type { SelectFieldOption } from '@rpg/ui'

export function buildBuilderLevelSelectOptions(
  constraints: BuilderLevelConstraints,
): SelectFieldOption[] {
  const options: SelectFieldOption[] = []

  for (let level = constraints.minLevel; level <= constraints.maxLevel; level++) {
    const disabled = constraints.allowedLevels ? !constraints.allowedLevels.includes(level) : false

    options.push({
      value: String(level),
      label: String(level),
      disabled,
    })
  }

  return options
}

export function resolveBuilderLevelHelperText(constraints: BuilderLevelConstraints): string {
  if (constraints.mode === 'fixed' && constraints.fixedLevel !== undefined) {
    return formatFieldMessage(
      characterBuilderLevelMessages.fixedHelper({ startingLevel: constraints.fixedLevel }),
    )
  }

  return formatFieldMessage(
    characterBuilderLevelMessages.selectableHelper({ maxLevel: constraints.maxLevel }),
  )
}

export type BuilderLevelChangeEvaluation =
  | { kind: 'unchanged' }
  | { kind: 'resolution_unavailable' }
  | { kind: 'reconciliation_failed' }
  | { kind: 'apply'; nextDraft: CharacterBuilderDraft }
  | {
      kind: 'confirm'
      level: number
      proposal: BuilderGraphProposal
    }

export function evaluateBuilderLevelChange(
  draft: CharacterBuilderDraft,
  level: number,
  context: CharacterBuildContext,
): BuilderLevelChangeEvaluation {
  if (level === draft.class.level) {
    return { kind: 'unchanged' }
  }

  const result = applyBuilderGraphChange(draft, context, { type: 'setLevel', level })

  if (result.status === 'resolution_unavailable') {
    return { kind: 'resolution_unavailable' }
  }
  if (result.status === 'reconciliation_failed') {
    return { kind: 'reconciliation_failed' }
  }

  if (result.status === 'committed') {
    return { kind: 'apply', nextDraft: result.draft }
  }

  return {
    kind: 'confirm',
    level,
    proposal: result.proposal,
  }
}
