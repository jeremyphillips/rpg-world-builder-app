import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Form, type FormItem } from '@rpg/ui/form'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { z } from 'zod'

import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { abilityPreviewIncompleteHint } from './ability-preview-incomplete-hint'
import { AbilityReferenceSelectControl } from './ability-reference-select-control'

const controlModuleSource = readFileSync(
  path.join(path.dirname(fileURLToPath(import.meta.url)), 'ability-reference-select-control.tsx'),
  'utf8',
)

type FixtureValues = {
  scores: Record<string, number | undefined>
  proficiencyBonus?: number
  source: {
    reference?: { kind: string; ability?: string }
    proficient?: boolean
  }
}

beforeAll(() => {
  if (!HTMLElement.prototype.hasPointerCapture) {
    HTMLElement.prototype.hasPointerCapture = () => false
    HTMLElement.prototype.setPointerCapture = () => {}
    HTMLElement.prototype.releasePointerCapture = () => {}
  }
  if (!HTMLElement.prototype.scrollIntoView) {
    HTMLElement.prototype.scrollIntoView = () => {}
  }
})

const schema = z.object({
  scores: z.record(z.string(), z.number().optional()).optional(),
  proficiencyBonus: z.number().optional(),
  source: z
    .object({
      reference: z.object({ kind: z.string(), ability: z.string().optional() }).optional(),
      proficient: z.boolean().optional(),
    })
    .optional(),
})

function renderControl(
  defaultValues: FixtureValues,
  options?: { onChangeScores?: (next: Record<string, number | undefined>) => void },
) {
  const fields: FormItem[] = [
    {
      kind: 'slot',
      composition: 'control',
      name: 'source.reference',
      boundNames: ['source.reference'],
      heading: { label: 'DC ability' },
      required: true,
      width: 'full',
      render: () => (
        <AbilityReferenceSelectControl
          name="source.reference"
          proficientName="source.proficient"
          role="save-dc"
          layout="save-dc"
          context={{
            kind: 'direct',
            abilityScoresPath: 'scores',
            proficiencyBonusPath: 'proficiencyBonus',
          }}
        />
      ),
    },
  ]

  render(
    <Form
      schema={schema}
      fields={fields}
      defaultValues={defaultValues}
      onSubmit={vi.fn()}
      footer={
        options?.onChangeScores
          ? (form) => (
              <button
                type="button"
                onClick={() => {
                  const next = { ...form.getValues('scores'), con: 10 }
                  form.setValue('scores', next)
                  options.onChangeScores?.(next)
                }}
              >
                Lower Constitution
              </button>
            )
          : undefined
      }
    />,
  )
}

describe('AbilityReferenceSelectControl', () => {
  it('does not own control-to-message spacing in the control module', () => {
    expect(controlModuleSource).not.toMatch(/\bgap-\d/)
    expect(controlModuleSource).not.toMatch(/\bspace-y-/)
    expect(controlModuleSource).not.toMatch(/fieldAnatomyStackVariants/)
    expect(controlModuleSource).not.toMatch(/ui-field-anatomy/)
  })

  it('renders incomplete preview guidance in the field message region', () => {
    renderControl({
      scores: { str: 10, dex: 10, int: 10, wis: 10, cha: 10 },
      source: { reference: { kind: 'ability', ability: 'constitution' } },
    })

    const hintText = abilityPreviewIncompleteHint('ability-score')
    const hint = screen.getByText(hintText)
    expect(hint.closest('[data-field-message-region]')).not.toBeNull()
    const combobox = screen.getByRole('combobox', { name: 'DC ability' })
    expect(combobox.closest('.gap-2')).toBeNull()
    expect(combobox.closest('.ui-field-anatomy')).toBeNull()
  })

  it('resolves save DC previews from direct context facts', async () => {
    const user = userEvent.setup()
    renderControl({
      scores: { con: 14, str: 10, dex: 10, int: 10, wis: 10, cha: 10 },
      proficiencyBonus: 3,
      source: { proficient: true },
    })

    await user.click(screen.getByRole('combobox', { name: 'DC ability' }))
    expect(await screen.findByRole('option', { name: /Constitution.*DC 13/ })).toBeInTheDocument()
    await user.click(await screen.findByRole('option', { name: /Constitution.*DC 13/ }))
    expect(screen.getByRole('combobox', { name: 'DC ability' })).toHaveTextContent('Constitution')
  })
})
