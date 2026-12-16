import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'

import { Button } from '../../button/button.client'
import { ClassReferenceTable } from '../../../stories/semantic-classes/class-reference-table'
import { CatalogToolbar } from '../catalog-toolbar.client'
import { CATALOG_TOOLBAR_CLASS_SPECS } from '../catalog-toolbar.styles'
import { CatalogFilterChips } from '../catalog-filter-chips.client'

const meta = {
  title: 'Primitives/CatalogToolbar',
  component: CatalogToolbar,
  parameters: { layout: 'padded' },
} satisfies Meta<typeof CatalogToolbar>

export default meta
type Story = StoryObj<typeof meta>

export const WithSearchAndTabs: Story = {
  args: {},
  render: function Render() {
    const [query, setQuery] = useState('')
    const [activeId, setActiveId] = useState('featured')

    return (
      <CatalogToolbar
        search={{ query, onQueryChange: setQuery, placeholder: 'Search catalog' }}
        tabs={{
          items: [
            { id: 'featured', label: 'Featured', count: 3 },
            { id: 'all', label: 'All', count: 12 },
          ],
          activeId,
          onActiveIdChange: setActiveId,
          ariaLabel: 'Catalog views',
        }}
        actions={
          <Button type="button" variant="ghost" size="sm">
            Reset
          </Button>
        }
      />
    )
  },
}

export const FiltersWithoutTabs: Story = {
  args: {},
  render: function Render() {
    const [category, setCategory] = useState('all')

    return (
      <CatalogToolbar
        search={{ query: '', onQueryChange: () => undefined, placeholder: 'Search equipment' }}
        primaryControls={
          <CatalogFilterChips
            id="equipment-category"
            label="Category"
            selectionMode="single-required"
            value={category}
            onValueChange={setCategory}
            options={[
              { value: 'all', label: 'All' },
              { value: 'weapon', label: 'Weapon' },
              { value: 'armor', label: 'Armor' },
            ]}
          />
        }
        filterRow={{
          actions: <span className="text-style-supporting">Sort: Best match</span>,
        }}
        actions={
          <Button type="button" variant="ghost" size="sm">
            Reset
          </Button>
        }
      />
    )
  },
}

export const WithoutSearch: Story = {
  args: {
    primaryControls: <span className="text-style-supporting">Detail tab filters only</span>,
    actions: (
      <Button type="button" variant="ghost" size="sm">
        Reset
      </Button>
    ),
  },
}

export const ClassReference: Story = {
  tags: ['control-parity'],
  parameters: { semanticClasses: true },
  render: () => (
    <ClassReferenceTable
      rows={CATALOG_TOOLBAR_CLASS_SPECS.map((spec) => ({
        key: spec.key,
        sample: (
          <div data-semantic-class-target className={spec.className}>
            ·
          </div>
        ),
        propsLabel: spec.key,
        className: spec.className,
        keyValues: spec.keyValues,
        useCase: spec.useCase,
      }))}
    />
  ),
}
