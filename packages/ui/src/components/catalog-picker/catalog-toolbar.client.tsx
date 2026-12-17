'use client'

import type { ReactNode } from 'react'

import { SearchBar } from '../field/search-bar/search-bar.client'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../tabs/tabs.client'
import { Text } from '../typography/text'
import type {
  CatalogToolbarProps,
  CatalogToolbarSearch,
  CatalogToolbarTab,
  CatalogToolbarTabs,
} from './catalog-toolbar.types'
import { cn } from '../../lib/utils'
import { borderStrength } from '../border-strength/border-strength'
import { dialogPanelSectionInsetXClasses } from '../dialog/panel/dialog-panel.variants'
import { resolveCatalogToolbarLayout } from './catalog-toolbar.lib'
import { FILTER_DENSITY_DEFAULT } from '../../filters/filter-bar.variants'
import { FilterChromeProvider, useOptionalFilterChrome } from '../../filters/filter-chrome.context'
import { resolveFilterChromePresentation } from '../../filters/filter-presentation.lib'
import type { FilterDensity } from '../../filters/filter-schema.types'

const CATALOG_TOOLBAR_SEARCH_ID = 'catalog-toolbar-search'

function CatalogToolbarTabTrigger({ tab }: { tab: CatalogToolbarTab }) {
  const count = tab.count ?? 0

  return (
    <TabsTrigger value={tab.id} disabled={tab.disabled}>
      {tab.label}
      <Text as="span" variant="muted" className="ml-1 tabular-nums">
        ({count})
      </Text>
    </TabsTrigger>
  )
}

function CatalogToolbarTabRow({
  tabs,
  actions,
}: {
  tabs: CatalogToolbarTabs
  actions?: ReactNode
}) {
  return (
    <div className={cn('ui-catalog-toolbar__tab-row', borderStrength('subtle'))}>
      <Tabs value={tabs.activeId} onValueChange={tabs.onActiveIdChange} className="min-w-0 flex-1">
        <TabsList aria-label={tabs.ariaLabel ?? 'Catalog views'} className="w-full border-b-0">
          {tabs.items.map((tab) => (
            <CatalogToolbarTabTrigger key={tab.id} tab={tab} />
          ))}
        </TabsList>
        {tabs.items.map((tab) => (
          <TabsContent
            key={tab.id}
            value={tab.id}
            hidden
            aria-hidden
            tabIndex={-1}
            className="sr-only"
          >
            {tab.label}
          </TabsContent>
        ))}
      </Tabs>
      {actions ? <div className="shrink-0">{actions}</div> : null}
    </div>
  )
}

function CatalogToolbarSearchField({
  search,
  controlSize,
}: {
  search: CatalogToolbarSearch
  controlSize: 'sm' | 'md'
}) {
  const ariaLabel = search.ariaLabel ?? search.placeholder ?? 'Search catalog'

  return (
    <SearchBar
      id={CATALOG_TOOLBAR_SEARCH_ID}
      value={search.query}
      onValueChange={search.onQueryChange}
      placeholder={search.placeholder}
      ariaLabel={ariaLabel}
      size={controlSize}
      disabled={search.disabled}
    />
  )
}

function CatalogToolbarUtilityBand({
  filterRow,
  trailingActions,
}: {
  filterRow: NonNullable<CatalogToolbarProps['filterRow']>
  trailingActions?: ReactNode
}) {
  const viewControls =
    filterRow.actions || trailingActions ? (
      <div className="ui-catalog-toolbar__view-controls" data-slot="catalog-toolbar-view-controls">
        {filterRow.actions}
        {trailingActions}
      </div>
    ) : null

  return (
    <div className="ui-catalog-toolbar__utility" data-slot="catalog-toolbar-utility">
      {filterRow.controls ? (
        <div
          className="ui-catalog-toolbar__utility-content"
          data-slot="catalog-toolbar-utility-content"
        >
          {filterRow.controls}
        </div>
      ) : null}
      {viewControls}
    </div>
  )
}

function CatalogToolbarStandaloneActions({ actions }: { actions: ReactNode }) {
  return <div className="ui-catalog-toolbar__actions">{actions}</div>
}

function CatalogToolbarLayoutContent({
  className,
  layout,
  tabRow,
  search,
  controlSize,
  primaryControls,
  filterRow,
}: {
  className?: string
  layout: ReturnType<typeof resolveCatalogToolbarLayout>
  tabRow: ReactNode
  search?: CatalogToolbarSearch
  controlSize: 'sm' | 'md'
  primaryControls?: ReactNode
  filterRow?: CatalogToolbarProps['filterRow']
}) {
  return (
    <div className={cn('ui-catalog-toolbar', dialogPanelSectionInsetXClasses, className)}>
      {layout.tabsBeforeSearch ? tabRow : null}
      {search ? <CatalogToolbarSearchField search={search} controlSize={controlSize} /> : null}
      {layout.tabsAfterSearch ? tabRow : null}
      {primaryControls ? <div data-slot="catalog-toolbar-primary">{primaryControls}</div> : null}
      {layout.showFilterRow && filterRow ? (
        <CatalogToolbarUtilityBand filterRow={filterRow} trailingActions={layout.trailingActions} />
      ) : layout.trailingActions ? (
        <CatalogToolbarStandaloneActions actions={layout.trailingActions} />
      ) : null}
    </div>
  )
}

export function CatalogToolbar({
  className,
  density,
  search,
  tabs,
  primaryControls,
  filterRow,
  actions,
}: CatalogToolbarProps) {
  const parentChrome = useOptionalFilterChrome()
  const resolvedDensity: FilterDensity = density ?? parentChrome?.density ?? FILTER_DENSITY_DEFAULT
  const presentation = resolveFilterChromePresentation({ density: resolvedDensity })
  const layout = resolveCatalogToolbarLayout({ tabs, filterRow, actions })
  const tabRow =
    layout.hasTabs && tabs ? <CatalogToolbarTabRow tabs={tabs} actions={actions} /> : null

  return (
    <FilterChromeProvider density={resolvedDensity} selectPresentation="floating">
      <CatalogToolbarLayoutContent
        className={className}
        layout={layout}
        tabRow={tabRow}
        search={search}
        controlSize={presentation.controlSize}
        primaryControls={primaryControls}
        filterRow={filterRow}
      />
    </FilterChromeProvider>
  )
}
