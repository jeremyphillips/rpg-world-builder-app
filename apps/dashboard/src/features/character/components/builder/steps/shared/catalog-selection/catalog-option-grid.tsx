import { cn } from '@rpg/ui'

import { CatalogCard } from '@/features/content'

import type { BuilderCatalogSelectionOptionModel } from './builder-catalog-selection.types'
import {
  DETAILS_LABEL,
  formatDetailsForName,
  formatSelectForName,
  SELECTED_STATUS,
  SELECT_LABEL,
} from './catalog-selection-copy.lib'

export function CatalogOptionGrid({
  options,
  committedId,
  comparison,
  onDetails,
  onSelect,
}: {
  options: readonly BuilderCatalogSelectionOptionModel[]
  committedId?: string
  comparison: boolean
  onDetails: (id: string) => void
  onSelect: (id: string) => void
}) {
  return (
    <ul
      className={cn(
        'grid list-none gap-4 p-0',
        options.length > 2 ? 'md:grid-cols-3' : 'sm:grid-cols-2',
      )}
    >
      {options.map((option) => {
        const isCurrent = comparison && committedId === option.id
        return (
          <li key={option.id}>
            <CatalogCard
              layout="stacked"
              entity={option.entity}
              leadMedia={option.leadMedia}
              detailsAction={{
                label: DETAILS_LABEL,
                ariaLabel: formatDetailsForName(String(option.entity.heading)),
                onClick: () => onDetails(option.id),
              }}
              {...(isCurrent
                ? {
                    currentStatus: {
                      kind: 'badge' as const,
                      label: SELECTED_STATUS,
                      leadingIcon: 'check' as const,
                    },
                  }
                : {
                    selectAction: {
                      label: SELECT_LABEL,
                      ariaLabel: formatSelectForName(String(option.entity.heading)),
                      onClick: () => onSelect(option.id),
                    },
                  })}
            />
          </li>
        )
      })}
    </ul>
  )
}
