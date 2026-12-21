'use client'

import { cn } from '../../lib/utils'
import {
  SelectionOptionCardHeaderAction,
  type SelectionOptionCardHeaderActionProps,
} from '../selection-option-card/selection-option-card.client'
import { resolveSelectionOptionCardHeaderActionSize } from '../selection-option-card/selection-option-card-anatomy.client'
import type { CardHeaderModel } from './card.types'
import type { GenericCardDensity } from './card.variants'

function resolveCardHeaderActionSize(
  density: GenericCardDensity,
): SelectionOptionCardHeaderActionProps['size'] {
  return resolveSelectionOptionCardHeaderActionSize(density)
}

export function CardHeaderRegionClient({
  header,
  density,
}: {
  header: CardHeaderModel
  density: GenericCardDensity
}) {
  const action = header.action

  return (
    <div className="ui-card__header">
      <div className="ui-card__header-title-row">
        <h3 className={cn('ui-card__title', action && 'min-w-0 flex-1 truncate')}>
          {header.title}
        </h3>
        {action ? (
          <SelectionOptionCardHeaderAction
            label={action.label}
            onClick={action.onClick}
            ariaLabel={action.ariaLabel}
            size={resolveCardHeaderActionSize(density)}
          />
        ) : null}
      </div>
      {header.description ? <p className="ui-card__description">{header.description}</p> : null}
    </div>
  )
}
