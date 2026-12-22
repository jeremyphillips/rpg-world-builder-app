import { Button, Heading } from '@rpg/ui'

import { EntityCard } from '@/features/content'

import type {
  BuilderCatalogSelectionConfig,
  BuilderCatalogSelectionOptionModel,
} from './builder-catalog-selection.types'
import { CatalogOptionGrid } from './catalog-option-grid'
import { CANCEL_LABEL, formatDetailsForName, DETAILS_LABEL } from './catalog-selection-copy.lib'

export function ParentCompareSection({
  committedParent,
  parentComparisonSubtitle,
  parentCopy,
  parentOptions,
  committedParentId,
  onCancel,
  onDetails,
  onSelect,
}: {
  committedParent: BuilderCatalogSelectionOptionModel
  parentComparisonSubtitle?: string
  parentCopy: BuilderCatalogSelectionConfig['parentCopy']
  parentOptions: BuilderCatalogSelectionOptionModel[]
  committedParentId?: string
  onCancel: () => void
  onDetails: (id: string) => void
  onSelect: (id: string) => void
}) {
  return (
    <>
      <CompareHeader
        id="builder-parent-compare-heading"
        title={parentCopy.parentComparisonHeading}
      />
      <EntityCard
        entity={{
          heading: committedParent.entity.heading,
          description: parentComparisonSubtitle,
          media: committedParent.leadMedia,
        }}
        density="compact"
        headingInline={
          <Button
            type="button"
            variant="ghost"
            size="sm"
            aria-label={formatDetailsForName(String(committedParent.entity.heading))}
            onClick={() => onDetails(committedParent.id)}
          >
            {DETAILS_LABEL}
          </Button>
        }
        trailing={{
          kind: 'action',
          label: CANCEL_LABEL,
          onClick: onCancel,
          variant: 'outline',
        }}
      />
      <Heading variant="subsection" as="h3">
        {parentCopy.comparisonListHeading}
      </Heading>
      <CatalogOptionGrid
        options={parentOptions}
        committedId={committedParentId}
        comparison
        onDetails={onDetails}
        onSelect={onSelect}
      />
    </>
  )
}

export function CompareHeader({ id, title }: { id: string; title: string }) {
  return (
    <Heading variant="subsection" as="h3" id={id}>
      {title}
    </Heading>
  )
}
