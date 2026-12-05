import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { createEmptyCharacterBuilderDraft } from '@rpg/contracts'

import { makeAuthMe, makeSessionUser } from '@/test/fixtures/session'

import { IdentityStep } from './identity-step'
import { identityStepTestContext } from './identity-step.fixtures'

import type * as ContentFeature from '@/features/content'
import type * as CampaignFeature from '@/features/campaign'

vi.mock('@/features/content', async (importOriginal) => {
  const actual = await importOriginal<typeof ContentFeature>()
  return {
    ...actual,
    useLocations: () => ({
      data: [],
      isPending: false,
      isError: false,
      error: null,
    }),
  }
})

vi.mock('@/features/auth', () => ({
  useSession: vi.fn(),
}))

import { useSession as useSessionFn } from '@/features/auth'

const useSession = vi.mocked(useSessionFn)

vi.mock('@/features/campaign', async (importOriginal) => {
  const actual = await importOriginal<typeof CampaignFeature>()
  return {
    ...actual,
    useCampaignCharacters: () => ({
      data: [],
      isPending: false,
      isError: false,
      error: null,
    }),
  }
})

describe('IdentityDraftSync', () => {
  beforeEach(() => {
    useSession.mockReturnValue({
      data: makeAuthMe(makeSessionUser({ id: 'user-test-1' })),
    } as ReturnType<typeof useSessionFn>)
  })

  it('seeds the form from an externally restored draft without clobbering the store', async () => {
    const applyFieldPatch = vi.fn()
    const emptyDraft = createEmptyCharacterBuilderDraft()
    const restoredDraft = {
      ...emptyDraft,
      identity: { name: 'Verna', narrative: { personalityTraits: ['Steady'] } },
    }

    const { rerender } = render(
      <IdentityStep
        context={identityStepTestContext}
        draft={emptyDraft}
        validationIssues={[]}
        applyFieldPatch={applyFieldPatch}
        onStepComplete={vi.fn()}
        onFormContinueValidationFailed={vi.fn()}
      />,
    )

    applyFieldPatch.mockClear()

    rerender(
      <IdentityStep
        context={identityStepTestContext}
        draft={restoredDraft}
        validationIssues={[]}
        applyFieldPatch={applyFieldPatch}
        onStepComplete={vi.fn()}
        onFormContinueValidationFailed={vi.fn()}
      />,
    )

    expect(await screen.findByDisplayValue('Verna')).toBeInTheDocument()
    expect(screen.getByDisplayValue('Steady')).toBeInTheDocument()

    await waitFor(() => {
      expect(applyFieldPatch).not.toHaveBeenCalledWith(
        expect.objectContaining({ identity: expect.objectContaining({ name: '' }) }),
      )
    })
  })

  it('mirrors user edits into the builder draft', async () => {
    const applyFieldPatch = vi.fn()
    const draft = createEmptyCharacterBuilderDraft()

    render(
      <IdentityStep
        context={identityStepTestContext}
        draft={draft}
        validationIssues={[]}
        applyFieldPatch={applyFieldPatch}
        onStepComplete={vi.fn()}
        onFormContinueValidationFailed={vi.fn()}
      />,
    )

    await userEvent.type(screen.getByRole('textbox', { name: /Character name/i }), 'Verna')

    await waitFor(() => {
      expect(applyFieldPatch).toHaveBeenCalledWith(
        expect.objectContaining({ identity: expect.objectContaining({ name: 'Verna' }) }),
      )
    })
  })

  it('preserves saved identity media when another identity field changes', async () => {
    const applyFieldPatch = vi.fn()
    const savedMedia = {
      revision: 1,
      images: [{ id: 'image-0', assetId: 'asset-0' }],
      roles: {},
    }
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      identity: {
        name: 'Verna',
        media: savedMedia,
      },
    }

    render(
      <IdentityStep
        context={identityStepTestContext}
        draft={draft}
        validationIssues={[]}
        applyFieldPatch={applyFieldPatch}
        onStepComplete={vi.fn()}
        onFormContinueValidationFailed={vi.fn()}
      />,
    )

    await userEvent.click(screen.getByRole('radio', { name: 'Female' }))

    await waitFor(() => {
      expect(applyFieldPatch).toHaveBeenCalledWith(
        expect.objectContaining({
          identity: expect.objectContaining({
            gender: 'female',
            media: savedMedia,
          }),
        }),
      )
    })
  })

  it('mirrors narrative ideal edits into the builder draft', async () => {
    const applyFieldPatch = vi.fn()
    const draft = createEmptyCharacterBuilderDraft()

    render(
      <IdentityStep
        context={identityStepTestContext}
        draft={draft}
        validationIssues={[]}
        applyFieldPatch={applyFieldPatch}
        onStepComplete={vi.fn()}
        onFormContinueValidationFailed={vi.fn()}
      />,
    )

    await userEvent.type(
      screen.getByPlaceholderText(/What principle drives your character/i),
      'Protect the weak.',
    )

    await waitFor(() => {
      expect(applyFieldPatch).toHaveBeenCalledWith(
        expect.objectContaining({
          identity: expect.objectContaining({
            narrative: expect.objectContaining({ ideals: ['Protect the weak.'] }),
          }),
        }),
      )
    })
  })
})
