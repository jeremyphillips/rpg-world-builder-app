import { useMemo } from 'react'

import {
  characterBuilderLevelMessages,
  formatFieldMessage,
  resolveCharacterLevelConstraints,
  type CharacterBuildContext,
  type CharacterBuilderDraft,
} from '@rpg/contracts'
import { Badge, InfoTooltip, SelectField, Text } from '@rpg/ui'

import {
  buildBuilderLevelSelectOptions,
  resolveBuilderLevelHelperText,
} from '../../../../lib/builder/builder-level-control.lib'

export type CharacterBuilderLevelControlProps = {
  context: CharacterBuildContext
  draft: CharacterBuilderDraft
  /** When a level graph proposal is awaiting confirmation in the shell. */
  pendingLevel?: number | null
  onLevelGraphChange: (level: number) => void
}

export function CharacterBuilderLevelControl({
  context,
  draft,
  pendingLevel = null,
  onLevelGraphChange,
}: CharacterBuilderLevelControlProps) {
  const constraints = useMemo(
    () =>
      resolveCharacterLevelConstraints({
        characterKind: context.characterKind,
        rulesScope: context.rulesScope,
        characterCreationRules: context.characterCreationRules,
      }),
    [context],
  )
  const helperText = useMemo(() => resolveBuilderLevelHelperText(constraints), [constraints])
  const levelOptions = useMemo(() => buildBuilderLevelSelectOptions(constraints), [constraints])

  const displayLevel = pendingLevel ?? draft.class.level

  const handleLevelChange = (value: string) => {
    const level = Number(value)
    if (!Number.isFinite(level) || level === draft.class.level) {
      return
    }

    onLevelGraphChange(level)
  }

  if (constraints.mode === 'fixed') {
    return (
      <div className="flex shrink-0 items-center gap-2">
        <Text as="span" variant="supporting">
          {formatFieldMessage(characterBuilderLevelMessages.fieldLabel())}
        </Text>
        <Badge appearance="soft" tone="neutral">
          {constraints.fixedLevel ?? draft.class.level}
        </Badge>
        <InfoTooltip
          aria-label={`About ${formatFieldMessage(characterBuilderLevelMessages.fieldLabel())}`}
        >
          {helperText}
        </InfoTooltip>
      </div>
    )
  }

  return (
    <div className="w-fit shrink-0">
      <SelectField
        id="character-builder-level"
        label={formatFieldMessage(characterBuilderLevelMessages.fieldLabel())}
        info={helperText}
        options={levelOptions}
        value={String(displayLevel)}
        onValueChange={handleLevelChange}
        width="auto"
        size="sm"
        digits={2}
        labelPosition="inline"
      />
    </div>
  )
}
