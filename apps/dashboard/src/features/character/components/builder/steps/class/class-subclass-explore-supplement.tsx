import { characterBuilderStepSelectionMessages, formatFieldMessage } from '@rpg/contracts'
import { Button, Text } from '@rpg/ui'

const EXPLORE_LABEL = formatFieldMessage(characterBuilderStepSelectionMessages.exploreSubclasses())

export function ClassSubclassExploreSupplement({
  unlockLevel,
  onExplore,
}: {
  unlockLevel: number
  onExplore: () => void
}) {
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
      <Text variant="supporting">
        {formatFieldMessage(
          characterBuilderStepSelectionMessages.subclassAvailableAtLevel({ level: unlockLevel }),
        )}
      </Text>
      <Button type="button" variant="outline" size="sm" onClick={onExplore}>
        {EXPLORE_LABEL}
      </Button>
    </div>
  )
}
