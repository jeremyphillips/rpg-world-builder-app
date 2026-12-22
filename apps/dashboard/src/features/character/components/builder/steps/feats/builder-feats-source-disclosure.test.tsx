/** @vitest-environment jsdom */
import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import {
  createEmptyCharacterBuilderDraft,
  formatChooseFightingStyleFeatInFeatsMessage,
  formatChooseOriginFeatInFeatsMessage,
  resolveCharacterBuild,
} from '@rpg/contracts'

import { createFeatsStepContextFixture } from '../../../../lib/feats/feats-step.fixtures'
import { BuilderFeatsSourceDisclosure } from './builder-feats-source-disclosure'

describe('BuilderFeatsSourceDisclosure', () => {
  it('links human species summary to the Origin feat row', async () => {
    const user = userEvent.setup()
    const context = createFeatsStepContextFixture()
    const human = context.catalog.species.find((row) => row.slug === 'human')
    const fighter = context.catalog.classes.find((row) => row.slug === 'fighter')
    const resolution = resolveCharacterBuild(
      {
        ...createEmptyCharacterBuilderDraft(),
        species: { speciesId: human?.id },
        class: { classId: fighter?.id, level: 1 },
      },
      context,
    )
    if (resolution.catalog === 'unavailable') throw new Error('catalog unavailable')

    const onNavigateToStep = vi.fn()
    render(
      <BuilderFeatsSourceDisclosure
        resolution={resolution}
        groupId="origin"
        onNavigateToStep={onNavigateToStep}
      />,
    )

    const link = screen.getByRole('button', { name: formatChooseOriginFeatInFeatsMessage() })
    await user.click(link)
    expect(onNavigateToStep).toHaveBeenCalledWith(
      'feats',
      expect.objectContaining({ featsOccurrenceKey: expect.any(String) }),
    )
  })

  it('links fighter class summary to the Fighting Style feat row', async () => {
    const user = userEvent.setup()
    const context = createFeatsStepContextFixture()
    const human = context.catalog.species.find((row) => row.slug === 'human')
    const fighter = context.catalog.classes.find((row) => row.slug === 'fighter')
    const resolution = resolveCharacterBuild(
      {
        ...createEmptyCharacterBuilderDraft(),
        species: { speciesId: human?.id },
        class: { classId: fighter?.id, level: 1 },
      },
      context,
    )
    if (resolution.catalog === 'unavailable') throw new Error('catalog unavailable')

    const onNavigateToStep = vi.fn()
    render(
      <BuilderFeatsSourceDisclosure
        resolution={resolution}
        groupId="fighting-style"
        onNavigateToStep={onNavigateToStep}
      />,
    )

    const link = screen.getByRole('button', {
      name: formatChooseFightingStyleFeatInFeatsMessage(),
    })
    await user.click(link)
    expect(onNavigateToStep).toHaveBeenCalledWith(
      'feats',
      expect.objectContaining({ featsOccurrenceKey: expect.any(String) }),
    )
  })
})
