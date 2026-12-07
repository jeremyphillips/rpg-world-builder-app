import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { CampaignListItem, ContentDeletionResult } from '@rpg/contracts'

import { campaignsQueryKey } from '@/features/campaign/hooks/use-campaigns'
import { invalidateCampaignCharacterControlQueries } from '@/features/campaign/lib/characters/invalidate-campaign-character-control-queries'

import { deleteCharacter, getCharacterRoutingContext } from '../api/character-client'
import { resolveCampaignIdsForPcDeleteInvalidation } from '../lib/resolve-campaign-ids-for-pc-delete-invalidation'
import { characterQueryKey } from './use-character'
import { charactersQueryKey } from './use-characters'

type DeleteCharacterMutationResult = ContentDeletionResult

type DeleteCharacterMutationVariables = string

async function deleteCharacterWithCampaignInvalidationContext(
  characterId: string,
  campaigns: CampaignListItem[] | undefined,
): Promise<{
  result: ContentDeletionResult
  characterId: string
  campaignIds: string[]
}> {
  const routingContext = await getCharacterRoutingContext(characterId).catch(() => undefined)
  const campaignIds = resolveCampaignIdsForPcDeleteInvalidation(
    characterId,
    campaigns,
    routingContext?.openCampaign?.id,
  )
  const result = await deleteCharacter(characterId)
  return { result, characterId, campaignIds }
}

/**
 * Delete a standalone PC and refresh character queries. Navigation is the
 * caller's responsibility.
 */
export function useDeleteCharacter() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (characterId: DeleteCharacterMutationVariables) =>
      deleteCharacterWithCampaignInvalidationContext(
        characterId,
        queryClient.getQueryData<CampaignListItem[]>(campaignsQueryKey),
      ),
    onSuccess: async ({ result, characterId, campaignIds }) => {
      if (result.status !== 'deleted') return
      void queryClient.invalidateQueries({ queryKey: charactersQueryKey })
      void queryClient.removeQueries({ queryKey: characterQueryKey(characterId) })
      await Promise.all(
        campaignIds.map((campaignId) =>
          invalidateCampaignCharacterControlQueries(queryClient, { campaignId, characterId }),
        ),
      )
      if (campaignIds.length === 0) {
        await queryClient.invalidateQueries({ queryKey: campaignsQueryKey })
      }
    },
  })
}

export type { DeleteCharacterMutationResult }
