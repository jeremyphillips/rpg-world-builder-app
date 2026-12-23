import { characterBuilderStepSelectionMessages, formatFieldMessage } from '@rpg/contracts'
import { Button } from '@rpg/ui'

import { DetailOverflowMenu, EntityCard } from '@/features/content'

import type { BuilderCatalogSelectionOptionModel } from './builder-catalog-selection.types'
import { DETAILS_LABEL, formatDetailsForName } from './catalog-selection-copy.lib'

export function CommittedEntityRow({
  option,
  changeLabel,
  removeLabel,
  removeOverflowLabel,
  showChange,
  showRemoveDirect,
  showRemoveOverflow,
  onDetails,
  onChange,
  onRemove,
}: {
  option: BuilderCatalogSelectionOptionModel
  changeLabel: string
  removeLabel: string
  removeOverflowLabel: string
  showChange: boolean
  showRemoveDirect: boolean
  showRemoveOverflow: boolean
  onDetails: () => void
  onChange: () => void
  onRemove: () => void
}) {
  const overflowActions = showRemoveOverflow
    ? [
        {
          id: 'remove',
          label: removeOverflowLabel,
          onSelect: onRemove,
        },
      ]
    : []

  const overflowMenu =
    showRemoveOverflow && overflowActions.length > 0 ? (
      <DetailOverflowMenu
        triggerLabel={formatFieldMessage(
          characterBuilderStepSelectionMessages.moreActionsFor({
            name: String(option.entity.heading),
          }),
        )}
        triggerSize="icon-xs"
        actions={overflowActions}
      />
    ) : null

  const trailing = (() => {
    if (showChange) {
      return {
        kind: 'action' as const,
        label: changeLabel,
        onClick: onChange,
        ariaLabel: `${changeLabel} for ${option.entity.heading}`,
        variant: 'outline' as const,
        utility: overflowMenu ?? undefined,
      }
    }
    if (showRemoveDirect) {
      return {
        kind: 'action' as const,
        label: removeLabel,
        onClick: onRemove,
        ariaLabel: `${removeLabel} ${option.entity.heading}`,
        variant: 'outline' as const,
      }
    }
    if (showRemoveOverflow && overflowMenu) {
      return {
        kind: 'utility' as const,
        content: overflowMenu,
      }
    }
    return undefined
  })()

  return (
    <div className="dash-builder-committed-entity-row min-w-0">
      <EntityCard
        entity={{
          ...option.entity,
          media: option.leadMedia,
        }}
        density="compact"
        headingInline={
          <Button
            type="button"
            variant="ghost"
            size="sm"
            aria-label={formatDetailsForName(String(option.entity.heading))}
            onClick={onDetails}
          >
            {DETAILS_LABEL}
          </Button>
        }
        trailing={trailing}
      />
    </div>
  )
}
