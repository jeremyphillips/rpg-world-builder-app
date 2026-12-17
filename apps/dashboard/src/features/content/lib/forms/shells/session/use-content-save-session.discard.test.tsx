/**
 * @vitest-environment jsdom
 */
import { describe, expect, it } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { z } from 'zod'
import type { FormItem, FormValueSync } from '@rpg/ui/form'
import { buildClassSpellcastingValueSyncs } from '../../../../classes/lib/class-spellcasting-value-syncs'
import { Form } from '@rpg/ui/form'
import type { UseFormReturn } from 'react-hook-form'

import { CampaignAccessFormProvider } from '../../../campaign-access/campaign-access-form-context'
import { useContentSaveSession } from './use-content-save-session'
import { ArmorClassAuthoringProvider } from './armor-class-authoring-session'
import { useArmorClassAuthoringSession } from './armor-class-authoring-session.lib'
import type { ArmorClassRules } from '@rpg/contracts'

const schema = z.object({
  title: z.string(),
  driver: z.boolean(),
  derived: z.string(),
})

type Values = z.infer<typeof schema>

const fields: FormItem[] = [
  { type: 'text', name: 'title', label: 'Title' },
  { type: 'switch', name: 'driver', label: 'Driver' },
  { type: 'text', name: 'derived', label: 'Derived' },
]

const baseline: Values = { title: 'Baseline', driver: false, derived: 'idle' }

const valueSyncs: FormValueSync[] = [
  {
    dependsOn: ['driver'],
    apply: (values, changedKeys) => {
      if (!changedKeys.includes('driver')) return undefined
      return { derived: values.driver ? 'on' : 'idle' }
    },
  },
]

function DiscardFooter({ form }: { form: UseFormReturn<Values> }) {
  const actionState = useContentSaveSession({
    mode: 'edit',
    pending: false,
    form,
    onSubmit: async () => {},
  })

  return (
    <>
      <button type="button" disabled={actionState.discardDisabled} onClick={actionState.discard}>
        Discard changes
      </button>
      <span data-testid="has-unsaved">{String(actionState.hasUnsavedEdits)}</span>
    </>
  )
}

function ValueSyncDiscardHarness() {
  return (
    <CampaignAccessFormProvider>
      <Form
        schema={schema}
        fields={fields}
        defaultValues={baseline}
        valueSyncs={valueSyncs}
        onSubmit={() => undefined}
        footer={(form) => <DiscardFooter form={form} />}
      />
    </CampaignAccessFormProvider>
  )
}

const LIVE_AC_RULES: ArmorClassRules = { mode: 'natural', base: 15 }

function AcDiscardHarness() {
  const authoring = useArmorClassAuthoringSession(true, LIVE_AC_RULES)

  return (
    <CampaignAccessFormProvider>
      <ArmorClassAuthoringProvider value={authoring}>
        <Form
          schema={z.object({ title: z.string() })}
          fields={[{ type: 'text', name: 'title', label: 'Title' }]}
          defaultValues={{ title: 'Baseline' }}
          onSubmit={() => undefined}
          footer={(form) => <DiscardFooter form={form} />}
        />
        <button
          type="button"
          onClick={() => authoring.keepValues({ title: 'Kept' }, LIVE_AC_RULES)}
        >
          Arm save without dirty
        </button>
        <span data-testid="save-without-dirty">{String(authoring.saveWithoutDirty)}</span>
      </ArmorClassAuthoringProvider>
    </CampaignAccessFormProvider>
  )
}

const featureRowSchema = z.object({
  features: z.array(
    z.object({
      name: z.string(),
      description: z.string().optional(),
    }),
  ),
})

const featureRowFields: FormItem[] = [
  {
    kind: 'array',
    name: 'features',
    heading: { label: 'Features' },
    item: { variant: 'compact', headerVisibility: 'hidden' },
    fields: [
      { type: 'text', name: 'name', label: 'Feature name' },
      { type: 'text', name: 'description', label: 'Feature description' },
    ],
  },
]

function FeatureRowDiscardHarness() {
  return (
    <CampaignAccessFormProvider>
      <Form
        schema={featureRowSchema}
        fields={featureRowFields}
        defaultValues={{
          features: [{ name: 'Improved Critical', description: undefined }],
        }}
        onSubmit={() => undefined}
        footer={(form) => <DiscardFooter form={form} />}
      />
    </CampaignAccessFormProvider>
  )
}

describe('useContentSaveSession discard', () => {
  it('clears body dirty after late feature row edit', async () => {
    const user = userEvent.setup()
    render(<FeatureRowDiscardHarness />)

    await waitFor(() => {
      expect(screen.getByRole('textbox', { name: 'Feature description' })).toBeInTheDocument()
    })
    expect(screen.getByTestId('has-unsaved')).toHaveTextContent('false')

    await user.type(screen.getByRole('textbox', { name: 'Feature description' }), 'Edited')
    expect(screen.getByTestId('has-unsaved')).toHaveTextContent('true')

    await user.click(screen.getByRole('button', { name: 'Discard changes' }))

    await waitFor(() => {
      expect(screen.getByTestId('has-unsaved')).toHaveTextContent('false')
    })
  })

  it('clears body dirty after edit when valueSyncs are registered', async () => {
    const user = userEvent.setup()
    render(<ValueSyncDiscardHarness />)

    await waitFor(() => {
      expect(screen.getByTestId('has-unsaved')).toHaveTextContent('false')
    })

    await user.type(screen.getByRole('textbox', { name: 'Title' }), ' edited')
    expect(screen.getByTestId('has-unsaved')).toHaveTextContent('true')

    await user.click(screen.getByRole('button', { name: 'Discard changes' }))

    await waitFor(() => {
      expect(screen.getByTestId('has-unsaved')).toHaveTextContent('false')
    })
    expect(screen.getByRole('textbox', { name: 'Title' })).toHaveValue('Baseline')
    expect(screen.getByRole('textbox', { name: 'Derived' })).toHaveValue('idle')
  })

  it('clears body dirty after name-only edit when class spellcasting value syncs are registered', async () => {
    const user = userEvent.setup()
    const classSpellcastingSchema = z.object({
      name: z.string(),
      hasSpellcasting: z.boolean(),
      features: z.array(z.object({ name: z.string() })),
    })
    const classFields: FormItem[] = [
      { type: 'text', name: 'name', label: 'Name' },
      { type: 'switch', name: 'hasSpellcasting', label: 'Has spellcasting' },
    ]
    const fighterLikeDefaults = {
      name: 'Fighter',
      hasSpellcasting: true,
      features: [{ name: 'Spellcasting' }],
    }

    render(
      <CampaignAccessFormProvider>
        <Form
          schema={classSpellcastingSchema}
          fields={classFields}
          defaultValues={fighterLikeDefaults}
          valueSyncs={buildClassSpellcastingValueSyncs()}
          onSubmit={() => undefined}
          footer={(form) => <DiscardFooter form={form} />}
        />
      </CampaignAccessFormProvider>,
    )

    await waitFor(() => {
      expect(screen.getByTestId('has-unsaved')).toHaveTextContent('false')
    })

    await user.type(screen.getByRole('textbox', { name: 'Name' }), ' QA')
    expect(screen.getByTestId('has-unsaved')).toHaveTextContent('true')

    await user.click(screen.getByRole('button', { name: 'Discard changes' }))

    await waitFor(() => {
      expect(screen.getByTestId('has-unsaved')).toHaveTextContent('false')
    })
    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveValue('Fighter')
  })

  it('clears armor-class saveWithoutDirty on discard when sensitive', async () => {
    const user = userEvent.setup()
    render(<AcDiscardHarness />)

    await user.click(screen.getByRole('button', { name: 'Arm save without dirty' }))
    expect(screen.getByTestId('save-without-dirty')).toHaveTextContent('true')
    expect(screen.getByTestId('has-unsaved')).toHaveTextContent('true')

    await user.click(screen.getByRole('button', { name: 'Discard changes' }))

    await waitFor(() => {
      expect(screen.getByTestId('save-without-dirty')).toHaveTextContent('false')
    })
    expect(screen.getByTestId('has-unsaved')).toHaveTextContent('false')
  })
})
