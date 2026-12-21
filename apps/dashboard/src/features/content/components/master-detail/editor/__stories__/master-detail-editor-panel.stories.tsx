import type { Meta, StoryObj } from '@storybook/react-vite'
import { FormProvider, useForm } from 'react-hook-form'

import { CLASS_FEATURE_MASTER_DETAIL_ITEM_NOUN } from '../../../../classes/lib/class-feature-form-labels'
import type { UseMasterDetailArrayResult } from '../../../../lib/master-detail/field-array/use-master-detail-array'
import { masterDetailEditorIdentityWithoutAvailability } from '../../../../lib/master-detail/metadata/master-detail-editor-identity.types'
import {
  MasterDetailEditorPanel,
  type MasterDetailEditorIdentity,
} from '../master-detail-editor-panel'

const itemFields = [{ type: 'text' as const, name: 'name', label: 'Name', required: true }]

const selectedEditor: UseMasterDetailArrayResult = {
  fields: [{ id: 'field-a' }, { id: 'field-b' }],
  selectedFieldId: 'field-a',
  selectedIndex: 0,
  select: () => {},
  handleAdd: () => {},
  appendRow: () => {},
  removeAt: () => {},
  replaceRows: () => {},
  lastAddedFieldId: null,
  acknowledgeAcquisition: () => {},
  deleteIndex: null,
  isUntouchedNewRow: () => false,
  requestRemove: () => {},
  cancelRemove: () => {},
  confirmRemove: () => {},
  hasRowError: () => false,
  autoSelectFirstInvalid: () => {},
  move: () => {},
  moveUp: () => {},
  moveDown: () => {},
  normalizeOrder: () => {},
}

const unselectedEditor: UseMasterDetailArrayResult = {
  ...selectedEditor,
  selectedFieldId: null,
  selectedIndex: null,
}

function PanelStory({
  editor,
  selectedIdentity,
}: {
  editor: UseMasterDetailArrayResult
  selectedIdentity?: MasterDetailEditorIdentity
}) {
  const form = useForm({
    defaultValues: { traits: [{ name: 'Rage' }, { name: 'Reckless Attack' }] },
  })
  return (
    <FormProvider {...form}>
      <MasterDetailEditorPanel
        editor={editor}
        itemFields={itemFields}
        fieldName="traits"
        idPrefix="class-feature"
        itemNoun={CLASS_FEATURE_MASTER_DETAIL_ITEM_NOUN}
        selectedIdentity={
          selectedIdentity ??
          masterDetailEditorIdentityWithoutAvailability({
            title: 'Rage',
            meta: {
              provenance: 'system',
              persistence: 'persisted',
              captionContentKey: 'class-features',
              captionFacts: { level: 1 },
            },
            deletable: true,
          })
        }
      />
    </FormProvider>
  )
}

const meta = {
  title: 'Content/MasterDetailEditorPanel',
  parameters: { layout: 'padded' },
} satisfies Meta

export default meta
type Story = StoryObj

export const SelectedRow: Story = {
  render: () => <PanelStory editor={selectedEditor} />,
}

export const InlineTitle: Story = {
  render: () => (
    <PanelStory
      editor={selectedEditor}
      selectedIdentity={masterDetailEditorIdentityWithoutAvailability({
        title: 'Rage',
        rowKey: 'field-a',
        meta: {
          provenance: 'system',
          persistence: 'persisted',
          captionContentKey: 'class-features',
          captionFacts: { level: 1 },
        },
        inlineTitle: {
          field: 'name',
          mode: 'authored',
          fallback: 'Trait 1',
          placeholder: 'Trait 1',
        },
      })}
    />
  ),
}

export const SelectedRowWithIssues: Story = {
  render: () => (
    <PanelStory
      editor={selectedEditor}
      selectedIdentity={masterDetailEditorIdentityWithoutAvailability({
        title: 'Rage',
        meta: {
          provenance: 'system',
          persistence: 'persisted',
          captionContentKey: 'class-features',
          captionFacts: { level: 1 },
        },
        deletable: true,
        issueCount: 2,
      })}
    />
  ),
}

export const EmptySelection: Story = {
  render: () => <PanelStory editor={unselectedEditor} selectedIdentity={undefined} />,
}
