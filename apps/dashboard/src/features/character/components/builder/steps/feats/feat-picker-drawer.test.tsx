/** @vitest-environment jsdom */
import { describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { loadSeedFeats } from '@rpg/catalog/feats'
import { indexCharacterBuildCatalog, type FeatPickerItem } from '@rpg/contracts'

import { FeatPickerDrawer } from './feat-picker-drawer'

const catalogIndex = indexCharacterBuildCatalog({
  species: [],
  classes: [],
  subclasses: [],
  spells: [],
  equipment: [],
  skillProficiencies: [],
  organizations: [],
  feats: loadSeedFeats('srd-cc-5.2.1'),
  languages: [],
})

function buildItem(featId: string, disabledReason?: string): FeatPickerItem {
  const feat = catalogIndex.featsById.get(featId)
  if (!feat) throw new Error(`missing feat ${featId}`)
  const ineligible = disabledReason !== undefined
  return {
    featId,
    label: feat.name,
    feat,
    state: {
      isAvailable: true,
      isRecommended: false,
      disabledReasons: disabledReason ? [disabledReason] : [],
      isAlreadySelected: false,
      isSelectionFull: false,
      canSelect: !ineligible,
    },
  }
}

describe('FeatPickerDrawer', () => {
  it('shows Eligible and All tabs when the pool includes ineligible entries', async () => {
    const user = userEvent.setup()
    const items = [
      buildItem('srd-cc-5.2.1:alert'),
      buildItem('srd-cc-5.2.1:defense', 'Requires Fighting Style Feature'),
    ]

    render(
      <FeatPickerDrawer
        open
        onOpenChange={vi.fn()}
        title="Choose General Feat"
        description="Fighter class"
        items={items}
        selectedIds={[]}
        replaceMode={false}
        showsEligibleAll
        pendingAcquisition={null}
        onAcquire={vi.fn()}
        onRelease={vi.fn()}
        onApplyPendingConfiguration={vi.fn()}
        onCancelPendingAcquisition={vi.fn()}
      />,
    )

    const dialog = screen.getByRole('dialog')
    expect(within(dialog).getByRole('tab', { name: /Eligible/i })).toBeInTheDocument()
    expect(within(dialog).getByRole('tab', { name: /^All/i })).toBeInTheDocument()
    await user.click(within(dialog).getByRole('tab', { name: /^All/i }))
    expect(within(dialog).getByText('Defense')).toBeInTheDocument()
  })
})
