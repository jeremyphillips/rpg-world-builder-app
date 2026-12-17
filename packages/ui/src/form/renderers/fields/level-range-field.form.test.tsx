import { describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {
  buildLevelOptions,
  maxLevelSelectable,
  minLevelSelectable,
  type LevelRangeRow,
} from '@rpg/contracts'
import { z } from 'zod'

import { Form } from '../../shells/form.client'
import type { FormItem } from '../../field-config'
import {
  getFormSessionBaseline,
  useFormBodyUnsaved,
} from '../../session/form-session-baseline.client'
import type { Control, FieldValues } from 'react-hook-form'

const schema = z.object({
  tiers: z.array(
    z.object({
      minLevel: z.number(),
      maxLevel: z.number(),
    }),
  ),
})

type Values = z.infer<typeof schema>

const fields: FormItem[] = [
  {
    kind: 'array',
    item: { reorder: false },
    name: 'tiers',
    heading: { label: 'Tiers' },
    arrayPattern: { kind: 'levelRange', levelKeys: { min: 'minLevel', max: 'maxLevel' } },
    filterSelect: {
      dependsOn: [],
      filter: ({
        arrayItems,
        rowIndex,
        fieldName,
      }: {
        arrayItems: unknown[]
        rowIndex: number
        fieldName: string
      }) => {
        const rows = arrayItems as LevelRangeRow[]
        const row = rows[rowIndex]
        const rowMin = row?.minLevel ?? 1
        const effectiveMax = 20

        return buildLevelOptions(effectiveMax).map((option) => {
          const level = Number(option.value)
          const selectable =
            fieldName === 'minLevel'
              ? minLevelSelectable(rows, rowIndex, level, effectiveMax)
              : maxLevelSelectable(rows, rowIndex, level, rowMin, effectiveMax)

          return { ...option, disabled: !selectable }
        })
      },
    },
    fields: [
      {
        type: 'levelRange',
        name: 'minLevel',
        label: 'Level range',
        required: true,
        options: buildLevelOptions(20),
      },
    ],
  },
]

describe('LevelRangeField form integration', () => {
  it('late-registers missing max level defaults without marking the body unsaved', async () => {
    const rootLevelRangeFields: FormItem[] = [
      {
        type: 'levelRange',
        name: 'minLevel',
        label: 'Level range',
        defaultMaxValue: 4,
        options: buildLevelOptions(20),
      },
    ]
    const rootSchema = z.object({
      minLevel: z.number().optional(),
      maxLevel: z.number().optional(),
    })

    function Probe() {
      return <output data-dirty={String(useFormBodyUnsaved())} />
    }

    let captured: ReturnType<typeof getFormSessionBaseline> | undefined

    render(
      <Form
        schema={rootSchema}
        fields={rootLevelRangeFields}
        defaultValues={{ minLevel: 1 }}
        onSubmit={vi.fn()}
        footer={(form) => {
          captured = getFormSessionBaseline(form.control as unknown as Control<FieldValues>)
          return <Probe />
        }}
      />,
    )

    await waitFor(() => {
      expect(document.querySelector('[data-dirty]')?.getAttribute('data-dirty')).toBe('false')
      expect(captured?.baseline).toEqual({ minLevel: 1, maxLevel: 4 })
    })
  })

  it('submits tier level range values', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()

    render(
      <Form<Values>
        schema={schema}
        fields={fields}
        defaultValues={{ tiers: [{ minLevel: 1, maxLevel: 4 }] }}
        onSubmit={onSubmit}
        footer={<button type="submit">Save</button>}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Save' }))

    expect(onSubmit).toHaveBeenCalledWith(
      { tiers: [{ minLevel: 1, maxLevel: 4 }] },
      expect.anything(),
    )
  })
})
