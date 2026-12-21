import type { Meta, StoryObj } from '@storybook/react-vite'

import { DetailEntityRow } from '../detail-entity-row'
import { DetailOverflowMenu } from '../../../detail-overflow-menu'
import { DetailCollectionRowList } from '../../../collection/row-list/detail-collection-row-list'

const meta = {
  title: 'Content/Detail/DetailEntityRow',
  component: DetailEntityRow,
  parameters: { layout: 'padded' },
} satisfies Meta<typeof DetailEntityRow>

export default meta
type Story = StoryObj<typeof DetailEntityRow>

export const Default: Story = {
  args: {
    heading: 'The Silver Eel',
    headingHref: '/campaigns/demo/locations/silver-eel',
    classification: 'Building · Tavern',
  },
}

export const WithOverflow: Story = {
  render: () => (
    <DetailCollectionRowList separator="structural">
      <DetailEntityRow
        heading="The Silver Eel"
        headingHref="/campaigns/demo/locations/silver-eel"
        classification="Building · Tavern"
        trailing={{
          kind: 'utility',
          content: (
            <DetailOverflowMenu
              triggerSize="icon-xs"
              triggerLabel="Actions for The Silver Eel"
              actions={[
                { id: 'view', label: 'View location', onSelect: () => undefined },
                { id: 'move', label: 'Move location', onSelect: () => undefined },
              ]}
            />
          ),
        }}
      />
      <DetailEntityRow
        heading="Thieves' Guildhouse"
        headingHref="/campaigns/demo/locations/guildhouse"
        classification="Building · Guildhall"
        trailing={{
          kind: 'utility',
          content: (
            <DetailOverflowMenu
              triggerSize="icon-xs"
              triggerLabel="Actions for Thieves' Guildhouse"
              actions={[
                { id: 'view', label: 'View location', onSelect: () => undefined },
                { id: 'move', label: 'Move location', onSelect: () => undefined },
              ]}
            />
          ),
        }}
      />
    </DetailCollectionRowList>
  ),
}

export const WithDisclosure: Story = {
  render: () => (
    <DetailCollectionRowList separator="structural">
      <DetailEntityRow
        heading="Dock Ward"
        headingHref="/campaigns/demo/locations/dock-ward"
        classification="District · 2 locations"
        disclosure={{
          mode: 'expandable',
          label: 'locations in Dock Ward',
          content: (
            <DetailCollectionRowList separator="structural">
              <DetailEntityRow
                heading="The Silver Eel"
                headingHref="/campaigns/demo/locations/silver-eel"
                classification="Building · Tavern"
                inset="parent"
              />
              <DetailEntityRow
                heading="Thieves' Guildhouse"
                headingHref="/campaigns/demo/locations/guildhouse"
                classification="Building · Guildhall"
                inset="parent"
              />
            </DetailCollectionRowList>
          ),
        }}
        trailing={{
          kind: 'utility',
          content: (
            <DetailOverflowMenu
              triggerSize="icon-xs"
              triggerLabel="Actions for Dock Ward"
              actions={[
                { id: 'view', label: 'View location', onSelect: () => undefined },
                { id: 'move', label: 'Move location', onSelect: () => undefined },
              ]}
            />
          ),
        }}
      />
      <DetailEntityRow
        heading="Scholar's Quarter"
        headingHref="/campaigns/demo/locations/scholars-quarter"
        classification="District · 0 locations"
        disclosure={{ mode: 'reserved' }}
      />
    </DetailCollectionRowList>
  ),
}
