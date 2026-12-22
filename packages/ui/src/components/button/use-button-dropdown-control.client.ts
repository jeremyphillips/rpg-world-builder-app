'use client'

import * as React from 'react'

import {
  clampHighlightedIndex,
  isButtonDropdownSearchActive,
  nextHighlightedIndex,
  resolveSearchKeyAction,
} from './button-dropdown.lib'
import {
  browseFamilyChildren,
  resolveButtonDropdownDisplayItems,
  resolveFamilyViewMeta,
} from './button-dropdown-tree.lib'
import type { ButtonDropdownGroup, ButtonDropdownItem } from './button-dropdown.types'
import { isButtonDropdownFamilyItem } from './button-dropdown.types'

type ViewKey = 'root' | string

export function useButtonDropdownControl({
  groups,
  items,
  enableSearch = true,
  onSelectItem,
  open: controlledOpen,
  onOpenChange: controlledOnOpenChange,
  defaultFamilyNavId,
}: {
  groups: readonly ButtonDropdownGroup[]
  items: readonly ButtonDropdownItem[]
  enableSearch?: boolean
  onSelectItem: (id: string) => void
  open?: boolean
  onOpenChange?: (open: boolean) => void
  defaultFamilyNavId?: string
}) {
  const generatedId = React.useId()
  const [uncontrolledOpen, setUncontrolledOpen] = React.useState(false)
  const open = controlledOpen ?? uncontrolledOpen
  const setOpen = React.useCallback(
    (nextOpen: boolean) => {
      if (controlledOnOpenChange) controlledOnOpenChange(nextOpen)
      else setUncontrolledOpen(nextOpen)
    },
    [controlledOnOpenChange],
  )
  const [query, setQuery] = React.useState('')
  const [familyNavId, setFamilyNavId] = React.useState<string | undefined>(undefined)
  const [activeIndex, setActiveIndex] = React.useState(0)
  const [highlightByView, setHighlightByView] = React.useState<Record<ViewKey, number>>({
    root: 0,
  })
  const searchInputRef = React.useRef<HTMLInputElement>(null)
  const listboxRef = React.useRef<HTMLDivElement>(null)
  const scrollPositionByView = React.useRef<Record<ViewKey, number>>({ root: 0 })
  const refocusSearchAfterBackRef = React.useRef(false)

  const listboxId = `${generatedId}-listbox`
  const searchId = `${generatedId}-search`
  const searchActive = isButtonDropdownSearchActive(query)

  const viewKey: ViewKey = familyNavId ?? 'root'
  const { displayItems, searchGroupedByFamily } = resolveButtonDropdownDisplayItems({
    items,
    groups,
    query,
    familyNavId,
    searchActive,
  })

  const highlightedIndex = clampHighlightedIndex(activeIndex, displayItems.length)
  const highlightedItem = displayItems[highlightedIndex]
  const activeOptionId = highlightedItem ? `${generatedId}-option-${highlightedItem.id}` : undefined

  const familyView = familyNavId ? resolveFamilyViewMeta(items, familyNavId) : undefined

  const resetNavigation = React.useCallback(() => {
    setQuery('')
    setFamilyNavId(undefined)
    setActiveIndex(0)
    setHighlightByView({ root: 0 })
    scrollPositionByView.current = { root: 0 }
  }, [])

  const applyOpenNavigation = React.useCallback(() => {
    if (defaultFamilyNavId && browseFamilyChildren(items, defaultFamilyNavId)?.length) {
      setQuery('')
      setFamilyNavId(defaultFamilyNavId)
      setActiveIndex(0)
      setHighlightByView({ root: 0, [defaultFamilyNavId]: 0 })
      scrollPositionByView.current = { root: 0, [defaultFamilyNavId]: 0 }
      return
    }
    resetNavigation()
  }, [defaultFamilyNavId, items, resetNavigation])

  const handleOpenChange = React.useCallback(
    (nextOpen: boolean) => {
      setOpen(nextOpen)
      if (!nextOpen) {
        resetNavigation()
        return
      }
      applyOpenNavigation()
    },
    [applyOpenNavigation, resetNavigation, setOpen],
  )

  const previousOpenRef = React.useRef(open)
  React.useLayoutEffect(() => {
    const wasOpen = previousOpenRef.current
    previousOpenRef.current = open
    if (open && !wasOpen) {
      applyOpenNavigation()
    }
    if (!open && wasOpen) {
      resetNavigation()
    }
  }, [applyOpenNavigation, open, resetNavigation])

  const saveScrollForView = React.useCallback((key: ViewKey) => {
    const top = listboxRef.current?.scrollTop ?? 0
    scrollPositionByView.current[key] = top
  }, [])

  const restoreScrollForView = React.useCallback((key: ViewKey) => {
    const top = scrollPositionByView.current[key] ?? 0
    requestAnimationFrame(() => {
      if (listboxRef.current) listboxRef.current.scrollTop = top
    })
  }, [])

  const openFamily = React.useCallback(
    (nextFamilyNavId: string) => {
      saveScrollForView(viewKey)
      setHighlightByView((prior) => ({ ...prior, [viewKey]: activeIndex }))
      setFamilyNavId(nextFamilyNavId)
      const restored = highlightByView[nextFamilyNavId] ?? 0
      setActiveIndex(restored)
      restoreScrollForView(nextFamilyNavId)
    },
    [activeIndex, highlightByView, restoreScrollForView, saveScrollForView, viewKey],
  )

  const goBack = React.useCallback(() => {
    if (!familyNavId) return
    saveScrollForView(viewKey)
    setHighlightByView((prior) => ({ ...prior, [viewKey]: activeIndex }))
    setFamilyNavId(undefined)
    const restored = highlightByView.root ?? 0
    setActiveIndex(restored)
    restoreScrollForView('root')
    if (enableSearch) {
      refocusSearchAfterBackRef.current = true
    }
  }, [
    activeIndex,
    enableSearch,
    familyNavId,
    highlightByView,
    restoreScrollForView,
    saveScrollForView,
    viewKey,
  ])

  const selectItem = React.useCallback(
    (itemId: string) => {
      onSelectItem(itemId)
      handleOpenChange(false)
    },
    [handleOpenChange, onSelectItem],
  )

  const activateHighlighted = React.useCallback(() => {
    const item = displayItems[highlightedIndex]
    if (!item || item.disabled) return
    if (isButtonDropdownFamilyItem(item)) {
      if (item.disabled) return
      openFamily(item.id)
      return
    }
    selectItem(item.id)
  }, [displayItems, highlightedIndex, openFamily, selectItem])

  const handleNavigationKeyDown = React.useCallback(
    (event: React.KeyboardEvent) => {
      const action = resolveSearchKeyAction(event.key)
      if (!action) return

      if (action === 'select') {
        event.preventDefault()
        activateHighlighted()
        return
      }

      if (event.key === 'ArrowLeft' && query.trim().length === 0 && familyNavId) {
        event.preventDefault()
        goBack()
        return
      }

      if (action === 'next' || action === 'previous') {
        event.preventDefault()
        setActiveIndex((index) => nextHighlightedIndex(action, index, displayItems.length))
        return
      }

      if (action === 'close') {
        event.preventDefault()
        handleOpenChange(false)
      }
    },
    [activateHighlighted, displayItems.length, familyNavId, goBack, handleOpenChange, query],
  )

  const handleQueryChange = React.useCallback(
    (value: string) => {
      const wasActive = isButtonDropdownSearchActive(query)
      const nextActive = isButtonDropdownSearchActive(value)
      setQuery(value)
      setActiveIndex(0)
      if (wasActive && !nextActive && familyNavId) {
        const children = browseFamilyChildren(items, familyNavId) ?? []
        setActiveIndex(
          Math.min(highlightByView[familyNavId] ?? 0, Math.max(children.length - 1, 0)),
        )
      }
    },
    [familyNavId, highlightByView, items, query],
  )

  const focusSearchInput = React.useCallback(() => {
    searchInputRef.current?.focus()
  }, [])

  React.useLayoutEffect(() => {
    if (familyNavId || !refocusSearchAfterBackRef.current) return
    refocusSearchAfterBackRef.current = false
    focusSearchInput()
    queueMicrotask(() => {
      if (!familyNavId) {
        focusSearchInput()
      }
    })
  }, [familyNavId, focusSearchInput])

  const focusListbox = React.useCallback(() => {
    listboxRef.current?.focus()
  }, [])

  const focusPanelOnOpen = React.useCallback(() => {
    if (enableSearch) {
      focusSearchInput()
      return
    }
    focusListbox()
  }, [enableSearch, focusListbox, focusSearchInput])

  return {
    open,
    enableSearch,
    searchActive,
    searchGroupedByFamily,
    listboxId,
    searchId,
    generatedId,
    query,
    displayItems,
    highlightedIndex,
    highlightedItem,
    activeOptionId,
    searchInputRef,
    listboxRef,
    familyNavId,
    familyView,
    handleOpenChange,
    handleNavigationKeyDown,
    handleQueryChange,
    focusPanelOnOpen,
    selectItem,
    openFamily,
    goBack,
    setActiveIndex,
  }
}
