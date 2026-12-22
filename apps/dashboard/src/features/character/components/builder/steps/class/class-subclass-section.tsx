import {
  characterBuilderStepSelectionMessages,
  formatFieldMessage,
  type BuilderSubclassAvailability,
  type CharacterBuildContext,
  type CharacterBuilderDraft,
  type CharacterClass,
  type ResolvedSubclass,
} from '@rpg/contracts'
import {
  Alert,
  Badge,
  BuilderOptionDetailsSheet,
  Button,
  RadioCard,
  SelectionOptionCard,
  Text,
} from '@rpg/ui'

import {
  buildSubclassDetailsSheetContent,
  formatSubclassCardDescription,
  resolveSubclassDisplayName,
} from '../../../../lib/builder/builder-subclass-option-display.lib'
import { CHANGE_SUBCLASS_LABEL } from '../../../../lib/builder/builder-parent-choice-status.lib'

const HEADING = formatFieldMessage(characterBuilderStepSelectionMessages.subclassOptionalHeading())
const SELECT_SUBCLASS_LABEL = formatFieldMessage(
  characterBuilderStepSelectionMessages.selectSubclass(),
)
const SELECTED_LABEL = formatFieldMessage(characterBuilderStepSelectionMessages.selectedBadge())
const EXPLORE_LABEL = formatFieldMessage(characterBuilderStepSelectionMessages.exploreSubclasses())
const USE_SUBCLASS_LABEL = formatFieldMessage(characterBuilderStepSelectionMessages.useSubclass())
const REMOVE_LABEL = formatFieldMessage(characterBuilderStepSelectionMessages.removeSubclass())
const PENDING_LABEL = formatFieldMessage(characterBuilderStepSelectionMessages.pendingBadge())
const NO_OPTIONS_LABEL = formatFieldMessage(
  characterBuilderStepSelectionMessages.subclassNoVisibleOptions(),
)
const RETRY_LABEL = 'Retry'
const DETAILS_LABEL = 'Details'

export type ClassSubclassSectionProps = {
  draft: CharacterBuilderDraft
  context: CharacterBuildContext
  characterClass: CharacterClass
  availability: BuilderSubclassAvailability | null
  detailsSubclassId: string | null
  exploreSheetOpen: boolean
  isComparingSubclass: boolean
  pendingSubclassId: string | undefined
  sheetOpen: boolean
  onDetailsSubclassIdChange: (id: string | null) => void
  onExploreSheetOpenChange: (open: boolean) => void
  onComparingSubclassChange: (open: boolean) => void
  onPendingSubclassIdChange: (id: string | undefined) => void
  onSelectSubclass: (subclassId: string | undefined) => void
  onRemoveSubclass: () => void
  onRetryCatalogLoad?: () => void
}

function SubclassCommittedRow({
  subclass,
  showChangeAction,
  onOpenDetails,
  onChangeSubclass,
  onRemove,
}: {
  subclass: ResolvedSubclass
  showChangeAction: boolean
  onOpenDetails: () => void
  onChangeSubclass: () => void
  onRemove: () => void
}) {
  const tagline = formatSubclassCardDescription(subclass)

  return (
    <SelectionOptionCard
      selected
      density="compact"
      headerEyebrow={HEADING}
      label={subclass.name}
      titleAdornment={
        <Badge appearance="soft" tone="neutral">
          {SELECTED_LABEL}
        </Badge>
      }
      description={tagline}
      summaryContent={
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" size="sm" onClick={onOpenDetails}>
            {DETAILS_LABEL}
          </Button>
          {showChangeAction ? (
            <Button type="button" variant="outline" size="sm" onClick={onChangeSubclass}>
              {CHANGE_SUBCLASS_LABEL}
            </Button>
          ) : null}
          <Button type="button" variant="outline" size="sm" onClick={onRemove}>
            {REMOVE_LABEL}
          </Button>
        </div>
      }
    />
  )
}

// fallow-ignore-next-line complexity
export function ClassSubclassSection({
  draft,
  context,
  characterClass,
  availability,
  detailsSubclassId,
  exploreSheetOpen,
  isComparingSubclass,
  pendingSubclassId,
  sheetOpen,
  onDetailsSubclassIdChange,
  onExploreSheetOpenChange,
  onComparingSubclassChange,
  onPendingSubclassIdChange,
  onSelectSubclass,
  onRemoveSubclass,
  onRetryCatalogLoad,
}: ClassSubclassSectionProps) {
  if (!availability || availability.unlockLevel === undefined) {
    return null
  }

  if (!availability.rulesEnabled) {
    return null
  }

  const committedSubclassId = draft.class.subclassId
  const committedSubclass = committedSubclassId
    ? availability.discoveryOptions.find((row) => row.id === committedSubclassId)
    : undefined
  const level = draft.class.level
  const belowUnlock = level < availability.unlockLevel
  const selectable = availability.selectableOptions
  const selectableCount = selectable.length

  const detailsSubclass =
    detailsSubclassId != null
      ? availability.discoveryOptions.find((row) => row.id === detailsSubclassId)
      : null

  const detailsContent =
    detailsSubclass != null
      ? buildSubclassDetailsSheetContent(detailsSubclass, characterClass, level)
      : null

  const isDetailsSelected = detailsSubclassId != null && committedSubclassId === detailsSubclassId

  if (belowUnlock) {
    if (availability.discoveryOptions.length === 0) {
      return null
    }

    return (
      <section aria-labelledby="builder-class-subclass-heading" className="space-y-2">
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <Text
            as="h4"
            id="builder-class-subclass-heading"
            variant="body"
            className="font-body-emphasis"
          >
            {HEADING}
          </Text>
          <Text variant="supporting">
            {formatFieldMessage(
              characterBuilderStepSelectionMessages.subclassAvailableAtLevel({
                level: availability.unlockLevel,
              }),
            )}
          </Text>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onExploreSheetOpenChange(true)}
          >
            {EXPLORE_LABEL}
          </Button>
        </div>
        <ExploreSubclassesSheet
          open={exploreSheetOpen && sheetOpen}
          onOpenChange={onExploreSheetOpenChange}
          options={availability.discoveryOptions}
          unlockLevel={availability.unlockLevel}
          onOpenDetails={(id) => {
            onExploreSheetOpenChange(false)
            onDetailsSubclassIdChange(id)
          }}
        />
        {detailsContent && detailsSubclass ? (
          <SubclassDetailsSheet
            open={detailsSubclassId != null && sheetOpen}
            onOpenChange={(open) => {
              if (!open) onDetailsSubclassIdChange(null)
            }}
            content={detailsContent}
            readOnly
          />
        ) : null}
      </section>
    )
  }

  if (availability.subclassListLookupFailed) {
    const lookupWarning = formatFieldMessage(
      characterBuilderStepSelectionMessages.subclassListLookupFailed({
        className: characterClass.name,
      }),
    )
    const persistedSubclassName =
      committedSubclassId != null
        ? resolveSubclassDisplayName(committedSubclassId, context.catalog.subclasses ?? [])
        : undefined

    return (
      <section className="space-y-3" aria-labelledby="builder-class-subclass-heading">
        <Text
          as="h4"
          id="builder-class-subclass-heading"
          variant="body"
          className="font-body-emphasis"
        >
          {HEADING}
        </Text>
        <Alert
          variant="warning"
          title={lookupWarning}
          actions={
            onRetryCatalogLoad ? (
              <Button type="button" variant="outline" size="sm" onClick={onRetryCatalogLoad}>
                {RETRY_LABEL}
              </Button>
            ) : undefined
          }
        />
        {committedSubclassId && persistedSubclassName ? (
          <SelectionOptionCard
            selected
            density="compact"
            headerEyebrow={HEADING}
            label={persistedSubclassName}
            titleAdornment={
              <Badge appearance="soft" tone="neutral">
                {SELECTED_LABEL}
              </Badge>
            }
            summaryContent={
              committedSubclass ? (
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => onDetailsSubclassIdChange(committedSubclass.id)}
                  >
                    {DETAILS_LABEL}
                  </Button>
                  <Button type="button" variant="outline" size="sm" onClick={onRemoveSubclass}>
                    {REMOVE_LABEL}
                  </Button>
                </div>
              ) : (
                <div className="flex flex-wrap gap-2">
                  <Button type="button" variant="outline" size="sm" onClick={onRemoveSubclass}>
                    {REMOVE_LABEL}
                  </Button>
                </div>
              )
            }
          />
        ) : null}
      </section>
    )
  }

  if (selectableCount === 0) {
    return (
      <section className="space-y-2">
        <Text as="h4" variant="body" className="font-body-emphasis">
          {HEADING}
        </Text>
        <Text variant="muted">{NO_OPTIONS_LABEL}</Text>
      </section>
    )
  }

  if (committedSubclass && !isComparingSubclass && selectableCount > 0) {
    return (
      <section className="space-y-3">
        <SubclassCommittedRow
          subclass={committedSubclass}
          showChangeAction={selectableCount > 1}
          onOpenDetails={() => onDetailsSubclassIdChange(committedSubclass.id)}
          onChangeSubclass={() => {
            onComparingSubclassChange(true)
            onPendingSubclassIdChange(committedSubclassId)
          }}
          onRemove={onRemoveSubclass}
        />
        {detailsContent ? (
          <SubclassDetailsSheet
            open={detailsSubclassId != null && sheetOpen}
            onOpenChange={(open) => {
              if (!open) onDetailsSubclassIdChange(null)
            }}
            content={detailsContent}
            isSelected={isDetailsSelected}
            onSelect={() => onSelectSubclass(detailsSubclassId ?? undefined)}
          />
        ) : null}
      </section>
    )
  }

  if (selectableCount === 1) {
    const only = selectable[0]!
    const tagline = formatSubclassCardDescription(only)
    const isCommitted = committedSubclassId === only.id

    return (
      <section className="space-y-3" aria-labelledby="builder-class-subclass-heading">
        <Text
          as="h4"
          id="builder-class-subclass-heading"
          variant="body"
          className="font-body-emphasis"
        >
          {HEADING}
        </Text>
        <div className="rounded-lg border border-border bg-card p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <Text as="p" variant="body" className="font-body-emphasis">
                  {only.name}
                </Text>
                {isCommitted ? (
                  <Badge appearance="soft" tone="neutral">
                    {SELECTED_LABEL}
                  </Badge>
                ) : null}
              </div>
              {tagline ? <Text variant="supporting">{tagline}</Text> : null}
            </div>
            <div className="flex shrink-0 flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onDetailsSubclassIdChange(only.id)}
              >
                {DETAILS_LABEL}
              </Button>
              {!isCommitted ? (
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  onClick={() => onSelectSubclass(only.id)}
                >
                  {SELECT_SUBCLASS_LABEL}
                </Button>
              ) : (
                <Button type="button" variant="outline" size="sm" onClick={onRemoveSubclass}>
                  {REMOVE_LABEL}
                </Button>
              )}
            </div>
          </div>
        </div>
        {detailsContent ? (
          <SubclassDetailsSheet
            open={detailsSubclassId === only.id && sheetOpen}
            onOpenChange={(open) => {
              if (!open) onDetailsSubclassIdChange(null)
            }}
            content={detailsContent}
            isSelected={isCommitted}
            onSelect={() => onSelectSubclass(only.id)}
          />
        ) : null}
      </section>
    )
  }

  const radioValue = pendingSubclassId ?? committedSubclassId ?? ''
  const useDisabled = !pendingSubclassId || pendingSubclassId === committedSubclassId

  return (
    <section className="space-y-3" aria-labelledby="builder-class-subclass-heading">
      <Text
        as="h4"
        id="builder-class-subclass-heading"
        variant="body"
        className="font-body-emphasis"
      >
        {HEADING}
      </Text>
      <RadioCard
        density="compact"
        columns="two"
        copyWidth="content"
        value={radioValue}
        onValueChange={(next) => onPendingSubclassIdChange(next || undefined)}
        idPrefix="character-builder-subclass"
        options={selectable.map((row) => ({
          value: row.id,
          label: row.name,
          description: formatSubclassCardDescription(row),
          titleMeta:
            pendingSubclassId === row.id && pendingSubclassId !== committedSubclassId
              ? PENDING_LABEL
              : undefined,
          onDetails: () => onDetailsSubclassIdChange(row.id),
        }))}
      />
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            onComparingSubclassChange(false)
            onPendingSubclassIdChange(undefined)
          }}
        >
          Cancel
        </Button>
        <Button
          type="button"
          variant="primary"
          disabled={useDisabled}
          onClick={() => {
            if (!pendingSubclassId || useDisabled) return
            onSelectSubclass(pendingSubclassId)
            onComparingSubclassChange(false)
            onPendingSubclassIdChange(undefined)
          }}
        >
          {USE_SUBCLASS_LABEL}
        </Button>
      </div>
      {detailsContent && detailsSubclass ? (
        <SubclassDetailsSheet
          open={detailsSubclassId != null && sheetOpen}
          onOpenChange={(open) => {
            if (!open) onDetailsSubclassIdChange(null)
          }}
          content={detailsContent}
          isSelected={isDetailsSelected}
          onSelect={() => onSelectSubclass(detailsSubclassId ?? undefined)}
        />
      ) : null}
    </section>
  )
}

function ExploreSubclassesSheet({
  open,
  onOpenChange,
  options,
  unlockLevel,
  onOpenDetails,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  options: readonly ResolvedSubclass[]
  unlockLevel: number
  onOpenDetails: (id: string) => void
}) {
  return (
    <BuilderOptionDetailsSheet
      open={open}
      onOpenChange={onOpenChange}
      title={EXPLORE_LABEL}
      eyebrow={HEADING}
      descriptionHtml={undefined}
      metadata={[
        {
          label: 'Unlock',
          value: formatFieldMessage(
            characterBuilderStepSelectionMessages.subclassAvailableAtLevel({ level: unlockLevel }),
          ),
        },
      ]}
      sections={[
        {
          title: 'Subclasses',
          items: options.map((row) => ({
            title: row.name,
            body: formatSubclassCardDescription(row),
            metadata: ['View only until you reach the unlock level.'],
          })),
        },
      ]}
      primaryAction={
        options.length === 1 ? (
          <Button type="button" variant="outline" onClick={() => onOpenDetails(options[0]!.id)}>
            {DETAILS_LABEL}
          </Button>
        ) : undefined
      }
    />
  )
}

function SubclassDetailsSheet({
  open,
  onOpenChange,
  content,
  readOnly = false,
  isSelected = false,
  onSelect,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  content: ReturnType<typeof buildSubclassDetailsSheetContent>
  readOnly?: boolean
  isSelected?: boolean
  onSelect?: () => void
}) {
  return (
    <BuilderOptionDetailsSheet
      open={open}
      onOpenChange={onOpenChange}
      title={content.title}
      eyebrow={content.eyebrow}
      descriptionHtml={content.descriptionHtml}
      metadata={content.metadata}
      sections={content.sections}
      primaryAction={
        readOnly ? undefined : isSelected ? (
          <Badge appearance="soft" tone="neutral">
            {SELECTED_LABEL}
          </Badge>
        ) : (
          <Button type="button" variant="primary" onClick={onSelect}>
            {SELECT_SUBCLASS_LABEL}
          </Button>
        )
      }
    />
  )
}
