import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button } from '@rpg/ui'
import { FormStickyScrollBody, formStickyScrollShellWithDockedFooterClasses } from '@rpg/ui/form'

import { CLASS_FEATURE_MASTER_DETAIL_ITEM_NOUN } from '../../../../classes/lib/class-feature-form-labels'
import { MasterDetailGrid } from '../../master-detail-grid'
import type { MasterDetailListItem } from '../../../../lib/master-detail/master-detail-list-item.types'
import { MasterDetailListPanel } from '../master-detail-list-panel'

const meta = {
  title: 'Content/MasterDetailListPanel',
  component: MasterDetailListPanel,
  parameters: { layout: 'padded' },
  args: {
    onAdd: () => {},
    onSelectItem: () => {},
  },
  decorators: [
    (Story) => (
      <MasterDetailGrid>
        <Story />
      </MasterDetailGrid>
    ),
  ],
} satisfies Meta<typeof MasterDetailListPanel>

export default meta
type Story = StoryObj<typeof meta>

const items: MasterDetailListItem[] = [
  {
    id: 'a',
    title: 'Rage',
    meta: {
      provenance: 'system',
      persistence: 'persisted',
      captionContentKey: 'class-features',
      captionFacts: { level: 1 },
    },
  },
  {
    id: 'b',
    title: 'Unarmored Defense',
    meta: {
      provenance: 'homebrew',
      persistence: 'persisted',
      captionContentKey: 'class-features',
      captionFacts: { level: 1 },
    },
  },
  {
    id: 'c',
    title: 'Reckless Attack',
    meta: {
      provenance: 'homebrew',
      persistence: 'persisted',
      captionContentKey: 'class-features',
      captionFacts: { level: 2 },
    },
  },
]

const longItems: MasterDetailListItem[] = Array.from({ length: 20 }, (_, index) => ({
  id: `feature-${index}`,
  title: `Feature ${index + 1}`,
  meta: {
    provenance: 'homebrew',
    persistence: 'persisted',
    captionContentKey: 'class-features',
    captionFacts: { level: index + 1 },
  },
}))

export const Default: Story = {
  args: {
    items,
    selectedItemId: 'a',
    listTitle: 'Features',
    ariaLabel: 'Features',
    addLabel: 'Add feature',
    itemNoun: CLASS_FEATURE_MASTER_DETAIL_ITEM_NOUN,
    onAdd: () => {},
    onSelectItem: () => {},
  },
}

export const LongCollection: Story = {
  args: {
    items: longItems,
    selectedItemId: 'feature-0',
    listTitle: 'Features',
    ariaLabel: 'Features',
    addLabel: 'Add feature',
    itemNoun: CLASS_FEATURE_MASTER_DETAIL_ITEM_NOUN,
    onAdd: () => {},
    onSelectItem: () => {},
    countSupplement: {
      scope: { availableCount: 20, unavailableCount: 0, visibleCount: 20 },
      showUnavailable: false,
      onShow: () => {},
      onHide: () => {},
    },
  },
}

export const ConstrainedViewport: Story = {
  decorators: [
    (Story) => (
      <div className="h-64 [--master-detail-list-max-block-size:12rem]">
        <MasterDetailGrid>
          <Story />
        </MasterDetailGrid>
      </div>
    ),
  ],
  args: {
    items: longItems,
    selectedItemId: 'feature-0',
    listTitle: 'Features',
    ariaLabel: 'Features',
    addLabel: 'Add feature',
    itemNoun: CLASS_FEATURE_MASTER_DETAIL_ITEM_NOUN,
    onAdd: () => {},
    onSelectItem: () => {},
    countSupplement: {
      scope: { availableCount: 20, unavailableCount: 0, visibleCount: 20 },
      showUnavailable: false,
      onShow: () => {},
      onHide: () => {},
    },
  },
}

export const WithStickyFormFooter: Story = {
  parameters: { layout: 'fullscreen' },
  render: (args) => (
    <div className="flex h-[32rem] min-h-0 flex-col overflow-hidden bg-background">
      <div className={formStickyScrollShellWithDockedFooterClasses}>
        <FormStickyScrollBody>
          <div className="p-6">
            <div className="ui-form-sticky-tabs mb-4 flex h-[var(--rpg-form-sticky-tabs-block-size,3rem)] items-center rounded-md border border-border px-3 text-style-supporting">
              Dummy section tabs
            </div>
            <MasterDetailGrid>
              <MasterDetailListPanel {...args} />
              <div className="self-start rounded-lg border border-border-subtle px-4 py-3 text-style-supporting md:col-span-2">
                Detail column stays content-sized beside the bounded list rail.
              </div>
            </MasterDetailGrid>
          </div>
        </FormStickyScrollBody>
        <div className="ui-form-actions-bar ui-form-actions-bar--docked">
          <div className="flex justify-end px-6">
            <Button variant="primary" type="button">
              Save changes
            </Button>
          </div>
        </div>
      </div>
    </div>
  ),
  args: {
    items: longItems,
    selectedItemId: 'feature-0',
    listTitle: 'Features',
    ariaLabel: 'Features',
    addLabel: 'Add feature',
    itemNoun: CLASS_FEATURE_MASTER_DETAIL_ITEM_NOUN,
    onAdd: () => {},
    onSelectItem: () => {},
    countSupplement: {
      scope: { availableCount: 20, unavailableCount: 0, visibleCount: 20 },
      showUnavailable: false,
      onShow: () => {},
      onHide: () => {},
    },
  },
}

export const WithProtectedSystemRow: Story = {
  args: {
    items: [
      {
        id: 'a',
        title: 'Rage',
        meta: {
          provenance: 'system',
          persistence: 'persisted',
          captionContentKey: 'class-features',
          captionFacts: { level: 1 },
        },
        deletable: false,
      },
      {
        id: 'b',
        title: 'Custom Fury',
        meta: {
          provenance: 'homebrew',
          persistence: 'persisted',
          captionContentKey: 'class-features',
          captionFacts: { level: 3 },
        },
      },
      {
        id: 'c',
        title: 'Legacy Option',
        meta: {
          provenance: 'system',
          persistence: 'persisted',
          captionContentKey: 'class-features',
          captionFacts: { level: 5 },
        },
        availabilityStatusLabel: 'Unavailable',
        deletable: false,
      },
    ],
    selectedItemId: 'a',
    listTitle: 'Features',
    ariaLabel: 'Features',
    addLabel: 'Add feature',
    itemNoun: CLASS_FEATURE_MASTER_DETAIL_ITEM_NOUN,
    onAdd: () => {},
    onSelectItem: () => {},
  },
}

export const Empty: Story = {
  args: {
    items: [],
    selectedItemId: null,
    listTitle: 'Features',
    ariaLabel: 'Features',
    addLabel: 'Add feature',
    itemNoun: CLASS_FEATURE_MASTER_DETAIL_ITEM_NOUN,
    onAdd: () => {},
    onSelectItem: () => {},
  },
}

export const WithValidationIssues: Story = {
  args: {
    items: [
      {
        id: 'a',
        title: 'Unnamed Trait',
        meta: {
          provenance: 'homebrew',
          persistence: 'persisted',
          captionContentKey: 'species-traits',
          captionFacts: { kind: 'grant' },
        },
        issueCount: 2,
        hasError: true,
      },
      {
        id: 'b',
        title: 'Darkvision',
        meta: {
          provenance: 'system',
          persistence: 'persisted',
          captionContentKey: 'species-traits',
          captionFacts: { kind: 'grant' },
        },
      },
    ],
    selectedItemId: 'a',
    listTitle: 'Traits',
    ariaLabel: 'Traits',
    addLabel: 'Add trait',
    itemNoun: CLASS_FEATURE_MASTER_DETAIL_ITEM_NOUN,
    onAdd: () => {},
    onSelectItem: () => {},
  },
}

export const Grouped: Story = {
  args: {
    ariaLabel: 'Actions',
    addLabel: 'Add action',
    itemNoun: CLASS_FEATURE_MASTER_DETAIL_ITEM_NOUN,
    selectedItemId: 'bite',
    onSelectItem: () => {},
    countSupplement: {
      scope: { availableCount: 2, unavailableCount: 1, visibleCount: 2 },
      showUnavailable: false,
      onShow: () => {},
      onHide: () => {},
    },
    groups: [
      {
        id: 'actions',
        title: 'Actions',
        onAdd: () => {},
        items: [
          { id: 'bite', title: 'Bite', meta: { provenance: 'homebrew', persistence: 'persisted' } },
          {
            id: 'claw',
            title: 'Claw',
            meta: { provenance: 'system', persistence: 'persisted' },
            availabilityStatusLabel: 'Unavailable',
          },
        ],
      },
      {
        id: 'reactions',
        title: 'Reactions',
        onAdd: () => {},
        items: [
          {
            id: 'parry',
            title: 'Parry',
            meta: { provenance: 'homebrew', persistence: 'persisted' },
          },
        ],
      },
    ],
  },
}
