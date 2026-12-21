import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { FeatureTableRow } from './feature-table-row'

const featureTableRowSource = readFileSync(
  path.join(path.dirname(fileURLToPath(import.meta.url)), 'feature-table-row.tsx'),
  'utf8',
)

describe('FeatureTableRow', () => {
  it('renders a compact entity row and keeps the edit control clickable', async () => {
    const user = userEvent.setup()
    const onEdit = vi.fn()
    render(
      <FeatureTableRow
        title="Rage"
        metadata="2 columns · 5 level breakpoints"
        typeLabel="Level progression"
        onEdit={onEdit}
      />,
    )

    const title = screen.getByText('Rage')
    const row = title.closest('.ui-card')
    expect(row).toHaveClass('ui-card--compact', 'dash-entity-card')
    expect(row).not.toHaveClass('px-3', 'py-2.5')
    expect(screen.getByText('Level progression')).toBeInTheDocument()

    const edit = screen.getByRole('button', { name: 'Edit' })
    expect(edit).toHaveClass('ui-button--xs')
    expect(edit.querySelector('[data-icon="pencil"]')).toHaveClass('ui-icon--owner')
    await user.click(edit)
    expect(onEdit).toHaveBeenCalledOnce()
    expect(featureTableRowSource).not.toMatch(/\bActionButton\b/)
    expect(featureTableRowSource).not.toMatch(/<ActionButton[\s\S]*\bsize=/)
  })
})
