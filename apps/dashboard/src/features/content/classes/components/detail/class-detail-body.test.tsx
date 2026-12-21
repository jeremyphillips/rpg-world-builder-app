import { describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { skillSlugsFromClassChoices } from '@rpg/contracts'

import { CLASS_SECTION_LABELS, CLASS_STAT_LABELS } from '@/features/content'

vi.mock('@/features/campaign', () => ({
  useCanManageCampaign: vi.fn(() => false),
}))

import { pickSkillProficiency } from '../../../lib/fixtures/pick'
import { FIGHTER, SUBCLASSES_FOR_FIGHTER } from '../../fixtures'
import { buildClassDetailViewModel } from '../../lib/class-display'
import { ClassDetailBody } from './class-detail-body'

const vocabulary = {
  resolveEquipmentLabel: (slug: string) => slug,
}

describe('ClassDetailBody', () => {
  it('renders view-model identity without edit or usage chrome', () => {
    const skillProficiencies = skillSlugsFromClassChoices(FIGHTER).map((slug) =>
      pickSkillProficiency(slug),
    )

    render(
      <MemoryRouter>
        <ClassDetailBody
          name={FIGHTER.name}
          displayFallback="generic"
          imageName={FIGHTER.name}
          viewModel={buildClassDetailViewModel(FIGHTER, vocabulary, { surface: 'content-detail' })}
          subclasses={SUBCLASSES_FOR_FIGHTER}
          subclassingEnabled
          campaignId="camp_1"
          skillProficiencies={skillProficiencies}
          skillsPending={false}
          vocabulary={vocabulary}
        />
      </MemoryRouter>,
    )

    expect(screen.getByRole('heading', { name: FIGHTER.name })).toBeInTheDocument()
    expect(screen.getByText(CLASS_STAT_LABELS.hitDie)).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Subclass Choice' })).toBeInTheDocument()
    expect(screen.getByText(/^You gain a Fighter subclass of your choice\./)).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { name: CLASS_SECTION_LABELS.proficiencies }),
    ).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /edit/i })).not.toBeInTheDocument()
  })

  it('registers subclasses in the in-page nav when subclassing is enabled', async () => {
    const skillProficiencies = skillSlugsFromClassChoices(FIGHTER).map((slug) =>
      pickSkillProficiency(slug),
    )

    render(
      <MemoryRouter>
        <ClassDetailBody
          name={FIGHTER.name}
          displayFallback="generic"
          imageName={FIGHTER.name}
          viewModel={buildClassDetailViewModel(FIGHTER, vocabulary, { surface: 'content-detail' })}
          subclasses={SUBCLASSES_FOR_FIGHTER}
          subclassingEnabled
          campaignId="camp_1"
          skillProficiencies={skillProficiencies}
          skillsPending={false}
          vocabulary={vocabulary}
        />
      </MemoryRouter>,
    )

    expect(screen.getByRole('navigation', { name: 'On this page sections' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Subclasses' })).toBeInTheDocument()

    const subclassesNav = screen.getByRole('link', { name: 'Subclasses' })
    subclassesNav.click()

    await waitFor(() => {
      expect(screen.getByRole('link', { name: 'Champion' })).toBeInTheDocument()
    })
  })

  it('shows subclasses pending and the initial load error', () => {
    const viewModel = buildClassDetailViewModel(FIGHTER, vocabulary, { surface: 'content-detail' })
    const { rerender } = render(
      <MemoryRouter>
        <ClassDetailBody
          name={FIGHTER.name}
          displayFallback="generic"
          imageName={FIGHTER.name}
          viewModel={viewModel}
          subclasses={[]}
          subclassesPending
          subclassingEnabled
          campaignId="camp_1"
          skillProficiencies={[]}
          skillsPending={false}
          vocabulary={vocabulary}
        />
      </MemoryRouter>,
    )

    expect(screen.getByRole('heading', { name: 'Subclasses' })).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('Loading…')

    rerender(
      <MemoryRouter>
        <ClassDetailBody
          name={FIGHTER.name}
          displayFallback="generic"
          imageName={FIGHTER.name}
          viewModel={viewModel}
          subclasses={[]}
          subclassesLoadingError
          subclassingEnabled
          campaignId="camp_1"
          skillProficiencies={[]}
          skillsPending={false}
          vocabulary={vocabulary}
        />
      </MemoryRouter>,
    )

    expect(screen.getByRole('alert')).toHaveTextContent('Could not load subclasses.')
    expect(screen.queryByRole('link', { name: 'Champion' })).not.toBeInTheDocument()
  })

  it('omits subclasses when the snapshot is empty, including after that empty list fails to refetch', () => {
    render(
      <MemoryRouter>
        <ClassDetailBody
          name={FIGHTER.name}
          displayFallback="generic"
          imageName={FIGHTER.name}
          viewModel={buildClassDetailViewModel(FIGHTER, vocabulary, { surface: 'content-detail' })}
          subclasses={[]}
          subclassesPending={false}
          subclassesLoadingError={false}
          subclassingEnabled
          campaignId="camp_1"
          skillProficiencies={[]}
          skillsPending={false}
          vocabulary={vocabulary}
        />
      </MemoryRouter>,
    )

    expect(screen.queryByRole('heading', { name: 'Subclasses' })).not.toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
})
