import { describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expectNoAxeViolations, itAxe } from '@rpg/ui/test-utils'

import {
  CHARACTER_RELATIONSHIP_DRAFT_NEW_CHARACTER_ENDPOINT,
  buildCharacterPreviewFromResolution,
  characterBuilderValidationMessages,
  createEmptyCharacterBuilderDraft,
  formatFieldMessage,
  resolutionChoiceSets,
  resolveCharacterBuild,
} from '@rpg/contracts'

import { createStandaloneFinalSubmitFixture } from '@/test/fixtures/character-build-preview'

import { createPopulatedStandaloneBuilderContextFixture } from '../../../../lib/fixtures/character-builder-fixtures'
import { getBuilderChromeCopy } from '../../../../lib/builder/builder-chrome-copy'
import { ReviewStep } from './review-step'
import { lanternGuild } from '../../../connections/picker/organization-picker-drawer.fixtures'

describe('ReviewStep', () => {
  const context = createPopulatedStandaloneBuilderContextFixture()
  const chrome = getBuilderChromeCopy('standalone_pc')

  it('shows blocking issues, required items, and advisory warnings', async () => {
    const user = userEvent.setup()
    const onNavigateToStep = vi.fn()

    const blockingDraft = {
      ...createEmptyCharacterBuilderDraft(),
      class: { classId: 'srd-cc-5.2.1:fighter', level: 1 as const },
    }

    const resolution = resolveCharacterBuild(blockingDraft, context)
    const preview = buildCharacterPreviewFromResolution(resolution)
    const skillChoiceSetLabel =
      resolutionChoiceSets(resolution)?.find(
        (choiceSet) => choiceSet.choiceType === 'skillProficiency',
      )?.label ?? 'Fighter Skills'

    render(
      <ReviewStep
        context={context}
        draft={blockingDraft}
        resolution={resolution}
        preview={preview}
        validationIssues={[
          {
            code: 'name_required',
            message: 'Enter a character name.',
            path: 'identity.name',
            stepId: 'identity',
          },
        ]}
        validationHeading={formatFieldMessage(
          characterBuilderValidationMessages.completeRequiredFields(),
        )}
        onNavigateToStep={onNavigateToStep}
      />,
    )

    expect(
      screen.getByText(
        formatFieldMessage(characterBuilderValidationMessages.completeRequiredFields()),
      ),
    ).toBeInTheDocument()
    const validationAlert = screen
      .getAllByRole('alert')
      .find((node) => within(node).queryByText('Enter a character name.'))
    expect(validationAlert).toBeDefined()
    expect(within(validationAlert!).queryByText('identity.name')).not.toBeInTheDocument()

    const requiredSection = screen.getByText('Required items').parentElement
    expect(requiredSection).toBeTruthy()
    expect(within(requiredSection!).getByText('Enter a character name.')).toBeInTheDocument()
    expect(screen.getByText('Required items')).toBeInTheDocument()
    expect(screen.getByText(skillChoiceSetLabel)).toBeInTheDocument()
    if (preview.warnings.length > 0) {
      expect(screen.getByText('Advisory notes')).toBeInTheDocument()
      for (const warning of preview.warnings) {
        expect(screen.getByText(warning)).toBeInTheDocument()
      }
    }
    expect(screen.queryByText('Name is not set.')).not.toBeInTheDocument()

    const proficiencyNavButtons = within(requiredSection!).getAllByRole('button', {
      name: 'Go to Proficiencies',
    })
    await user.click(proficiencyNavButtons[0]!)
    expect(onNavigateToStep).toHaveBeenCalledWith('proficiencies')
  })

  it('shows the ready message when validation passes', () => {
    const { context: submitContext, draft, resolution } = createStandaloneFinalSubmitFixture()

    render(
      <ReviewStep
        context={submitContext}
        draft={draft}
        preview={null}
        resolution={resolution}
        validationHeading={formatFieldMessage(
          characterBuilderValidationMessages.completeRequiredFields(),
        )}
        onNavigateToStep={vi.fn()}
      />,
    )

    expect(screen.getByText(chrome.reviewReadyMessage)).toBeInTheDocument()
  })

  it('shows selected organization names and domain labels', () => {
    const organizationContext = {
      ...context,
      catalog: { ...context.catalog, organizations: [lanternGuild] },
    }
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      relationshipEdges: [
        {
          id: 'edge-org-1',
          kind: 'organizationMembership' as const,
          characterId: CHARACTER_RELATIONSHIP_DRAFT_NEW_CHARACTER_ENDPOINT,
          organizationId: lanternGuild.id,
        },
      ],
    }

    render(
      <ReviewStep
        context={organizationContext}
        draft={draft}
        preview={null}
        resolution={resolveCharacterBuild(draft, organizationContext)}
        validationHeading={formatFieldMessage(
          characterBuilderValidationMessages.completeRequiredFields(),
        )}
        onNavigateToStep={vi.fn()}
      />,
    )

    expect(screen.getByText('Lantern Guild — Occupational')).toBeInTheDocument()
  })

  itAxe('has no axe accessibility violations', async () => {
    const { container } = render(
      <ReviewStep
        context={context}
        draft={createEmptyCharacterBuilderDraft()}
        preview={null}
        resolution={resolveCharacterBuild(createEmptyCharacterBuilderDraft(), context)}
        validationIssues={[
          {
            code: 'name_required',
            message: 'Enter a character name.',
            path: 'identity.name',
            stepId: 'identity',
          },
        ]}
        validationHeading={formatFieldMessage(
          characterBuilderValidationMessages.completeRequiredFields(),
        )}
        onNavigateToStep={vi.fn()}
      />,
    )

    await expectNoAxeViolations(container)
  })
})
