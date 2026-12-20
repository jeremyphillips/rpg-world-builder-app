import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expectNoAxeViolations, itAxe } from '@rpg/ui/test-utils'
import type { ComponentProps } from 'react'
import { describe, expect, it, vi } from 'vitest'

import { TestFormShell } from '@/test/form-shell'
import { MASTER_DETAIL_ROW_EXCLUDED_EDIT_NOTICE } from '../../../../lib/master-detail/availability/master-detail-availability-copy'
import { TRAIT_MASTER_DETAIL_ITEM_NOUN } from '../../../../species/lib/species-trait-form-labels'
import {
  masterDetailEmptySelectionHeading,
  masterDetailEmptySelectionSubhead,
} from '../../../../lib/master-detail/master-detail-constants'
import type { UseMasterDetailArrayResult } from '../../../../lib/master-detail/field-array/use-master-detail-array'
import { MASTER_DETAIL_UNSUPPORTED_AVAILABILITY_CAPABILITY } from '../../../../lib/master-detail/availability/master-detail-availability-capability.types'
import { resolveEmbeddedMasterDetailAvailabilityCapability } from '../../../../lib/master-detail/availability/resolve-master-detail-availability-capability'
import { buildMasterDetailAvailabilityPresentation } from '../../../../lib/master-detail/collection-availability/master-detail-availability.types'
import type { MasterDetailEditorIdentity } from '../../../../lib/master-detail/metadata/master-detail-editor-identity.types'
import { MasterDetailEditorPanel } from '../master-detail-editor-panel'

vi.mock('@rpg/ui/form', async (importOriginal) => {
  const { stubUiFormItems } = await import('@/test/mocks/ui-form')
  return stubUiFormItems(importOriginal, 'detail-form')
})

function makeEditor(
  overrides: Partial<UseMasterDetailArrayResult> = {},
): UseMasterDetailArrayResult {
  return {
    fields: [{ id: 'field-a' }],
    selectedFieldId: 'field-a',
    selectedIndex: 0,
    select: vi.fn(),
    handleAdd: vi.fn(),
    appendRow: vi.fn(),
    removeAt: vi.fn(),
    replaceRows: vi.fn(),
    lastAddedFieldId: null,
    acknowledgeAcquisition: vi.fn(),
    deleteIndex: null,
    isUntouchedNewRow: () => false,
    requestRemove: vi.fn(),
    cancelRemove: vi.fn(),
    confirmRemove: vi.fn(),
    hasRowError: vi.fn(() => false),
    autoSelectFirstInvalid: vi.fn(),
    move: vi.fn(),
    moveUp: vi.fn(),
    moveDown: vi.fn(),
    normalizeOrder: vi.fn(),
    ...overrides,
  }
}

function PanelShell(props: ComponentProps<typeof MasterDetailEditorPanel>) {
  return (
    <TestFormShell defaultValues={{ traits: [{ name: 'Rage' }] }}>
      <MasterDetailEditorPanel {...props} />
    </TestFormShell>
  )
}

describe('MasterDetailEditorPanel', () => {
  const itemFields = [{ type: 'text' as const, name: 'name', label: 'Name' }]
  const selectedIdentity: MasterDetailEditorIdentity = {
    title: 'Rage',
    meta: {
      provenance: 'system',
      persistence: 'persisted',
      captionContentKey: 'class-features',
      captionFacts: { level: 1 },
    },
    deletable: true,
    availabilityCapability: MASTER_DETAIL_UNSUPPORTED_AVAILABILITY_CAPABILITY,
  }

  it('disables detail fields and blocks inline title edit for excluded rows', () => {
    const presentation = buildMasterDetailAvailabilityPresentation('field-a', false)
    const fieldsWithTagline = [{ type: 'text' as const, name: 'tagline', label: 'Tagline' }]

    render(
      <PanelShell
        editor={makeEditor()}
        itemFields={fieldsWithTagline}
        fieldName="traits"
        idPrefix="species-trait"
        itemNoun={TRAIT_MASTER_DETAIL_ITEM_NOUN}
        selectedIdentity={{
          ...selectedIdentity,
          availabilityCapability: {
            kind: 'boolean',
            presentation,
            checked: false,
            onCheckedChange: vi.fn(),
          },
          inlineTitle: {
            field: 'name',
            mode: 'authored',
            fallback: 'Unnamed Trait',
            placeholder: 'Unnamed Trait',
          },
        }}
      />,
    )

    expect(screen.getByText(MASTER_DETAIL_ROW_EXCLUDED_EDIT_NOTICE)).toBeInTheDocument()
    expect(screen.getByText('Rage')).toBeInTheDocument()
    expect(screen.queryByRole('textbox', { name: 'Name' })).not.toBeInTheDocument()
    expect(screen.getByTestId('detail-form')).toBeInTheDocument()
  })

  it('renders the identity header and selected row form', () => {
    render(
      <PanelShell
        editor={makeEditor()}
        itemFields={itemFields}
        fieldName="traits"
        idPrefix="species-trait"
        itemNoun={TRAIT_MASTER_DETAIL_ITEM_NOUN}
        selectedIdentity={selectedIdentity}
      />,
    )

    expect(screen.getByText('Rage')).toBeInTheDocument()
    expect(screen.getByText('Level 1')).toBeInTheDocument()
    expect(screen.getByTestId('detail-form')).toHaveTextContent('traits.0')
  })

  it('renders selected-row issue count inline in the identity header', () => {
    render(
      <PanelShell
        editor={makeEditor()}
        itemFields={itemFields}
        fieldName="traits"
        idPrefix="species-trait"
        itemNoun={TRAIT_MASTER_DETAIL_ITEM_NOUN}
        selectedIdentity={{ ...selectedIdentity, issueCount: 2 }}
      />,
    )

    expect(screen.getByText('2 issues')).toBeInTheDocument()
  })

  it('opens duplicate from the overflow menu', async () => {
    const user = userEvent.setup()
    const onDuplicate = vi.fn()

    render(
      <PanelShell
        editor={makeEditor()}
        itemFields={itemFields}
        fieldName="traits"
        idPrefix="species-trait"
        itemNoun={TRAIT_MASTER_DETAIL_ITEM_NOUN}
        selectedIdentity={selectedIdentity}
        onDuplicate={onDuplicate}
      />,
    )

    await user.click(screen.getByRole('button', { name: /Actions for Rage/i }))
    await user.click(screen.getByRole('menuitem', { name: /Duplicate trait/i }))

    expect(onDuplicate).toHaveBeenCalledOnce()
  })

  it('opens campaign availability from the overflow menu', async () => {
    const user = userEvent.setup()
    const onOpenSettings = vi.fn()
    const presentation = buildMasterDetailAvailabilityPresentation('field-a', true)

    render(
      <PanelShell
        editor={makeEditor()}
        itemFields={itemFields}
        fieldName="traits"
        idPrefix="species-trait"
        itemNoun={TRAIT_MASTER_DETAIL_ITEM_NOUN}
        selectedIdentity={{
          ...selectedIdentity,
          availabilityCapability: resolveEmbeddedMasterDetailAvailabilityCapability({
            access: {
              kind: 'campaignAccess',
              fieldName: 'campaignAccess',
              resolveParentAccess: () => ({}) as never,
            },
            presentation,
            namePrefix: 'traits.0',
            usesSpecializedAccessDialog: true,
            openAccessDialog: onOpenSettings,
            getValues: vi.fn(() => ({})) as never,
            setValue: vi.fn(),
          }),
        }}
      />,
    )

    await user.click(screen.getByRole('button', { name: /Actions for Rage/i }))
    await user.click(screen.getByRole('menuitem', { name: 'Campaign availability' }))

    expect(onOpenSettings).toHaveBeenCalledOnce()
  })

  it('opens delete through the overflow menu', async () => {
    const user = userEvent.setup()
    const editor = makeEditor()

    render(
      <PanelShell
        editor={editor}
        itemFields={itemFields}
        fieldName="traits"
        idPrefix="species-trait"
        itemNoun={TRAIT_MASTER_DETAIL_ITEM_NOUN}
        selectedIdentity={selectedIdentity}
      />,
    )

    await user.click(screen.getByRole('button', { name: /Actions for Rage/i }))
    await user.click(screen.getByRole('menuitem', { name: /Delete trait/i }))

    expect(editor.requestRemove).toHaveBeenCalledWith(0)
  })

  it('hides overflow delete for system-locked rows', () => {
    render(
      <PanelShell
        editor={makeEditor()}
        itemFields={itemFields}
        fieldName="traits"
        idPrefix="species-trait"
        itemNoun={TRAIT_MASTER_DETAIL_ITEM_NOUN}
        selectedIdentity={{ ...selectedIdentity, deletable: false }}
      />,
    )

    expect(screen.queryByRole('button', { name: /Actions for Rage/i })).not.toBeInTheDocument()
  })

  it('leaves focus in the inline title when a new row opens its name', async () => {
    render(
      <PanelShell
        editor={makeEditor({ lastAddedFieldId: 'field-a' })}
        itemFields={itemFields}
        fieldName="traits"
        idPrefix="species-trait"
        itemNoun={TRAIT_MASTER_DETAIL_ITEM_NOUN}
        selectedIdentity={{
          ...selectedIdentity,
          inlineTitle: {
            field: 'name',
            mode: 'authored',
            fallback: 'Unnamed Trait',
            placeholder: 'Unnamed Trait',
            initialEdit: true,
          },
        }}
        contextNotice={{ focusAnchorId: 'notice-anchor', text: 'Action moved.' }}
      />,
    )

    expect(await screen.findByRole('textbox', { name: 'Name' })).toHaveFocus()
    expect(screen.getByText('Action moved.').closest('#notice-anchor')).not.toHaveFocus()
  })

  it('reports an explicit field section that binds the shell-owned inline title', async () => {
    render(
      <PanelShell
        editor={makeEditor()}
        itemFields={itemFields}
        fieldName="traits"
        idPrefix="species-trait"
        itemNoun={TRAIT_MASTER_DETAIL_ITEM_NOUN}
        selectedIdentity={{
          ...selectedIdentity,
          inlineTitle: {
            field: 'name',
            mode: 'authored',
            fallback: 'Unnamed Trait',
            placeholder: 'Unnamed Trait',
          },
        }}
        fieldSections={{
          primary: [{ type: 'text', name: 'name', label: 'Name' }],
        }}
      />,
    )
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'This section could not be loaded. Refresh and try again.',
    )
  })

  it('renders the empty-selection state when nothing is selected', () => {
    render(
      <PanelShell
        editor={makeEditor({ selectedIndex: null, selectedFieldId: null })}
        itemFields={itemFields}
        fieldName="traits"
        idPrefix="species-trait"
        itemNoun={TRAIT_MASTER_DETAIL_ITEM_NOUN}
      />,
    )

    expect(
      screen.getByText(masterDetailEmptySelectionHeading(TRAIT_MASTER_DETAIL_ITEM_NOUN)),
    ).toBeInTheDocument()
    expect(
      screen.getByText(masterDetailEmptySelectionSubhead(TRAIT_MASTER_DETAIL_ITEM_NOUN)),
    ).toBeInTheDocument()
    expect(screen.queryByTestId('detail-form')).not.toBeInTheDocument()
  })

  itAxe('has no axe accessibility violations when a row is selected', async () => {
    const { container } = render(
      <PanelShell
        editor={makeEditor()}
        itemFields={itemFields}
        fieldName="traits"
        idPrefix="species-trait"
        itemNoun={TRAIT_MASTER_DETAIL_ITEM_NOUN}
        selectedIdentity={selectedIdentity}
      />,
    )

    await expectNoAxeViolations(container)
  })
})
