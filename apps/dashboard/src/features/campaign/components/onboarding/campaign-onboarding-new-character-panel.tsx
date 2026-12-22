import { useCallback } from 'react'
import { useNavigate } from 'react-router-dom'

import {
  resolveCampaignCharacterAssignmentNavigationCharacterId,
  type CampaignOnboardingIncompleteContext,
} from '@rpg/contracts'
import { Heading, Text } from '@rpg/ui'

import { ROUTES } from '@/app/routes'
import { PageLoadState } from '@/components/layout/page/page-load-state'
import { useSession } from '@/features/auth'
import {
  CharacterBuilderPageShell,
  CharacterBuilderShell,
  useCampaignPcOnboardingBuildContext,
} from '@/features/character'
import {
  isCharacterBuilderDraftSubmitInput,
  type CharacterBuilderSubmitInput,
} from '@/features/character'

import { useCompleteCampaignOnboarding } from '@/features/campaign'

export function CampaignOnboardingNewCharacterPanel({
  context,
  campaignId,
  onBack,
}: {
  context: CampaignOnboardingIncompleteContext
  campaignId: string
  onBack: () => void
}) {
  const navigate = useNavigate()
  const { data: session } = useSession()
  const {
    context: buildContext,
    isPending,
    isError,
    error,
    refetch,
  } = useCampaignPcOnboardingBuildContext(campaignId, session?.user.id)
  const { mutateAsync: completeCampaignOnboarding } = useCompleteCampaignOnboarding(campaignId)

  const catalog = isPending ? 'loading' : isError ? 'failed' : buildContext ? 'ready' : 'loading'

  const submit = useCallback(
    async (input: CharacterBuilderSubmitInput) => {
      if (!isCharacterBuilderDraftSubmitInput(input)) {
        throw new Error('Campaign onboarding expects a builder draft submit payload.')
      }
      const result = await completeCampaignOnboarding({
        source: 'new',
        draft: input.draft,
      })
      const characterId = resolveCampaignCharacterAssignmentNavigationCharacterId(result)
      if (!characterId) {
        throw new Error('Could not resolve the campaign character after onboarding.')
      }
      return { id: characterId }
    },
    [completeCampaignOnboarding],
  )

  const onSubmitted = useCallback(
    (characterId: string) => {
      navigate(ROUTES.campaign.characters.detail(campaignId, characterId))
    },
    [campaignId, navigate],
  )

  return (
    <>
      <CharacterBuilderPageShell
        className="h-dvh"
        heading={
          <div className="mb-4 flex shrink-0 flex-col gap-1">
            <Heading variant="section" as="h2">
              {context.campaign.name}
            </Heading>
            <Text variant="muted">Campaign starting level: {context.startingLevel}</Text>
          </div>
        }
      >
        <PageLoadState
          isPending={isPending}
          isError={isError}
          errorLabel={error?.message}
          defaultErrorLabel="Could not load character builder."
          onRetry={() => {
            void refetch()
          }}
        >
          {buildContext ? (
            <CharacterBuilderShell
              context={buildContext}
              catalog={catalog}
              onCatalogRefetch={() => {
                void refetch()
              }}
              submit={submit}
              onSubmitted={onSubmitted}
              onExit={onBack}
            />
          ) : null}
        </PageLoadState>
      </CharacterBuilderPageShell>
    </>
  )
}
