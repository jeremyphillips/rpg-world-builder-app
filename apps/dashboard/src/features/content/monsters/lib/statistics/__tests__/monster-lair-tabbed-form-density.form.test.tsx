/**
 * @vitest-environment jsdom
 */
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeAll, describe, expect, it } from 'vitest'
import { z } from 'zod'

import { TabbedForm, type FormItem, type TabbedFormTab } from '@rpg/ui/form'

import {
  MONSTER_ADD_IN_LAIR_XP_LABEL,
  MONSTER_HAS_LAIR_ENHANCEMENTS_LABEL,
  MONSTER_LAIR_EXPERIENCE_CUSTOM_LABEL,
  MONSTER_LAIR_EXPERIENCE_MODE_CUSTOM,
  MONSTER_LAIR_EXPERIENCE_MODE_LABEL,
} from '../monster-statistics-form-labels'
import { monsterLairFormFields } from '../monster-lair-form-fields'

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

const lairDensitySchema = z.object({
  challengeRating: z.string().optional(),
  lair: z
    .object({
      enabled: z.boolean().optional(),
      experience: z
        .object({
          mode: z.enum(['suggested', 'custom']).optional(),
          value: z.number().optional(),
        })
        .optional(),
    })
    .optional(),
  traits: z.array(z.object({ name: z.string() })).optional(),
})

function lairStatisticsTabFields(): FormItem[] {
  return [
    ...monsterLairFormFields(),
    {
      kind: 'array',
      name: 'traits',
      heading: { label: 'Traits' },
      fields: [{ type: 'text', name: 'name', label: 'Trait name' }],
      addAction: { label: 'Add trait' },
    },
  ]
}

const lairTabs: TabbedFormTab[] = [
  {
    id: 'statistics',
    label: 'Statistics',
    fields: lairStatisticsTabFields(),
  },
]

function LairTabbedHarness() {
  return (
    <TabbedForm
      schema={lairDensitySchema}
      tabs={lairTabs}
      defaultValues={{
        challengeRating: '21',
        lair: { enabled: true },
        traits: [{ name: '' }],
      }}
      onSubmit={() => undefined}
    />
  )
}

describe('monster lair fields through TabbedForm density', () => {
  it('inherits comfortable shell density for lair switch and experience controls', async () => {
    const user = userEvent.setup()
    render(<LairTabbedHarness />)

    expect(
      screen.getByLabelText(MONSTER_HAS_LAIR_ENHANCEMENTS_LABEL).closest('.gap-6'),
    ).toBeTruthy()

    await user.click(screen.getByRole('button', { name: MONSTER_ADD_IN_LAIR_XP_LABEL }))

    await waitFor(() => {
      expect(
        screen.getByRole('combobox', { name: MONSTER_LAIR_EXPERIENCE_MODE_LABEL }),
      ).toHaveClass('ui-field-control--md')
    })

    const experienceGroupLegend = screen.getByText(MONSTER_LAIR_EXPERIENCE_MODE_LABEL)
    const fieldScaleGroup = experienceGroupLegend.closest('fieldset')
    expect(fieldScaleGroup).toBeTruthy()

    await user.click(screen.getByRole('combobox', { name: MONSTER_LAIR_EXPERIENCE_MODE_LABEL }))
    await user.click(
      within(document.body).getByRole('option', { name: MONSTER_LAIR_EXPERIENCE_MODE_CUSTOM }),
    )

    const customXp = await screen.findByRole('spinbutton', {
      name: MONSTER_LAIR_EXPERIENCE_CUSTOM_LABEL,
    })
    expect(customXp).toHaveClass('ui-field-control--numeric')
    expect(customXp.closest('[data-field-presentation-size="md"]')).toBeTruthy()

    expect(screen.getByRole('textbox', { name: 'Trait name' })).toHaveClass('ui-field-control--sm')
  })
})
