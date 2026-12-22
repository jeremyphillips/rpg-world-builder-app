import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type {
  CreateVocabularyCampaignEntryInput,
  UpdateVocabularyEntryInput,
  VocabularyOptionSetId,
} from '@rpg/contracts'
import {
  CREATURE_SIZE_SET_ID,
  CREATURE_TYPE_SET_ID,
  LANGUAGE_SET_ID,
  SENSE_SET_ID,
} from '@rpg/contracts'

import {
  createVocabularyEntry,
  getVocabularySet,
  removeVocabularyEntry,
  updateVocabularyEntry,
} from '../api/vocabulary-api'
import { vocabularyEntryUsageQueryKey } from './use-vocabulary-entry-usage'

export function vocabularySetQueryKey(campaignId: string, setId: VocabularyOptionSetId) {
  return ['campaigns', campaignId, 'vocabulary', setId] as const
}

/** Load a resolved vocabulary set with usage counts. */
export function useVocabularySet(
  campaignId: string | undefined,
  setId: VocabularyOptionSetId | undefined,
  enabled = true,
) {
  return useQuery({
    queryKey: campaignId && setId ? vocabularySetQueryKey(campaignId, setId) : [],
    queryFn: () => getVocabularySet(campaignId!, setId!),
    enabled: Boolean(campaignId && setId && enabled),
  })
}

export function useVocabularyMutations(campaignId: string, setId: VocabularyOptionSetId) {
  const queryClient = useQueryClient()
  const queryKey = vocabularySetQueryKey(campaignId, setId)

  function invalidateSet() {
    void queryClient.invalidateQueries({ queryKey })
  }

  function invalidateCreatureTypeRelatedQueries(entryId?: string) {
    if (setId !== CREATURE_TYPE_SET_ID) return
    for (const relatedSetId of [LANGUAGE_SET_ID, SENSE_SET_ID, CREATURE_SIZE_SET_ID]) {
      void queryClient.invalidateQueries({
        queryKey: ['campaigns', campaignId, 'vocabulary', relatedSetId],
      })
    }
    if (entryId) {
      void queryClient.invalidateQueries({
        queryKey: vocabularyEntryUsageQueryKey(campaignId, setId, entryId),
      })
    }
  }

  const createEntry = useMutation({
    mutationFn: (input: CreateVocabularyCampaignEntryInput) =>
      createVocabularyEntry(campaignId, input),
    onSuccess: (_data, variables) => {
      invalidateSet()
      if (variables.setId === CREATURE_TYPE_SET_ID) {
        invalidateCreatureTypeRelatedQueries(variables.id)
      }
    },
  })

  const patchEntry = useMutation({
    mutationFn: ({ entryId, input }: { entryId: string; input: UpdateVocabularyEntryInput }) =>
      updateVocabularyEntry(campaignId, setId, entryId, input),
    onSuccess: (_data, variables) => {
      invalidateSet()
      invalidateCreatureTypeRelatedQueries(variables.entryId)
    },
  })

  const deleteEntry = useMutation({
    mutationFn: (entryId: string) => removeVocabularyEntry(campaignId, setId, entryId),
    onSuccess: (_data, entryId) => {
      invalidateSet()
      invalidateCreatureTypeRelatedQueries(entryId)
    },
  })

  return { createEntry, patchEntry, deleteEntry, invalidateSet }
}
