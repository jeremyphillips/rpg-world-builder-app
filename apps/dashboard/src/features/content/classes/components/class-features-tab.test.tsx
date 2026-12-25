import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useEffect } from 'react'
import { useFormContext, type UseFormReturn } from 'react-hook-form'
import { describe, expect, it, vi } from 'vitest'

import { TestFormShell } from '@/test/form-shell'
import { makeContentFormCtx } from '../../lib/fixtures/content-form-ctx'
import type { ContentFormCtx } from '../../lib/forms/registry/content-form-registry'
import { ClassFeaturesTab } from './class-features-tab'

vi.mock('@rpg/ui/form', async (importOriginal) => {
  const { stubUiFormItems } = await import('@/test/mocks/ui-form')
  return stubUiFormItems(importOriginal)
})

type Feature = {
  id?: string
  kind?: string
  name: string
  level: number
  description: string
  grantGroups: never[]
  available?: boolean
}

function FormApiCapture({ onReady }: { onReady: (form: UseFormReturn) => void }) {
  const form = useFormContext()

  useEffect(() => {
    onReady(form)
  }, [form, onReady])

  return null
}

function TabShell({
  features = [] as Feature[],
  entityCatalogLayer,
  persistedIdentityRowIdsByPath,
  formCtx = {},
  onFormReady,
}: {
  features?: Feature[]
  entityCatalogLayer?: ContentFormCtx['entityCatalogLayer']
  persistedIdentityRowIdsByPath?: ContentFormCtx['persistedIdentityRowIdsByPath']
  formCtx?: ContentFormCtx
  onFormReady?: (form: UseFormReturn) => void
}) {
  return (
    <TestFormShell defaultValues={{ features }}>
      {onFormReady ? <FormApiCapture onReady={onFormReady} /> : null}
      <ClassFeaturesTab
        formCtx={{ entityCatalogLayer, persistedIdentityRowIdsByPath, ...formCtx }}
      />
    </TestFormShell>
  )
}

function readListFeatureTitles(): string[] {
  const list = within(screen.getByRole('navigation', { name: 'Features' }))
  return list.getAllByRole('listitem').map((item) => {
    const button = within(item).getByRole('button')
    return button.textContent?.replace(/\s+/g, ' ').trim() ?? ''
  })
}

const rage: Feature = {
  kind: 'custom',
  id: 'f1',
  name: 'Rage',
  level: 1,
  description: '',
  grantGroups: [],
}
const unarmored: Feature = {
  kind: 'custom',
  id: 'f2',
  name: 'Unarmored Defense',
  level: 1,
  description: '',
  grantGroups: [],
}

async function deleteViaOverflow(user: ReturnType<typeof userEvent.setup>, title: string) {
  await user.click(screen.getByRole('button', { name: new RegExp(`Actions for ${title}`, 'i') }))
  await user.click(screen.getByRole('menuitem', { name: /Delete feature/i }))
}

describe('ClassFeaturesTab', () => {
  it('shows the empty state when there are no features', () => {
    render(<TabShell />)
    expect(screen.getByText(/No features added\./i)).toBeInTheDocument()
    expect(screen.getByText(/Select a feature to edit/i)).toBeInTheDocument()
  })

  it('adds a feature and selects it in the detail panel', async () => {
    const user = userEvent.setup()
    render(<TabShell />)

    await user.click(screen.getByRole('button', { name: /Add feature/i }))
    await user.click(screen.getByRole('menuitem', { name: /Custom feature/i }))

    expect(
      within(screen.getByRole('navigation', { name: 'Features' })).getByRole('button', {
        name: /Unnamed Feature/i,
      }),
    ).toBeInTheDocument()
    expect(screen.getAllByText('features.0').length).toBeGreaterThan(0)
  })

  it('renders structured meta for each row', () => {
    render(<TabShell features={[rage]} persistedIdentityRowIdsByPath={{ features: ['f1'] }} />)
    const list = within(screen.getByRole('navigation', { name: 'Features' }))
    expect(list.getByText('Level 1')).toBeInTheDocument()
    expect(list.queryByText(/Homebrew/)).not.toBeInTheDocument()
    expect(list.queryByText(/System/)).not.toBeInTheDocument()
  })

  it('selects another feature when its row is clicked', async () => {
    const user = userEvent.setup()
    render(<TabShell features={[rage, unarmored]} />)

    await user.click(
      within(screen.getByRole('navigation', { name: 'Features' })).getByRole('button', {
        name: /Unarmored Defense/i,
      }),
    )
    expect(screen.getAllByText('features.1').length).toBeGreaterThan(0)
  })

  it('confirms deletion through the dialog and removes the row', async () => {
    const user = userEvent.setup()
    render(<TabShell features={[rage]} entityCatalogLayer="homebrew" />)

    await deleteViaOverflow(user, 'Rage')
    expect(screen.getByRole('alertdialog')).toHaveTextContent('Delete feature?')

    await user.click(screen.getByRole('button', { name: /^Delete$/ }))

    await waitFor(() => {
      expect(screen.getByText(/No features added\./i)).toBeInTheDocument()
    })
  })

  it('locks system features on a system class without provenance captions', async () => {
    const user = userEvent.setup()
    render(
      <TabShell
        features={[rage]}
        entityCatalogLayer="system"
        persistedIdentityRowIdsByPath={{ features: ['f1'] }}
        formCtx={{ embeddedSystemOriginRowIds: { features: ['f1'] } }}
      />,
    )

    expect(screen.queryByText(/^System$/)).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /Actions for Rage/i }))
    expect(screen.getByRole('menuitem', { name: /Duplicate feature/i })).toBeInTheDocument()
    expect(screen.queryByRole('menuitem', { name: /Delete feature/i })).not.toBeInTheDocument()
  })

  it('allows deleting newly added rows even on a system class', async () => {
    const user = userEvent.setup()
    render(<TabShell features={[rage]} entityCatalogLayer="system" />)

    await user.click(screen.getByRole('button', { name: /Add feature/i }))
    await user.click(screen.getByRole('menuitem', { name: /Custom feature/i }))

    expect(screen.getByRole('button', { name: /Actions for Unnamed Feature/i })).toBeInTheDocument()
  })

  it('renders stable availability counts on the list rail', () => {
    render(<TabShell features={[rage, { ...unarmored, id: 'f2', available: false }]} />)

    expect(screen.getByText(/1 unavailable/)).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Show all campaign availability states' }),
    ).toBeInTheDocument()
  })

  it('exposes campaign availability controls for an available feature row', async () => {
    const user = userEvent.setup()
    render(<TabShell features={[rage]} />)

    await user.click(screen.getByRole('button', { name: /Actions for Rage/i }))
    expect(screen.getByRole('switch', { name: 'Available in campaign' })).toBeInTheDocument()
  })

  it('does not reorder level peers when selecting a feature at a different level', async () => {
    const user = userEvent.setup()
    const weaponMastery: Feature = {
      kind: 'custom',
      id: 'f3',
      name: 'Weapon Mastery',
      level: 1,
      description: '',
      grantGroups: [],
    }
    const dangerSense: Feature = {
      kind: 'custom',
      id: 'f4',
      name: 'Danger Sense',
      level: 2,
      description: '',
      grantGroups: [],
    }
    const recklessAttack: Feature = {
      kind: 'custom',
      id: 'f5',
      name: 'Reckless Attack',
      level: 2,
      description: '',
      grantGroups: [],
    }

    render(<TabShell features={[rage, unarmored, weaponMastery, dangerSense, recklessAttack]} />)

    const list = within(screen.getByRole('navigation', { name: 'Features' }))

    await user.click(list.getByRole('button', { name: /Weapon Mastery/i }))
    await user.click(list.getByRole('button', { name: /Danger Sense/i }))

    expect(readListFeatureTitles().join('|')).toMatch(/Danger Sense.*Reckless Attack/)
  })

  it('reorders the selected feature after its level is edited', async () => {
    const user = userEvent.setup()
    let formApi: UseFormReturn | undefined

    render(
      <TabShell
        features={[
          { kind: 'custom', id: 'f1', name: 'A', level: 1, description: '', grantGroups: [] },
          { kind: 'custom', id: 'f2', name: 'B', level: 12, description: '', grantGroups: [] },
          { kind: 'custom', id: 'f3', name: 'C', level: 1, description: '', grantGroups: [] },
        ]}
        onFormReady={(form) => {
          formApi = form
        }}
      />,
    )

    const list = within(screen.getByRole('navigation', { name: 'Features' }))

    await user.click(list.getByRole('button', { name: /Level 12 B/i }))
    formApi!.setValue('features.1.level', 1, { shouldDirty: true, shouldTouch: true })

    await waitFor(() => {
      expect(formApi!.getValues('features').map((row: Feature) => row.name)).toEqual([
        'A',
        'C',
        'B',
      ])
    })
  })

  it('shows availability alert for subclass-choice rows when subclassing is disabled', () => {
    const subclassChoice: Feature = {
      kind: 'subclass-choice',
      id: 'fighter-subclass',
      name: 'Fighter Subclass',
      level: 3,
      description: '',
      grantGroups: [],
    }

    render(
      <TabShell
        features={[subclassChoice]}
        formCtx={makeContentFormCtx({ campaignRules: { subclassing: { enabled: false } } })}
      />,
    )

    expect(screen.getByText(/Subclass choices are disabled/i)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Enable subclasses' })).toHaveAttribute(
      'href',
      '/campaigns/camp_1/homebrew/rules-config/character-configuration#subclasses',
    )
  })
})
