import type { RefObject, ReactNode } from 'react'

import { Alert, Button, Text } from '@rpg/ui'

import { EntityCard } from '@/features/content'

import type {
  BuilderCatalogSelectionChildState,
  BuilderCatalogSelectionOptionModel,
} from './builder-catalog-selection.types'
import { CatalogOptionGrid } from './catalog-option-grid'
import { CommittedEntityRow } from './committed-entity-row'
import { CompareHeader } from './parent-compare-section'
import {
  CANCEL_LABEL,
  formatDetailsForName,
  DETAILS_LABEL,
  RETRY_LABEL,
} from './catalog-selection-copy.lib'

function ChildRegionHeading({
  heading,
  headingRef,
}: {
  heading: string
  headingRef: RefObject<HTMLHeadingElement | null>
}) {
  return (
    <Text
      as="h3"
      id="builder-child-heading"
      ref={headingRef}
      tabIndex={-1}
      variant="body"
      className="font-body-emphasis"
    >
      {heading}
    </Text>
  )
}

export function ChildRegion({
  child,
  childComparing,
  committedChild,
  childHeadingRef,
  onEnterCompare,
  onExitCompare,
  onDetails,
  onSelect,
  onRemove,
}: {
  child: Extract<BuilderCatalogSelectionChildState, { kind: 'region' }>
  childComparing: boolean
  committedChild?: BuilderCatalogSelectionOptionModel
  childHeadingRef: RefObject<HTMLHeadingElement | null>
  onEnterCompare: () => void
  onExitCompare: () => void
  onDetails: (id: string) => void
  onSelect: (id: string) => void
  onRemove: () => void
}) {
  const { copy, options, committedOptionId, invalidCommittedChild, loadFailure, supplement } = child
  const alternateCount = options.filter((row) => row.id !== committedOptionId).length
  const showInvalidRepair = invalidCommittedChild != null && !committedChild

  if (loadFailure) {
    return (
      <section className="space-y-3" aria-labelledby="builder-child-heading">
        <ChildRegionHeading heading={copy.heading} headingRef={childHeadingRef} />
        <Alert
          variant="warning"
          title={loadFailure.message}
          actions={
            loadFailure.onRetry ? (
              <Button type="button" variant="outline" size="sm" onClick={loadFailure.onRetry}>
                {RETRY_LABEL}
              </Button>
            ) : undefined
          }
        />
        {committedChild ? (
          <CommittedEntityRow
            option={committedChild}
            changeLabel={copy.changeLabel}
            removeLabel={copy.removeLabel}
            removeOverflowLabel={copy.removeOverflowLabel}
            showChange={false}
            showRemoveDirect
            showRemoveOverflow={false}
            onDetails={() => onDetails(committedChild.id)}
            onChange={() => {}}
            onRemove={onRemove}
          />
        ) : showInvalidRepair ? (
          <InvalidCommittedChildRepair
            copy={copy}
            invalidCommittedChild={invalidCommittedChild}
            onRemove={onRemove}
          />
        ) : null}
      </section>
    )
  }

  if (options.length === 0 && !committedChild && !showInvalidRepair) {
    return supplement ? (
      <ChildSupplementSection
        supplement={supplement}
        heading={copy.heading}
        headingRef={childHeadingRef}
      />
    ) : null
  }

  if (showInvalidRepair && !committedChild && options.length === 0 && !loadFailure) {
    return (
      <section className="space-y-3" aria-labelledby="builder-child-heading">
        <ChildRegionHeading heading={copy.heading} headingRef={childHeadingRef} />
        {supplement}
        <InvalidCommittedChildRepair
          copy={copy}
          invalidCommittedChild={invalidCommittedChild}
          onRemove={onRemove}
        />
      </section>
    )
  }

  if (committedChild && !childComparing) {
    return (
      <section className="space-y-3" aria-labelledby="builder-child-heading">
        <ChildRegionHeading heading={copy.heading} headingRef={childHeadingRef} />
        {supplement}
        <CommittedEntityRow
          option={committedChild}
          changeLabel={copy.changeLabel}
          removeLabel={copy.removeLabel}
          removeOverflowLabel={copy.removeOverflowLabel}
          showChange={alternateCount > 0}
          showRemoveDirect={alternateCount === 0}
          showRemoveOverflow={alternateCount > 0}
          onDetails={() => onDetails(committedChild.id)}
          onChange={onEnterCompare}
          onRemove={onRemove}
        />
      </section>
    )
  }

  if (showInvalidRepair && !committedChild) {
    return (
      <section className="space-y-3" aria-labelledby="builder-child-heading">
        <ChildRegionHeading heading={copy.heading} headingRef={childHeadingRef} />
        {supplement}
        <InvalidCommittedChildRepair
          copy={copy}
          invalidCommittedChild={invalidCommittedChild}
          onRemove={onRemove}
        />
        {options.length > 0 ? (
          <CatalogOptionGrid
            options={options}
            comparison={false}
            onDetails={onDetails}
            onSelect={onSelect}
          />
        ) : null}
      </section>
    )
  }

  if (!committedChild && options.length > 0) {
    return (
      <section className="space-y-3" aria-labelledby="builder-child-heading">
        <ChildRegionHeading heading={copy.heading} headingRef={childHeadingRef} />
        {supplement}
        <CatalogOptionGrid
          options={options}
          comparison={false}
          onDetails={onDetails}
          onSelect={onSelect}
        />
      </section>
    )
  }

  if (childComparing && committedChild) {
    return (
      <section className="space-y-4" aria-labelledby="builder-child-compare-heading">
        <CompareHeader id="builder-child-compare-heading" title={copy.comparisonHeading} />
        <EntityCard
          entity={committedChild.entity}
          density="compact"
          headingInline={
            <Button
              type="button"
              variant="ghost"
              size="sm"
              aria-label={formatDetailsForName(String(committedChild.entity.heading))}
              onClick={() => onDetails(committedChild.id)}
            >
              {DETAILS_LABEL}
            </Button>
          }
          trailing={{
            kind: 'action',
            label: CANCEL_LABEL,
            onClick: onExitCompare,
            variant: 'outline',
          }}
        />
        <CatalogOptionGrid
          options={options}
          committedId={committedOptionId}
          comparison
          onDetails={onDetails}
          onSelect={onSelect}
        />
      </section>
    )
  }

  return supplement ? (
    <ChildSupplementSection
      supplement={supplement}
      heading={copy.heading}
      headingRef={childHeadingRef}
    />
  ) : null
}

function InvalidCommittedChildRepair({
  copy,
  invalidCommittedChild,
  onRemove,
}: {
  copy: Extract<BuilderCatalogSelectionChildState, { kind: 'region' }>['copy']
  invalidCommittedChild: NonNullable<
    Extract<BuilderCatalogSelectionChildState, { kind: 'region' }>['invalidCommittedChild']
  >
  onRemove: () => void
}) {
  return (
    <div className="space-y-3">
      <Alert
        variant="warning"
        title={invalidCommittedChild.title}
        description={invalidCommittedChild.description}
      />
      <Button type="button" variant="outline" onClick={onRemove}>
        {copy.removeLabel}
      </Button>
    </div>
  )
}

function ChildSupplementSection({
  supplement,
  heading,
  headingRef,
}: {
  supplement: ReactNode
  heading: string
  headingRef: RefObject<HTMLHeadingElement | null>
}) {
  return (
    <section className="space-y-3" aria-labelledby="builder-child-heading">
      <ChildRegionHeading heading={heading} headingRef={headingRef} />
      {supplement}
    </section>
  )
}
