import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import {
  createEmptyCharacterBuilderDraft,
  resolutionChoiceSets,
  resolutionChoiceSetStatuses,
} from '@rpg/contracts'
import { resolveCharacterBuildPreviewFixture } from '@/test/fixtures/character-build-preview'

import {
  createStandaloneBuilderContextFixture,
  createStandaloneBuilderCatalogIndexFixture,
} from '../../../../../lib/fixtures/character-builder-fixtures'
import { PREVIEW_RAIL_EMPTY_TEXT } from '@rpg/ui'

import { PREVIEW_UNNAMED_CHARACTER } from '../../../../../lib/builder-preview/preview-identity-summary'
import { CharacterBuilderPreviewRail } from '../preview-rail'
import { CharacterBuilderPreviewRailView } from '../internal/preview-rail-view'
import { projectBuilderPreviewRail } from '../../../../../lib/builder-preview/builder-preview-projection.lib'
import { BUILDER_PREVIEW_CHARACTER_SHEET_LABEL } from '../../../../../lib/builder-preview/builder-preview-rail-copy'

describe('CharacterBuilderPreviewRail', () => {
  const context = createStandaloneBuilderContextFixture()
  const catalogIndex = createStandaloneBuilderCatalogIndexFixture(context)
  const draft = createEmptyCharacterBuilderDraft()
  const { preview, resolution } = resolveCharacterBuildPreviewFixture(draft, context)
  const resolvedChoiceSets = resolutionChoiceSets(resolution) ?? []

  const railProps = {
    draft,
    context,
    catalogIndex,
    preview,
    resolution,
    currentStepId: 'identity' as const,
    canCreateCharacter: false,
    validationVisibleStepIds: [] as const,
    validationIssues: [] as const,
  }

  it('renders PreviewRail identity, sections, and footer from the shared projection', () => {
    render(<CharacterBuilderPreviewRail {...railProps} />)

    expect(screen.getByRole('heading', { name: 'Character preview' })).toBeInTheDocument()
    expect(screen.getByText(PREVIEW_UNNAMED_CHARACTER)).toBeInTheDocument()
    expect(screen.getByText(`Level 1 · ${PREVIEW_RAIL_EMPTY_TEXT}`)).toBeInTheDocument()
    expect(screen.getByText('Species')).toBeInTheDocument()
    expect(screen.getByText('Alignment')).toBeInTheDocument()
    expect(screen.getAllByText(PREVIEW_RAIL_EMPTY_TEXT, { exact: true })).toHaveLength(2)
    expect(screen.getByRole('heading', { name: 'Sections' })).toBeInTheDocument()
    expect(screen.getByText('Narrative')).toBeInTheDocument()
    expect(screen.getByText('Builder incomplete')).toBeInTheDocument()
  })

  it('renders the same projection in card and plain chrome', () => {
    const projection = projectBuilderPreviewRail({
      draft,
      context,
      catalogIndex,
      preview,
      resolvedChoiceSets,
      currentStepId: 'identity',
      manualOpenSection: null,
      canCreateCharacter: false,
      validationVisibleStepIds: [],
      validationIssues: [],
    })!

    const sharedViewProps = {
      projection,
      preview,
      draft,
      context,
      catalogIndex,
      resolvedChoiceSets,
      choiceSetStatuses: resolutionChoiceSetStatuses(resolution),
      openSectionId: projection.openSectionId,
      onOpenSectionChange: () => undefined,
    }

    const { unmount: unmountCard } = render(
      <CharacterBuilderPreviewRailView {...sharedViewProps} chrome="card" layout="fill" />,
    )
    expect(screen.getByText(PREVIEW_UNNAMED_CHARACTER)).toBeInTheDocument()
    expect(screen.getByText('Builder incomplete')).toBeInTheDocument()
    unmountCard()

    render(
      <CharacterBuilderPreviewRailView
        {...sharedViewProps}
        chrome="plain"
        layout="fill"
        hideHeader
      />,
    )
    expect(screen.queryByRole('heading', { name: 'Character preview' })).not.toBeInTheDocument()
    expect(screen.getByText(PREVIEW_UNNAMED_CHARACTER)).toBeInTheDocument()
    expect(screen.getByText('Builder incomplete')).toBeInTheDocument()
  })

  it('opens the character sheet preview from the rail footer action', async () => {
    const user = userEvent.setup()

    render(<CharacterBuilderPreviewRail {...railProps} />)

    await user.click(screen.getByRole('button', { name: BUILDER_PREVIEW_CHARACTER_SHEET_LABEL }))
    expect(
      screen.getByRole('dialog', { name: BUILDER_PREVIEW_CHARACTER_SHEET_LABEL }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { name: PREVIEW_UNNAMED_CHARACTER, level: 1 }),
    ).toBeInTheDocument()
  })
})
