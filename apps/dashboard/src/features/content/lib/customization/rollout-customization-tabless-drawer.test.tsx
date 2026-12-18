import type { OverlayChangeCounts, OverlayChangeSet } from '@rpg/contracts'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'

import { featFormDef } from '../../feats/lib/feat-form-def'
import { equipmentFormDef } from '../../equipment/lib/equipment-form-def'
import { skillProficiencyFormDef } from '../../skill-proficiencies/lib/skill-proficiency-form-def'
import { makeContentFormCtx } from '../fixtures/content-form-ctx'
import { CampaignChangesDrawer } from './components/campaign-changes-drawer'
import { collectTablessCustomizationCoveragePaths } from './customization-path-coverage.lib'
import { resolveCustomizationSections } from './resolve-customization-sections'

const tablessDrawerDefs = [
  { label: 'feats', def: featFormDef },
  { label: 'equipment', def: equipmentFormDef },
  { label: 'skill-proficiencies', def: skillProficiencyFormDef },
] as const

function countsForEntryCount(totalCount: number): OverlayChangeCounts {
  return {
    changedValueCount: totalCount,
    changedItemCount: 0,
    reorderedListCount: 0,
    addedItemCount: 0,
    removedItemCount: 0,
    totalCount,
  }
}

function singlePathChangeSet(path: string): OverlayChangeSet {
  return {
    entries: [
      {
        key: 'tabless-drawer',
        unit: 'value',
        kind: 'changed',
        path,
        seedValue: 'a',
        campaignValue: 'b',
      },
    ],
    diagnostics: { identityConflicts: [], orphanedSeedOverrides: [] },
  }
}

describe.each(tablessDrawerDefs)('rollout tabless Campaign changes drawer ($label)', ({ def }) => {
  it('renders entries under the summary card without section disclosure triggers (M8)', () => {
    const ctx = makeContentFormCtx()
    const paths = collectTablessCustomizationCoveragePaths(def, ctx)
    const path = paths[0]
    expect(path).toBeDefined()

    const sections = resolveCustomizationSections(def, ctx, singlePathChangeSet(path!))
    expect(sections[0]?.title).toBeUndefined()

    render(
      <MemoryRouter>
        <CampaignChangesDrawer
          open
          onOpenChange={vi.fn()}
          entityName="Sample"
          counts={countsForEntryCount(1)}
          sections={sections}
        />
      </MemoryRouter>,
    )

    expect(screen.queryByRole('button', { name: /modified/i })).toBeNull()
    expect(screen.getByText('Campaign changes')).toBeInTheDocument()
    expect(sections[0]?.entries[0]?.title).toBeTruthy()
    expect(screen.getByText(sections[0]!.entries[0]!.title)).toBeInTheDocument()
  })
})
