import { useCallback } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'

import type { CharacterBuilderDraft, CreateNpcRequestInput } from '@rpg/contracts'

import { ROUTES } from '@/app/routes'
import { PageLoadState } from '@/components/layout/page/page-load-state'

import { CharacterBuilderPageShell, CharacterBuilderShell } from '@/features/character'

import { useCampaignNpcBuildContext } from '../../hooks/use-campaign-build-context'
import {
  isCharacterBuilderDraftSubmitInput,
  type CharacterBuilderSubmitInput,
} from '../../lib/builder/character-builder-finalize.lib'
import { useCreateNpc } from '../hooks/use-create-npc'
import { NpcAuthoringGate } from '../components/npc-authoring-gate'

export type NpcCreateLocationState = {
  builderSeed?: CharacterBuilderDraft
}

export function NpcCreate() {
  const { campaignId = '' } = useParams<{ campaignId: string }>()
  const location = useLocation()
  const navigate = useNavigate()
  const locationState = location.state as NpcCreateLocationState | null
  const builderSeed = locationState?.builderSeed
  const { context, isPending, isError, error, refetch } = useCampaignNpcBuildContext(campaignId)
  const { mutateAsync: createNpc } = useCreateNpc()

  const catalog = isPending ? 'loading' : isError ? 'failed' : context ? 'ready' : 'loading'

  const submit = useCallback(
    async (input: CharacterBuilderSubmitInput) => {
      if (isCharacterBuilderDraftSubmitInput(input)) {
        throw new Error('Campaign NPC create expects a finalized NPC request payload.')
      }
      const npc = await createNpc({
        campaignId,
        input: input as CreateNpcRequestInput,
      })
      return { id: npc.character.id }
    },
    [campaignId, createNpc],
  )

  const onSubmitted = useCallback(
    (id: string) => {
      navigate(ROUTES.campaign.npcs.detail(campaignId, id))
    },
    [campaignId, navigate],
  )

  const onExit = useCallback(() => {
    navigate(ROUTES.campaign.npcs.list(campaignId))
  }, [campaignId, navigate])

  const handleSeedApplied = useCallback(() => {
    if (!locationState?.builderSeed) return
    navigate(location.pathname, { replace: true, state: null })
  }, [location.pathname, locationState?.builderSeed, navigate])

  return (
    <NpcAuthoringGate campaignId={campaignId}>
      <CharacterBuilderPageShell className="h-dvh">
        <PageLoadState
          isPending={isPending}
          isError={isError}
          errorLabel={error?.message}
          defaultErrorLabel="Could not load NPC builder."
          onRetry={() => {
            void refetch()
          }}
        >
          {context ? (
            <CharacterBuilderShell
              context={context}
              catalog={catalog}
              onCatalogRefetch={() => {
                void refetch()
              }}
              seed={builderSeed}
              onSeedApplied={handleSeedApplied}
              submit={submit}
              onSubmitted={onSubmitted}
              onExit={onExit}
            />
          ) : null}
        </PageLoadState>
      </CharacterBuilderPageShell>
    </NpcAuthoringGate>
  )
}
