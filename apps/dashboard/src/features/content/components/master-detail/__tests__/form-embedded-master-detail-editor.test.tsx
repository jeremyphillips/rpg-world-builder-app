import type { ReactNode } from 'react'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useWatch } from 'react-hook-form'
import { describe, expect, it, vi } from 'vitest'

import { TestFormShell } from '@/test/form-shell'
import { TRAIT_MASTER_DETAIL_ITEM_NOUN } from '../../../species/lib/species-trait-form-labels'
import { createSpeciesTraitRowTitleConfig } from '../../../species/lib/species-trait-row-title'
import {
  masterDetailEmptyListLabel,
  masterDetailEmptySelectionHeading,
} from '../../../lib/master-detail/master-detail-constants'
import { FormEmbeddedMasterDetailEditor } from '../form-embedded/form-embedded-master-detail-editor'

vi.mock('@rpg/ui/form', async (importOriginal) => {
  const { stubUiFormItems } = await import('@/test/mocks/ui-form')
  return stubUiFormItems(importOriginal)
})

type TraitRow = { id?: string; kind: 'custom' | 'grant'; name?: string; grants: never[] }

function EditorShell({
  traits = [] as TraitRow[],
  entityCatalogLayer,
  persistedIdentityRowIdsByPath,
  embeddedSystemOriginRowIds,
  children,
}: {
  traits?: TraitRow[]
  entityCatalogLayer?: 'system' | 'homebrew'
  persistedIdentityRowIdsByPath?: Record<string, readonly string[]>
  embeddedSystemOriginRowIds?: Record<string, readonly string[]>
  children?: ReactNode
}) {
  const itemFields = [{ type: 'text' as const, name: 'name', label: 'Name' }]
  const rowTitle = createSpeciesTraitRowTitleConfig()

  return (
    <TestFormShell defaultValues={{ traits }}>
      <FormEmbeddedMasterDetailEditor
        formCtx={{ entityCatalogLayer, persistedIdentityRowIdsByPath, embeddedSystemOriginRowIds }}
        fieldName="traits"
        itemFields={itemFields}
        itemNoun={TRAIT_MASTER_DETAIL_ITEM_NOUN}
        listTitle="Traits"
        ariaLabel="Traits"
        addLabel="Add trait"
        idPrefix="species-trait"
        rowTitle={rowTitle}
        resolveFieldSections={() => ({ primary: itemFields })}
      />
      {children}
    </TestFormShell>
  )
}

function TraitsValuesProbe() {
  const traits = useWatch({ name: 'traits' }) as TraitRow[] | undefined
  return <pre data-testid="traits-values">{JSON.stringify(traits)}</pre>
}

describe('FormEmbeddedMasterDetailEditor', () => {
  it('renders an empty list with the add control', () => {
    render(<EditorShell />)
    expect(screen.getByRole('button', { name: /Add trait/i })).toBeInTheDocument()
    expect(
      screen.getByText(masterDetailEmptyListLabel(TRAIT_MASTER_DETAIL_ITEM_NOUN)),
    ).toBeInTheDocument()
    expect(
      screen.getByText(masterDetailEmptySelectionHeading(TRAIT_MASTER_DETAIL_ITEM_NOUN)),
    ).toBeInTheDocument()
  })

  it('adds a row and shows the detail form for the selection', async () => {
    const user = userEvent.setup()
    render(
      <EditorShell>
        <TraitsValuesProbe />
      </EditorShell>,
    )

    await user.click(screen.getByRole('button', { name: /Add trait/i }))

    await waitFor(() => {
      expect(screen.getAllByText('Unnamed Trait').length).toBeGreaterThan(0)
    })
    expect(screen.getByRole('button', { name: /Actions for Unnamed Trait/i })).toBeInTheDocument()
    await waitFor(() => {
      const traits = JSON.parse(
        screen.getByTestId('traits-values').textContent ?? '[]',
      ) as TraitRow[]
      expect(traits[0]?.name ?? '').toBe('')
    })
  })

  it('confirms deletion through the detail overflow menu', async () => {
    const user = userEvent.setup()
    render(
      <EditorShell
        entityCatalogLayer="homebrew"
        traits={[{ kind: 'custom', name: 'Darkvision', grants: [] }]}
      />,
    )

    await user.click(screen.getByRole('button', { name: /Actions for Darkvision/i }))
    await user.click(screen.getByRole('menuitem', { name: /Delete trait/i }))
    expect(screen.getByRole('alertdialog')).toHaveTextContent('Delete trait?')

    await user.click(screen.getByRole('button', { name: /^Delete$/ }))

    await waitFor(() => {
      expect(
        screen.getByText(masterDetailEmptyListLabel(TRAIT_MASTER_DETAIL_ITEM_NOUN)),
      ).toBeInTheDocument()
    })
  })

  it('renders kind meta in the list and omits provenance captions', async () => {
    const user = userEvent.setup()
    render(
      <EditorShell
        entityCatalogLayer="system"
        persistedIdentityRowIdsByPath={{ traits: ['t1'] }}
        embeddedSystemOriginRowIds={{ traits: ['t1'] }}
        traits={[{ id: 't1', kind: 'custom', name: 'Darkvision', grants: [] }]}
      />,
    )

    expect(screen.getAllByText('Custom').length).toBeGreaterThan(0)
    expect(screen.queryByText('System')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /Actions for Darkvision/i }))
    expect(screen.getByRole('menuitem', { name: /Duplicate trait/i })).toBeInTheDocument()
    expect(screen.queryByRole('menuitem', { name: /Delete trait/i })).not.toBeInTheDocument()
  })

  it('uses makeItemDefaults when appending a row', async () => {
    const user = userEvent.setup()

    function TraitsValuesProbe() {
      const traits = useWatch({ name: 'traits' }) as TraitRow[] | undefined
      return <pre data-testid="traits-values">{JSON.stringify(traits)}</pre>
    }

    function DefaultsShell() {
      const itemFields = [{ type: 'text' as const, name: 'name', label: 'Name' }]
      return (
        <TestFormShell defaultValues={{ traits: [] }}>
          <FormEmbeddedMasterDetailEditor
            formCtx={{}}
            fieldName="traits"
            itemFields={itemFields}
            itemNoun={TRAIT_MASTER_DETAIL_ITEM_NOUN}
            listTitle="Traits"
            ariaLabel="Traits"
            addLabel="Add trait"
            idPrefix="species-trait"
            makeItemDefaults={() => ({ kind: 'custom', name: '', grants: [] })}
            rowTitle={createSpeciesTraitRowTitleConfig()}
            resolveFieldSections={() => ({ primary: itemFields })}
          />
          <TraitsValuesProbe />
        </TestFormShell>
      )
    }

    render(<DefaultsShell />)
    await user.click(screen.getByRole('button', { name: /Add trait/i }))

    await waitFor(() => {
      expect(JSON.parse(screen.getByTestId('traits-values').textContent ?? '[]')[0]).toMatchObject({
        kind: 'custom',
      })
    })
  })

  it('omits the body name field when rowTitle supplies an inline header editor', async () => {
    const user = userEvent.setup()
    render(
      <TestFormShell defaultValues={{ traits: [] }}>
        <FormEmbeddedMasterDetailEditor<{ name?: string }>
          formCtx={{}}
          fieldName="traits"
          itemFields={[{ type: 'text', name: 'name', label: 'Name' }]}
          itemNoun={TRAIT_MASTER_DETAIL_ITEM_NOUN}
          listTitle="Traits"
          ariaLabel="Traits"
          addLabel="Add trait"
          idPrefix="species-trait"
          rowTitle={{ contentKey: 'monster-defined-forms', env: {} }}
          resolveFieldSections={() => ({
            primary: [{ type: 'text', name: 'name', label: 'Name' }],
          })}
        />
      </TestFormShell>,
    )

    await user.click(screen.getByRole('button', { name: /Add trait/i }))

    await waitFor(() => {
      expect(screen.getByRole('textbox', { name: 'Name' })).toBeInTheDocument()
    })
    expect(screen.getAllByLabelText('Name')).toHaveLength(1)
    expect(screen.queryByTestId('detail-traits-0')).not.toBeInTheDocument()
    expect(screen.getAllByText('Unnamed Trait').length).toBeGreaterThan(0)
  })

  it('opens initial edit only for the last row after adding two custom traits in sequence', async () => {
    const user = userEvent.setup()
    render(<EditorShell />)

    await user.click(screen.getByRole('button', { name: /Add trait/i }))
    await waitFor(() => {
      expect(screen.getByRole('textbox', { name: 'Name' })).toHaveFocus()
    })
    await user.keyboard('{Escape}')
    expect(screen.getByRole('button', { name: /Actions for Unnamed Trait/i })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /Add trait/i }))
    await waitFor(() => {
      expect(screen.getByRole('textbox', { name: 'Name' })).toHaveFocus()
    })
    const listTitles = screen.getAllByText('Unnamed Trait', { selector: '.text-style-label' })
    expect(listTitles).toHaveLength(2)

    const firstRow = listTitles[0]!.closest('button')
    expect(firstRow).toBeTruthy()
    await user.click(firstRow!)
    expect(screen.queryByRole('textbox', { name: 'Name' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Edit name' })).toBeInTheDocument()
  })
})
