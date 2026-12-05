import { DEFAULT_SYSTEM_RULESET_ID, SENSE_SET_ID } from '@rpg/contracts'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useWatch } from 'react-hook-form'
import { describe, expect, it, vi } from 'vitest'

import { TestFormShell } from '@/test/form-shell'
import type * as VocabularyFeature from '@/features/vocabulary'
import type { ContentFormCtx } from '../../../lib/forms/registry/content-form-registry'
import { SpeciesTraitsTab } from '../species-traits-tab'

vi.mock('@rpg/ui/form', async (importOriginal) => {
  const { stubUiFormItems } = await import('@/test/mocks/ui-form')
  return stubUiFormItems(importOriginal, 'trait-detail')
})

vi.mock('@/features/vocabulary', async (importOriginal) => {
  const vocabulary = await importOriginal<typeof VocabularyFeature>()
  return {
    ...vocabulary,
    useVocabularySet: () => ({
      data: vocabulary.buildSeedVocabulary(SENSE_SET_ID, (set) => set),
      isPending: false,
      isError: false,
    }),
  }
})

type Trait = {
  id?: string
  kind: 'custom' | 'grant' | 'template'
  name?: string
  description?: string
  overrideDisplay?: boolean
  templateId?: string
  config?: { range?: number }
  grantGroups: never[]
}

function TraitsValuesProbe() {
  const traits = useWatch({ name: 'traits' }) as Trait[] | undefined
  return <pre data-testid="traits-values">{JSON.stringify(traits)}</pre>
}

function TabShell({
  traits = [] as Trait[],
  entityCatalogLayer,
  persistedIdentityRowIdsByPath,
  embeddedSystemOriginRowIds,
}: {
  traits?: Trait[]
  entityCatalogLayer?: ContentFormCtx['entityCatalogLayer']
  persistedIdentityRowIdsByPath?: ContentFormCtx['persistedIdentityRowIdsByPath']
  embeddedSystemOriginRowIds?: ContentFormCtx['embeddedSystemOriginRowIds']
}) {
  return (
    <TestFormShell defaultValues={{ traits }}>
      <SpeciesTraitsTab
        formCtx={{
          rulesetId: DEFAULT_SYSTEM_RULESET_ID,
          entityCatalogLayer,
          persistedIdentityRowIdsByPath,
          embeddedSystemOriginRowIds,
        }}
      />
      <TraitsValuesProbe />
    </TestFormShell>
  )
}

const darkvision: Trait = {
  id: 't1',
  kind: 'custom',
  name: 'Darkvision',
  description: '',
  grantGroups: [],
}
const feyAncestry: Trait = {
  id: 't2',
  kind: 'custom',
  name: 'Fey Ancestry',
  description: '',
  grantGroups: [],
}
const keenSenses: Trait = {
  id: 't3',
  kind: 'custom',
  name: 'Keen Senses',
  description: '',
  grantGroups: [],
}

async function deleteViaOverflow(user: ReturnType<typeof userEvent.setup>, title: string) {
  await user.click(screen.getByRole('button', { name: new RegExp(`Actions for ${title}`, 'i') }))
  await user.click(screen.getByRole('menuitem', { name: /Delete trait/i }))
}

function buttonDropdownFamilyOptionCountCopy(count: number): string {
  return count === 1 ? '1 option' : `${count} options`
}

async function selectTraitFamilyChild(
  user: ReturnType<typeof userEvent.setup>,
  familyLabel: string,
  optionCount: number,
  childName: RegExp,
) {
  await user.click(
    screen.getByRole('menuitem', {
      name: `${familyLabel}, ${buttonDropdownFamilyOptionCountCopy(optionCount)}`,
    }),
  )
  await user.click(screen.getByRole('menuitem', { name: childName }))
}

describe('SpeciesTraitsTab', () => {
  it('shows the flat-list empty state when there are no traits', () => {
    render(<TabShell />)
    expect(screen.getByText(/No traits added\./i)).toBeInTheDocument()
    expect(screen.getByText(/Select a trait to edit/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Add trait/i })).toBeInTheDocument()
    expect(screen.queryByText(/Other traits/i)).not.toBeInTheDocument()
  })

  it('renders all traits in one flat list without navigation group headings', () => {
    render(
      <TabShell
        traits={[
          {
            id: 'dv',
            kind: 'template',
            templateId: 'sense-darkvision',
            config: { range: 60 },
            grantGroups: [],
          },
          feyAncestry,
        ]}
      />,
    )
    const nav = screen.getByRole('navigation', { name: 'Traits' })
    expect(within(nav).getByRole('button', { name: /Darkvision/i })).toBeInTheDocument()
    expect(within(nav).getByRole('button', { name: /Fey Ancestry/i })).toBeInTheDocument()
    expect(within(nav).queryByText(/^Senses$/)).not.toBeInTheDocument()
    expect(within(nav).queryByText(/Other traits/i)).not.toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: /Add trait/i })).toHaveLength(1)
  })

  it('opens grouped acquisition choices from the header add control', async () => {
    const user = userEvent.setup()
    render(<TabShell />)
    await user.click(screen.getByRole('button', { name: /Add trait/i }))
    expect(await screen.findByRole('menuitem', { name: /Senses,/i })).toBeInTheDocument()
    expect(screen.getByRole('menuitem', { name: /Custom trait/i })).toBeInTheDocument()
  })

  it('adds a trait and selects it in the detail panel', async () => {
    const user = userEvent.setup()
    render(<TabShell />)

    await user.click(screen.getByRole('button', { name: /Add trait/i }))
    await user.click(await screen.findByRole('menuitem', { name: /Custom trait/i }))

    expect(
      within(screen.getByRole('navigation', { name: 'Traits' })).getByRole('button', {
        name: /Unnamed Trait/i,
      }),
    ).toBeInTheDocument()
    expect(
      screen.getAllByTestId('trait-detail').some((element) => element.textContent === 'traits.0'),
    ).toBe(true)
    expect(JSON.parse(screen.getByTestId('traits-values').textContent ?? '[]')[0]).toMatchObject({
      kind: 'custom',
    })
  })

  it('omits provenance in captions while showing trait kind classification', () => {
    render(<TabShell traits={[darkvision]} persistedIdentityRowIdsByPath={{ traits: ['t1'] }} />)
    const list = screen.getByRole('navigation', { name: 'Traits' })
    expect(within(list).queryByText(/Homebrew/)).not.toBeInTheDocument()
    expect(within(list).queryByText(/System/)).not.toBeInTheDocument()
    expect(within(list).getByText(/Custom/)).toBeInTheDocument()
    expect(within(list).queryByText(/Grant/)).not.toBeInTheDocument()
    expect(within(list).queryByText(/Derived/)).not.toBeInTheDocument()
  })

  it('keeps a loaded grant trait as grant in form state', () => {
    render(
      <TabShell
        traits={[
          {
            id: 't-grant',
            kind: 'grant',
            overrideDisplay: false,
            grantGroups: [],
          },
        ]}
      />,
    )

    expect(JSON.parse(screen.getByTestId('traits-values').textContent ?? '[]')[0]).toMatchObject({
      kind: 'grant',
    })
  })

  it('selects another trait when its row is clicked', async () => {
    const user = userEvent.setup()
    render(<TabShell traits={[darkvision, feyAncestry]} />)

    await user.click(
      within(screen.getByRole('navigation', { name: 'Traits' })).getByRole('button', {
        name: /Fey Ancestry/i,
      }),
    )
    expect(
      screen.getAllByTestId('trait-detail').some((element) => element.textContent === 'traits.1'),
    ).toBe(true)
  })

  it('selects the next trait when the selected middle trait is removed', async () => {
    const user = userEvent.setup()
    render(
      <TabShell traits={[darkvision, feyAncestry, keenSenses]} entityCatalogLayer="homebrew" />,
    )

    await user.click(
      within(screen.getByRole('navigation', { name: 'Traits' })).getByRole('button', {
        name: /Fey Ancestry/i,
      }),
    )
    await deleteViaOverflow(user, 'Fey Ancestry')
    await user.click(screen.getByRole('button', { name: /^Delete$/ }))

    await waitFor(() => {
      expect(
        screen.getAllByTestId('trait-detail').some((element) => element.textContent === 'traits.1'),
      ).toBe(true)
    })
    const names = (
      JSON.parse(screen.getByTestId('traits-values').textContent ?? '[]') as Trait[]
    ).map((trait) => trait.name)
    expect(names).toEqual(['Darkvision', 'Keen Senses'])
  })

  it('confirms deletion through the dialog and removes the row', async () => {
    const user = userEvent.setup()
    render(<TabShell traits={[darkvision]} entityCatalogLayer="homebrew" />)

    await deleteViaOverflow(user, 'Darkvision')
    expect(screen.getByRole('alertdialog')).toHaveTextContent('Delete trait?')

    await user.click(screen.getByRole('button', { name: /^Delete$/ }))

    await waitFor(() => {
      expect(screen.getByText(/No traits added\./i)).toBeInTheDocument()
    })
  })

  it('acquires sunlight sensitivity from family selection without restamping templateId', async () => {
    const user = userEvent.setup()
    render(<TabShell />)
    await user.click(screen.getByRole('button', { name: /Add trait/i }))
    await selectTraitFamilyChild(user, 'Light Sensitivity', 4, /Sunlight Sensitivity/i)
    const traits = JSON.parse(screen.getByTestId('traits-values').textContent ?? '[]') as Trait[]
    expect(traits[0]).toMatchObject({
      kind: 'template',
      templateId: 'light-sensitivity',
      familyId: 'light-sensitivity',
      recognizedPresetId: 'sunlight-sensitivity',
      config: { exposureKind: 'sunlight', rollTargets: ['attack', 'ability-check'] },
    })
    expect(traits[0]?.id).toBe('light-sensitivity')
  })

  it('adds a sense template from the acquisition menu and selects the new row', async () => {
    const user = userEvent.setup()
    render(<TabShell />)
    await user.click(screen.getByRole('button', { name: /Add trait/i }))
    await user.click(await screen.findByRole('menuitem', { name: /Senses,/i }))
    await user.click(await screen.findByRole('menuitem', { name: /^Darkvision\b/i }))
    const traits = JSON.parse(screen.getByTestId('traits-values').textContent ?? '[]') as Trait[]
    expect(traits[0]).toMatchObject({
      kind: 'template',
      templateId: 'sense-darkvision',
      id: 'darkvision',
    })
    expect(
      screen.getAllByTestId('trait-detail').some((element) => element.textContent === 'traits.0'),
    ).toBe(true)
  })

  it('locks system traits on a system species (no overflow delete, System meta)', async () => {
    const user = userEvent.setup()
    render(
      <TabShell
        traits={[darkvision]}
        entityCatalogLayer="system"
        persistedIdentityRowIdsByPath={{ traits: ['t1'] }}
        embeddedSystemOriginRowIds={{ traits: ['t1'] }}
      />,
    )

    expect(screen.queryByText(/^System$/)).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /Actions for Darkvision/i }))
    expect(screen.getByRole('menuitem', { name: /Duplicate trait/i })).toBeInTheDocument()
    expect(screen.queryByRole('menuitem', { name: /Delete trait/i })).not.toBeInTheDocument()
  })

  it('allows deleting newly added rows even on a system species', async () => {
    const user = userEvent.setup()
    render(<TabShell traits={[darkvision]} entityCatalogLayer="system" />)

    await user.click(screen.getByRole('button', { name: /Add trait/i }))
    await user.click(await screen.findByRole('menuitem', { name: /Custom trait/i }))

    expect(screen.getByRole('button', { name: /Actions for Unnamed Trait/i })).toBeInTheDocument()
  })
})
