import type { ReactNode } from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import { FormProvider, useForm, useFormContext } from 'react-hook-form'
import { describe, expect, it, vi } from 'vitest'
import { fieldStackRhythmVariants } from '@rpg/ui'

import { resolveFormDensity } from '@rpg/ui/form'
import { MasterDetailDetailBody } from '../internal/detail-body'

vi.mock('../../../../facing/structured-facing-host-panel', () => ({
  StructuredFacingHostPanel: () => <div data-testid="facing-panel">Facing</div>,
}))

vi.mock('@rpg/ui/form', async (importOriginal) => {
  const actual = (await importOriginal()) as Record<string, unknown>
  return {
    ...actual,
    FormItems: ({ idPrefix }: { idPrefix?: string }) => (
      <div data-testid={idPrefix ? `form-${idPrefix}` : 'form'} />
    ),
  }
})

function Shell({ children }: { children: ReactNode }) {
  const methods = useForm({ defaultValues: { features: [{ level: 1, intro: '' }] } })
  return <FormProvider {...methods}>{children}</FormProvider>
}

vi.mock('../../../../primary-fields-host/structured-primary-fields-host-panel', () => ({
  StructuredPrimaryFieldsHostPanel: ({ children }: { children: ReactNode }) => (
    <div data-testid="primary-fields-host">{children}</div>
  ),
}))

describe('MasterDetailDetailBody', () => {
  it('uses one outer FormRhythmStack for leading fields, facing, and primary fields', () => {
    render(
      <Shell>
        <MasterDetailDetailBody
          leadingItemFields={[
            {
              type: 'select',
              name: 'level',
              label: 'Level',
              options: [{ value: '1', label: '1' }],
            },
          ]}
          primaryItemFields={[{ type: 'richtext', name: 'intro', label: 'Introduction' }]}
          facing={{
            domain: 'classFeature',
            source: 'draft',
            row: { kind: 'custom', name: 'Feature' },
            host: { className: 'Example', rulesetId: 'srd-cc-5.2.1' },
          }}
          idPrefix="class-feature"
          selectedFieldId="row-1"
          namePrefix="features.0"
        />
      </Shell>,
    )

    const facing = screen.getByTestId('facing-panel')
    const leading = screen.getByTestId('form-class-feature-row-1-leading')
    const primary = screen.getByTestId('form-class-feature-row-1-primary')
    const rhythmStack = facing.parentElement
    const rhythmTokens = fieldStackRhythmVariants({
      rhythm: resolveFormDensity().rhythm,
    }).split(/\s+/)
    expect(rhythmStack).toBeTruthy()
    expect(rhythmTokens.every((token) => rhythmStack!.classList.contains(token))).toBe(true)
    expect(leading.compareDocumentPosition(facing) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(facing.compareDocumentPosition(primary) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('renders shell-owned primary FormItems inside the primary fields host', () => {
    render(
      <Shell>
        <MasterDetailDetailBody
          primaryItemFields={[{ type: 'text', name: 'spell', label: 'Spell' }]}
          idPrefix="monster-action"
          selectedFieldId="row-1"
          namePrefix="actions.0"
          spellPicker={{ enabled: true, catalog: undefined }}
        />
      </Shell>,
    )

    const host = screen.getByTestId('primary-fields-host')
    expect(host).toContainElement(screen.getByTestId('form-monster-action-row-1-primary'))
  })

  it('reports a duplicate effective field path across regions without mounting fields', () => {
    render(
      <Shell>
        <MasterDetailDetailBody
          leadingItemFields={[{ type: 'text', name: 'intro', label: 'Introduction' }]}
          primaryItemFields={[
            { kind: 'group', fields: [{ type: 'text', name: 'intro', label: 'Introduction' }] },
          ]}
          idPrefix="feature"
          selectedFieldId="row-1"
          namePrefix="features.0"
        />
      </Shell>,
    )

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Duplicate master–detail field binding "features.0.intro" (leading, primary)',
    )
    expect(screen.getByRole('alert')).toHaveTextContent('Editor configuration conflict')
    expect(screen.queryByTestId('form-feature-row-1-leading')).not.toBeInTheDocument()
    expect(screen.queryByTestId('form-feature-row-1-primary')).not.toBeInTheDocument()
  })

  it.each([true, false])(
    'rejects an external array child binding (array first: %s)',
    (arrayFirst) => {
      const collection = { kind: 'array' as const, name: 'spells', fields: [] }
      const child = { type: 'text' as const, name: 'spells.0.name', label: 'Spell name' }
      render(
        <Shell>
          <MasterDetailDetailBody
            leadingItemFields={[arrayFirst ? collection : child]}
            primaryItemFields={[arrayFirst ? child : collection]}
            idPrefix="feature"
            selectedFieldId="row-1"
            namePrefix="features.0"
          />
        </Shell>,
      )
      expect(screen.getByRole('alert')).toHaveTextContent(
        /Overlapping master–detail field bindings/,
      )
      expect(screen.queryByTestId('form-feature-row-1-leading')).not.toBeInTheDocument()
      expect(screen.queryByTestId('form-feature-row-1-primary')).not.toBeInTheDocument()
    },
  )

  it('reports a second binding to a path owned by a custom slot without mounting fields', () => {
    render(
      <Shell>
        <MasterDetailDetailBody
          leadingItemFields={[
            {
              kind: 'slot',
              composition: 'effect',
              name: 'controls',
              boundNames: ['intro'],
              render: () => null,
            },
          ]}
          primaryItemFields={[{ type: 'text', name: 'intro', label: 'Introduction' }]}
          idPrefix="feature"
          selectedFieldId="row-1"
          namePrefix="features.0"
        />
      </Shell>,
    )
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Duplicate master–detail field binding "features.0.intro" (leading, primary)',
    )
    expect(screen.queryByTestId('form-feature-row-1-primary')).not.toBeInTheDocument()
  })

  it('does not enforce missing slot binding declarations at the detail body boundary', () => {
    render(
      <Shell>
        <MasterDetailDetailBody
          primaryItemFields={[
            { kind: 'slot', composition: 'effect', name: 'persist', render: () => null },
          ]}
          idPrefix="feature"
          selectedFieldId="row-1"
          namePrefix="features.0"
        />
      </Shell>,
    )

    // Array item fields (`enforceUniqueFieldBindings`) and the content commit pipeline own this check.
    expect(screen.getByTestId('form-feature-row-1-primary')).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('permits same-region persistence and rejects a competing region within that subtree', () => {
    const renderBody = (competingRegion: boolean) => (
      <Shell>
        <MasterDetailDetailBody
          leadingItemFields={
            competingRegion ? [{ type: 'text', name: 'saved.note', label: 'Duplicate note' }] : []
          }
          primaryItemFields={[
            {
              kind: 'slot',
              composition: 'effect',
              name: 'persist',
              sharedBindingNames: ['saved'],
              render: () => null,
            },
            { type: 'text', name: 'saved.note', label: 'Saved note' },
            {
              kind: 'slot',
              composition: 'effect',
              name: 'cue',
              boundNames: [],
              render: () => null,
            },
          ]}
          idPrefix="feature"
          selectedFieldId="row-1"
          namePrefix="features.0"
        />
      </Shell>
    )

    const fixture = render(renderBody(false))
    expect(screen.getByTestId('form-feature-row-1-primary')).toBeInTheDocument()
    fixture.rerender(renderBody(true))
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Overlapping master–detail field bindings "features.0.saved.note" and "features.0.saved"',
    )
    expect(screen.queryByTestId('form-feature-row-1-primary')).not.toBeInTheDocument()
  })

  it('permits mutually exclusive fields that share an effective path', () => {
    render(
      <Shell>
        <MasterDetailDetailBody
          leadingItemFields={[
            {
              type: 'text',
              name: 'intro',
              label: 'Introduction',
              visibility: { dependsOn: ['level'], visibleWhen: ({ level }) => level === 1 },
            },
          ]}
          primaryItemFields={[
            {
              type: 'text',
              name: 'intro',
              label: 'Detailed introduction',
              visibility: { dependsOn: ['level'], visibleWhen: ({ level }) => level === 2 },
            },
          ]}
          idPrefix="feature"
          selectedFieldId="row-1"
          namePrefix="features.0"
        />
      </Shell>,
    )
    expect(screen.getByTestId('form-feature-row-1-leading')).toBeInTheDocument()
  })

  it('rejects overlapping bindings when a form change activates both regions', () => {
    function ActivateBoth() {
      const { setValue } = useFormContext()
      return (
        <button type="button" onClick={() => setValue('features.0.level', 2)}>
          Activate both
        </button>
      )
    }

    render(
      <Shell>
        <ActivateBoth />
        <MasterDetailDetailBody
          leadingItemFields={[{ type: 'text', name: 'intro', label: 'Introduction' }]}
          primaryItemFields={[
            {
              type: 'text',
              name: 'intro',
              label: 'Detailed introduction',
              visibility: { dependsOn: ['level'], visibleWhen: ({ level }) => level === 2 },
            },
          ]}
          idPrefix="feature"
          selectedFieldId="row-1"
          namePrefix="features.0"
        />
      </Shell>,
    )

    expect(screen.getByTestId('form-feature-row-1-leading')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Activate both' }))
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Duplicate master–detail field binding "features.0.intro" (leading, primary)',
    )
    expect(screen.queryByTestId('form-feature-row-1-leading')).not.toBeInTheDocument()
    expect(screen.queryByTestId('form-feature-row-1-primary')).not.toBeInTheDocument()
  })

  it('omits empty leading sections without extra rhythm nodes', () => {
    const { container } = render(
      <Shell>
        <MasterDetailDetailBody
          primaryItemFields={[{ type: 'text', name: 'notes', label: 'Notes' }]}
          idPrefix="trait"
          selectedFieldId="row-1"
          namePrefix="traits.0"
        />
      </Shell>,
    )

    expect(screen.getByTestId('form-trait-row-1-primary')).toBeInTheDocument()
    expect(container.querySelector('[data-testid="facing-panel"]')).toBeNull()
  })
})
