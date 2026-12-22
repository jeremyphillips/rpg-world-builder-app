'use client'
import { Icon } from '../icon/icon'

import * as React from 'react'
import * as PopoverPrimitive from '@radix-ui/react-popover'
import { resolveComboboxSearchFieldSizeForButtonSize } from '../field/anatomy/field-sizing.variants'
import { cn } from '../../lib/utils'
import { POPOVER_INTERACTIVE_LIST_DENSITY } from '../list/list-density.lib'
import { ActionButton } from './action-button.client'
import { Button } from './button.client'
import { ComboboxSearchField } from '../field/combobox-field/combobox-field-parts.client'
import { comboboxContentVariants } from '../field/combobox-field/combobox-field.variants'
import {
  InteractiveListEmpty,
  InteractiveList,
  type InteractiveListProps,
} from '../list/interactive-list.client'
import { ListGroupHeading } from '../list/list-group-heading.client'
import { listGroupHeadingVariants } from '../list/list-group-heading.variants'
import { InteractiveListRow } from '../list/interactive-list-row.client'
import { InteractiveListViewport } from '../list/interactive-list-viewport.client'
import { NavigationChevron } from '../navigation/navigation-chevron.client'
import { useButtonDropdownControl } from './use-button-dropdown-control.client'
import { joinInlineMetadata } from '@rpg/contracts/primitives'
import { resolveFieldSearchPlaceholder } from '../../form/config/field-placeholder.lib'
import {
  BUTTON_DROPDOWN_FAMILY_BACK_ARIA_LABEL,
  buttonDropdownFamilyOptionCountCopy,
  buttonDropdownLeafDisplayName,
  type ButtonDropdownLeafDisplayContext,
} from './button-dropdown.lib'
import { groupHeadingsForSearchFamilies, orderBrowseRootItems } from './button-dropdown-tree.lib'
import type {
  ButtonDropdownGroup,
  ButtonDropdownItem,
  ButtonDropdownLeafItem,
  ButtonDropdownProps,
} from './button-dropdown.types'
import { isButtonDropdownFamilyItem } from './button-dropdown.types'

export type {
  ButtonDropdownGroup,
  ButtonDropdownItem,
  ButtonDropdownLeafItem,
  ButtonDropdownNonSearchableProps,
  ButtonDropdownProps,
  ButtonDropdownSearchableProps,
} from './button-dropdown.types'

function groupHeadingsForItems(
  items: readonly ButtonDropdownItem[],
  groups: readonly ButtonDropdownGroup[],
  searchActive: boolean,
): Array<{ group: ButtonDropdownGroup | null; items: ButtonDropdownItem[] }> {
  if (searchActive) return []

  const knownGroupIds = new Set(groups.map((group) => group.id))
  const byGroup = new Map<string, ButtonDropdownItem[]>()
  const ungrouped: ButtonDropdownItem[] = []

  for (const item of items) {
    if (item.groupId && knownGroupIds.has(item.groupId)) {
      const list = byGroup.get(item.groupId) ?? []
      list.push(item)
      byGroup.set(item.groupId, list)
      continue
    }
    ungrouped.push(item)
  }

  const sections: Array<{ group: ButtonDropdownGroup | null; items: ButtonDropdownItem[] }> = groups
    .map((group) => ({ group, items: byGroup.get(group.id) ?? [] }))
    .filter((entry) => entry.items.length > 0)

  if (ungrouped.length > 0) {
    sections.push({ group: null, items: ungrouped })
  }

  return sections
}

function resolveButtonDropdownMetadata(
  item: ButtonDropdownLeafItem,
  showItemAliases: boolean,
): React.ReactNode {
  if (item.disabled && item.disabledReason) return item.disabledReason
  const parts = [item.metadata, item.note].filter((part) => part && part.length > 0)
  const primary = parts.length > 0 ? joinInlineMetadata(parts) : undefined
  if (!showItemAliases) return primary
  const aliases = item.aliases?.filter((alias) => alias.trim().length > 0) ?? []
  if (aliases.length === 0) return primary
  const aliasLine = `Also known as: ${aliases.join(', ')}`
  if (!primary) return aliasLine
  return (
    <>
      <span>{primary}</span>
      <span className="text-style-caption text-muted-foreground block">{aliasLine}</span>
    </>
  )
}

function ButtonDropdownLeafRow({
  item,
  optionId,
  isHighlighted,
  supportingWrap,
  showItemAliases,
  leafDisplayContext,
  onHighlight,
  onSelect,
}: {
  item: ButtonDropdownLeafItem
  optionId: string
  isHighlighted: boolean
  supportingWrap?: boolean
  showItemAliases: boolean
  leafDisplayContext: ButtonDropdownLeafDisplayContext
  onHighlight: () => void
  onSelect: () => void
}) {
  const displayName = buttonDropdownLeafDisplayName(item, leafDisplayContext)
  if (item.disabled) {
    return (
      <InteractiveListRow
        name={displayName}
        classification={item.classification}
        metadata={resolveButtonDropdownMetadata(item, showItemAliases)}
        supportingWrap={supportingWrap}
        highlighted={isHighlighted}
        disabled
        asChild
      >
        <div
          id={optionId}
          role="menuitem"
          aria-disabled="true"
          onMouseEnter={onHighlight}
          onClick={(event) => event.preventDefault()}
        />
      </InteractiveListRow>
    )
  }

  return (
    <InteractiveListRow
      name={displayName}
      classification={item.classification}
      metadata={resolveButtonDropdownMetadata(item, showItemAliases)}
      supportingWrap={supportingWrap}
      highlighted={isHighlighted}
      asChild
    >
      <button
        id={optionId}
        type="button"
        role="menuitem"
        onMouseEnter={onHighlight}
        onClick={onSelect}
      />
    </InteractiveListRow>
  )
}

function familyRowAccessibleName(
  label: string,
  optionCount: number,
  disabledReason?: string,
): string {
  const countCopy = buttonDropdownFamilyOptionCountCopy(optionCount)
  const base = `${label}, ${countCopy}`
  return disabledReason ? `${base}, ${disabledReason}` : base
}

function ButtonDropdownFamilyRow({
  item,
  optionId,
  isHighlighted,
  supportingWrap,
  onHighlight,
  onOpen,
}: {
  item: Extract<ButtonDropdownItem, { kind: 'family' }>
  optionId: string
  isHighlighted: boolean
  supportingWrap?: boolean
  onHighlight: () => void
  onOpen: () => void
}) {
  const optionCount = item.children.length
  const optionCountCopy = buttonDropdownFamilyOptionCountCopy(optionCount)
  const accessibleName = familyRowAccessibleName(item.label, optionCount, item.disabledReason)

  if (item.disabled) {
    return (
      <InteractiveListRow
        name={item.label}
        metadata={item.disabledReason}
        supportingWrap={supportingWrap}
        highlighted={isHighlighted}
        disabled
        headingEnd={optionCountCopy}
        endSlot={<NavigationChevron direction="right" size="lg" />}
        asChild
      >
        <div
          id={optionId}
          role="menuitem"
          aria-disabled="true"
          aria-label={accessibleName}
          onMouseEnter={onHighlight}
          onClick={(event) => event.preventDefault()}
        />
      </InteractiveListRow>
    )
  }

  return (
    <InteractiveListRow
      name={item.label}
      supportingWrap={supportingWrap}
      highlighted={isHighlighted}
      headingEnd={optionCountCopy}
      endSlot={<NavigationChevron direction="right" size="lg" />}
      asChild
    >
      <button
        id={optionId}
        type="button"
        role="menuitem"
        aria-label={accessibleName}
        onMouseEnter={onHighlight}
        onClick={onOpen}
      />
    </InteractiveListRow>
  )
}

function ButtonDropdownItemRows({
  items,
  generatedId,
  supportingWrap,
  highlightedIndex,
  highlightIndexForItem,
  setActiveIndex,
  selectItem,
  openFamily,
  showItemAliases,
  leafDisplayContext,
  listProps,
}: {
  items: readonly ButtonDropdownItem[]
  generatedId: string
  supportingWrap?: boolean
  showItemAliases: boolean
  leafDisplayContext: ButtonDropdownLeafDisplayContext
  highlightedIndex: number
  highlightIndexForItem: (item: ButtonDropdownItem) => number
  setActiveIndex: (index: number) => void
  selectItem: (id: string) => void
  openFamily: (familyNavId: string) => void
  listProps?: Omit<InteractiveListProps, 'children' | 'density'>
}) {
  return (
    <InteractiveList density={POPOVER_INTERACTIVE_LIST_DENSITY} {...listProps}>
      {items.map((item) => {
        const optionId = `${generatedId}-option-${item.id}`
        const isHighlighted = highlightIndexForItem(item) === highlightedIndex
        const onHighlight = () => {
          const index = highlightIndexForItem(item)
          if (index >= 0) setActiveIndex(index)
        }
        if (isButtonDropdownFamilyItem(item)) {
          return (
            <ButtonDropdownFamilyRow
              key={item.id}
              item={item}
              optionId={optionId}
              isHighlighted={isHighlighted}
              supportingWrap={supportingWrap}
              onHighlight={onHighlight}
              onOpen={() => openFamily(item.id)}
            />
          )
        }
        return (
          <ButtonDropdownLeafRow
            key={item.id}
            item={item}
            optionId={optionId}
            isHighlighted={isHighlighted}
            supportingWrap={supportingWrap}
            showItemAliases={showItemAliases}
            leafDisplayContext={leafDisplayContext}
            onHighlight={onHighlight}
            onSelect={() => selectItem(item.id)}
          />
        )
      })}
    </InteractiveList>
  )
}

function ButtonDropdownFamilyHeader({
  familyLabel,
  onBack,
}: {
  familyLabel: string
  onBack: () => void
}) {
  return (
    <div className={listGroupHeadingVariants({ familyBack: true })}>
      <button
        type="button"
        className="ui-list-group-heading__family-back"
        aria-label={BUTTON_DROPDOWN_FAMILY_BACK_ARIA_LABEL}
        onClick={onBack}
      >
        <NavigationChevron direction="left" size="md" className="shrink-0" />
        <span className="ui-list-group-heading__label">{familyLabel}</span>
      </button>
    </div>
  )
}

function ButtonDropdownMenuItems({
  displayItems,
  searchActive,
  searchGroupedByFamily,
  groupedSections,
  emptyMessage,
  generatedId,
  supportingWrap,
  highlightedIndex,
  highlightIndexForItem,
  setActiveIndex,
  selectItem,
  openFamily,
  showItemAliases,
  leafDisplayContext,
}: {
  displayItems: readonly ButtonDropdownItem[]
  searchActive: boolean
  searchGroupedByFamily: boolean
  groupedSections: ReturnType<typeof groupHeadingsForItems>
  emptyMessage: string
  generatedId: string
  supportingWrap?: boolean
  showItemAliases: boolean
  leafDisplayContext: ButtonDropdownLeafDisplayContext
  highlightedIndex: number
  highlightIndexForItem: (item: ButtonDropdownItem) => number
  setActiveIndex: (index: number) => void
  selectItem: (id: string) => void
  openFamily: (familyNavId: string) => void
}) {
  if (displayItems.length === 0) {
    return (
      <InteractiveList density={POPOVER_INTERACTIVE_LIST_DENSITY}>
        <InteractiveListEmpty>{emptyMessage}</InteractiveListEmpty>
      </InteractiveList>
    )
  }
  if (searchActive) {
    if (searchGroupedByFamily) {
      const sections = groupHeadingsForSearchFamilies(
        displayItems.filter(
          (item): item is ButtonDropdownLeafItem => !isButtonDropdownFamilyItem(item),
        ),
      )
      return sections.map(({ group, items: sectionItems }, sectionIndex) => {
        const groupLabel = group.label.trim()
        const groupHeadingId =
          groupLabel.length > 0 ? `${generatedId}-family-group-${group.id}` : undefined
        return (
          <React.Fragment key={group.id}>
            {groupHeadingId ? (
              <ListGroupHeading id={groupHeadingId} label={groupLabel} first={sectionIndex === 0} />
            ) : null}
            <ButtonDropdownItemRows
              items={sectionItems}
              generatedId={generatedId}
              supportingWrap={supportingWrap}
              highlightedIndex={highlightedIndex}
              highlightIndexForItem={highlightIndexForItem}
              setActiveIndex={setActiveIndex}
              selectItem={selectItem}
              openFamily={openFamily}
              showItemAliases={showItemAliases}
              leafDisplayContext={leafDisplayContext}
              listProps={{ role: 'group', 'aria-labelledby': groupHeadingId }}
            />
          </React.Fragment>
        )
      })
    }
    return (
      <ButtonDropdownItemRows
        items={displayItems}
        generatedId={generatedId}
        supportingWrap={supportingWrap}
        showItemAliases={showItemAliases}
        leafDisplayContext={leafDisplayContext}
        highlightedIndex={highlightedIndex}
        highlightIndexForItem={highlightIndexForItem}
        setActiveIndex={setActiveIndex}
        selectItem={selectItem}
        openFamily={openFamily}
      />
    )
  }
  return groupedSections.map(({ group, items: sectionItems }, sectionIndex) => {
    const groupLabel = group?.label.trim() ?? ''
    const groupHeadingId =
      group && groupLabel.length > 0 ? `${generatedId}-group-${group.id}` : undefined
    return (
      <React.Fragment key={group?.id ?? '__ungrouped'}>
        {groupHeadingId ? (
          <ListGroupHeading id={groupHeadingId} label={groupLabel} first={sectionIndex === 0} />
        ) : null}
        <ButtonDropdownItemRows
          items={sectionItems}
          generatedId={generatedId}
          supportingWrap={supportingWrap}
          highlightedIndex={highlightedIndex}
          highlightIndexForItem={highlightIndexForItem}
          setActiveIndex={setActiveIndex}
          selectItem={selectItem}
          openFamily={openFamily}
          showItemAliases={showItemAliases}
          leafDisplayContext={leafDisplayContext}
          listProps={{ role: 'group', 'aria-labelledby': groupHeadingId }}
        />
      </React.Fragment>
    )
  })
}

/** Outline button that opens a searchable, grouped menu of interactive list rows. */
export function ButtonDropdown({
  label,
  groups,
  items,
  enableSearch = true,
  emptyMessage = 'No options found.',
  onSelectItem,
  variant = 'outline',
  size = 'sm',
  leadingIcon,
  width = 'full',
  className,
  noun,
  searchNoun,
  triggerPresentation = 'labeled',
  supportingWrap,
  showItemAliases = true,
  open: controlledOpen,
  onOpenChange: controlledOnOpenChange,
  defaultFamilyNavId,
}: ButtonDropdownProps) {
  const searchPlaceholder =
    enableSearch === false
      ? ''
      : resolveFieldSearchPlaceholder({
          label,
          noun: searchNoun ?? noun,
        })
  const addIconTrigger = triggerPresentation === 'addIcon'
  const {
    open,
    searchActive,
    searchGroupedByFamily,
    listboxId,
    searchId,
    generatedId,
    query,
    displayItems,
    highlightedIndex,
    activeOptionId,
    searchInputRef,
    listboxRef,
    familyView,
    handleOpenChange,
    handleNavigationKeyDown,
    handleQueryChange,
    focusPanelOnOpen,
    selectItem,
    openFamily,
    goBack,
    setActiveIndex,
  } = useButtonDropdownControl({
    groups,
    items,
    enableSearch,
    onSelectItem,
    open: controlledOpen,
    onOpenChange: controlledOnOpenChange,
    defaultFamilyNavId,
  })

  const groupedSections = familyView
    ? [{ group: null, items: displayItems }]
    : groupHeadingsForItems(
        searchActive ? displayItems : orderBrowseRootItems(displayItems, groups),
        groups,
        searchActive,
      )

  const searchFieldSize = resolveComboboxSearchFieldSizeForButtonSize(
    addIconTrigger ? 'icon-sm' : size,
  )

  const highlightIndexForItem = React.useCallback(
    (item: ButtonDropdownItem) => displayItems.findIndex((candidate) => candidate.id === item.id),
    [displayItems],
  )

  return (
    <PopoverPrimitive.Root open={open} onOpenChange={handleOpenChange}>
      <PopoverPrimitive.Trigger asChild>
        {addIconTrigger ? (
          <ActionButton
            action="add"
            variant="ghost"
            size="icon-sm"
            className={cn('shrink-0', className)}
            aria-label={label}
            aria-haspopup="menu"
            aria-expanded={open}
            aria-controls={listboxId}
          />
        ) : (
          <Button
            type="button"
            variant={variant ?? 'outline'}
            size={size}
            width={width === 'fit' ? 'fit' : undefined}
            className={className}
            aria-haspopup="menu"
            aria-expanded={open}
            aria-controls={listboxId}
          >
            {leadingIcon}
            {label}
            <Icon name="chevron-down" size="lg" className="opacity-50" />
          </Button>
        )}
      </PopoverPrimitive.Trigger>
      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Content
          align="start"
          side="bottom"
          avoidCollisions
          sideOffset={4}
          className={comboboxContentVariants({
            triggerWidth: width === 'fit' ? 'fit' : 'match',
          })}
          onOpenAutoFocus={(event) => {
            event.preventDefault()
            focusPanelOnOpen()
          }}
        >
          {enableSearch ? (
            <ComboboxSearchField
              searchPlaceholder={searchPlaceholder}
              listboxId={listboxId}
              searchId={searchId}
              size={searchFieldSize}
              query={query}
              activeOptionId={activeOptionId}
              searchInputRef={searchInputRef}
              onQueryChange={handleQueryChange}
              onSearchKeyDown={handleNavigationKeyDown}
            />
          ) : null}

          {familyView ? (
            <ButtonDropdownFamilyHeader familyLabel={familyView.familyLabel} onBack={goBack} />
          ) : null}

          <InteractiveListViewport>
            <div
              ref={listboxRef}
              id={listboxId}
              role="menu"
              tabIndex={enableSearch ? undefined : -1}
              aria-label={label}
              aria-activedescendant={enableSearch ? undefined : activeOptionId}
              onKeyDown={enableSearch ? undefined : handleNavigationKeyDown}
            >
              <ButtonDropdownMenuItems
                displayItems={displayItems}
                searchActive={searchActive}
                searchGroupedByFamily={searchGroupedByFamily}
                groupedSections={groupedSections}
                emptyMessage={emptyMessage}
                generatedId={generatedId}
                supportingWrap={supportingWrap}
                highlightedIndex={highlightedIndex}
                highlightIndexForItem={highlightIndexForItem}
                setActiveIndex={setActiveIndex}
                selectItem={selectItem}
                openFamily={openFamily}
                showItemAliases={showItemAliases}
                leafDisplayContext={familyView ? 'drillDown' : 'external'}
              />
            </div>
          </InteractiveListViewport>
        </PopoverPrimitive.Content>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  )
}
