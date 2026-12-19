import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState, type ReactNode } from 'react'
import { Text } from '@rpg/ui'

import { CLASS_FEATURE_MASTER_DETAIL_ITEM_NOUN } from '../../../../classes/lib/class-feature-form-labels'
import type { MasterDetailListItem } from '../../../../lib/master-detail/master-detail-list-item.types'
import { masterDetailEditorIdentityWithoutAvailability } from '../../../../lib/master-detail/metadata/master-detail-editor-identity.types'
import { NestedResourceMasterDetailEditor } from '../nested-resource-master-detail-editor'

const stubItems: MasterDetailListItem[] = [
  {
    id: 'f1',
    title: 'Champion',
    meta: { provenance: 'system', persistence: 'persisted' },
    deletable: false,
  },
  {
    id: 'f2',
    title: 'Battle Master',
    meta: { provenance: 'homebrew', persistence: 'persisted' },
    deletable: true,
  },
]

const longItems: MasterDetailListItem[] = Array.from({ length: 20 }, (_, index) => ({
  id: `subclass-${index}`,
  title: `Subclass ${index + 1}`,
  meta: { provenance: 'homebrew', persistence: 'persisted' as const },
  deletable: true,
}))

function EditorStory({
  items = stubItems,
  renderDetail,
}: {
  items?: MasterDetailListItem[]
  renderDetail?: (ctx: { rowId: string }) => ReactNode
}) {
  const [selectedRowId, setSelectedRowId] = useState<string | null>(items[0]?.id ?? null)

  const selectedItem = items.find((item) => item.id === selectedRowId)

  return (
    <NestedResourceMasterDetailEditor
      items={items}
      selectedRowId={selectedRowId}
      onSelectRow={setSelectedRowId}
      onAdd={() => undefined}
      listTitle="Subclasses"
      ariaLabel="Subclasses"
      addLabel="Add subclass"
      itemNoun={CLASS_FEATURE_MASTER_DETAIL_ITEM_NOUN}
      countSupplement={
        items.length > 5
          ? {
              scope: {
                availableCount: items.length,
                unavailableCount: 0,
                visibleCount: items.length,
              },
              showUnavailable: false,
              onShow: () => {},
              onHide: () => {},
            }
          : undefined
      }
      selectedIdentity={
        selectedItem
          ? masterDetailEditorIdentityWithoutAvailability({
              title: selectedItem.title,
              meta: selectedItem.meta,
              deletable: selectedItem.deletable,
            })
          : undefined
      }
      onDelete={() => undefined}
      renderDetail={
        renderDetail ?? (({ rowId }) => <Text variant="supporting">Detail body for {rowId}</Text>)
      }
    />
  )
}

const meta = {
  title: 'Content/NestedResourceMasterDetailEditor',
  parameters: { layout: 'padded' },
} satisfies Meta

export default meta
type Story = StoryObj

export const WithRows: Story = {
  render: () => <EditorStory />,
}

export const LongCollection: Story = {
  render: () => <EditorStory items={longItems} />,
}

export const ConstrainedViewport: Story = {
  render: () => (
    <div className="h-64 [--master-detail-list-max-block-size:12rem]">
      <EditorStory items={longItems} />
    </div>
  ),
}

export const TallerDetailThanRail: Story = {
  render: () => (
    <EditorStory
      renderDetail={() => (
        <div className="space-y-4">
          {Array.from({ length: 16 }, (_, index) => (
            <Text key={index} variant="supporting">
              Detail paragraph {index + 1} with enough copy to exceed the short list rail height.
            </Text>
          ))}
        </div>
      )}
    />
  ),
}

export const Empty: Story = {
  render: () => <EditorStory items={[]} />,
}
