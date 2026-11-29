import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { buildSeedDamageTypeVocabulary } from '@/features/vocabulary'

import { EquipmentInstanceEditorPropertyOnHitBody } from './equipment-instance-editor-property-on-hit-body'

describe('EquipmentInstanceEditorPropertyOnHitBody', () => {
  it('adds a damage row through the shared ordered-effect add menu', async () => {
    const user = userEvent.setup()
    const dispatch = vi.fn()

    render(
      <EquipmentInstanceEditorPropertyOnHitBody
        mode={{
          kind: 'propertyOnHit',
          propertyId: 'srd-cc-5.2.1:weapon-on-hit-effects',
          returnTo: 'propertyBrowse',
          formValues: {},
        }}
        dispatch={dispatch}
        damageTypeVocabulary={buildSeedDamageTypeVocabulary()}
      />,
    )

    expect(
      screen.getByText('Effects that apply when this attack hits, beyond its primary damage.'),
    ).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Add effect' }))
    await user.click(await screen.findByRole('menuitem', { name: 'Damage' }))
    expect(screen.getByRole('spinbutton', { name: 'Damage roll Number of dice' })).toHaveValue(1)
  })
})
