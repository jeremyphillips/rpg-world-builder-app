import { useCallback, useEffect, useRef, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
  ABILITY_SCORE_MIN,
  CHARACTER_ABILITY_SCORE_MAX,
  type Ability,
  type CampaignCharacterGetResponse,
} from '@rpg/contracts'

import type { CharacterDetailAbilityScoreEditor } from '@/features/character'

import { patchCampaignCharacterAbilityScore } from '../api/campaign-character-client'
import { campaignCharacterQueryKey } from './use-campaign-character'

const EMPTY_ABILITY_SCORES: Partial<Record<Ability, number>> = {}

function areAbilityScoresEqual(
  left: Partial<Record<Ability, number>>,
  right: Partial<Record<Ability, number>>,
): boolean {
  const leftKeys = Object.keys(left) as Ability[]
  const rightKeys = Object.keys(right) as Ability[]
  if (leftKeys.length !== rightKeys.length) {
    return false
  }
  return leftKeys.every((key) => left[key] === right[key])
}

export function useCampaignCharacterAbilityScoreEditor(
  campaignId: string | undefined,
  characterId: string | undefined,
  initialAbilityScores: Partial<Record<Ability, number>> = EMPTY_ABILITY_SCORES,
): CharacterDetailAbilityScoreEditor | undefined {
  const queryClient = useQueryClient()
  const [abilityScores, setAbilityScores] =
    useState<Partial<Record<Ability, number>>>(initialAbilityScores)
  const syncedInitialAbilityScoresRef = useRef(initialAbilityScores)
  const syncedCharacterIdRef = useRef(characterId)
  const [pendingAbilities, setPendingAbilities] = useState<Set<Ability>>(() => new Set())
  const [commitErrors, setCommitErrors] = useState<Partial<Record<Ability, string>>>({})
  const requestGenerationRef = useRef<Partial<Record<Ability, number>>>({})

  useEffect(() => {
    if (!characterId) {
      return
    }

    const characterChanged = syncedCharacterIdRef.current !== characterId
    const scoresChanged = !areAbilityScoresEqual(
      initialAbilityScores,
      syncedInitialAbilityScoresRef.current,
    )

    if (!characterChanged && !scoresChanged) {
      return
    }

    if (characterChanged) {
      syncedCharacterIdRef.current = characterId
    }
    if (scoresChanged) {
      syncedInitialAbilityScoresRef.current = initialAbilityScores
      setAbilityScores(initialAbilityScores)
    }

    setCommitErrors({})
    setPendingAbilities(() => new Set())
  }, [characterId, initialAbilityScores])

  const mutation = useMutation({
    mutationFn: (input: { ability: Ability; score: number; generation: number }) =>
      patchCampaignCharacterAbilityScore(campaignId!, characterId!, {
        ability: input.ability,
        score: input.score,
      }),
    onSuccess: (response: CampaignCharacterGetResponse, variables) => {
      if (campaignId && characterId) {
        queryClient.setQueryData(campaignCharacterQueryKey(campaignId, characterId), response)
      }
      if (requestGenerationRef.current[variables.ability] === variables.generation) {
        setAbilityScores(response.character.abilityScores)
      }
    },
  })

  const onCommit = useCallback(
    async (ability: Ability, score: number) => {
      if (!campaignId || !characterId) return
      if (score < ABILITY_SCORE_MIN || score > CHARACTER_ABILITY_SCORE_MAX) return
      if (abilityScores[ability] === score) return

      const generation = (requestGenerationRef.current[ability] ?? 0) + 1
      requestGenerationRef.current[ability] = generation
      const previousScore = abilityScores[ability]

      setCommitErrors((current) => {
        if (!current[ability]) return current
        const next = { ...current }
        delete next[ability]
        return next
      })
      setAbilityScores((current) => ({ ...current, [ability]: score }))
      setPendingAbilities((current) => new Set(current).add(ability))

      try {
        await mutation.mutateAsync({ ability, score, generation })
      } catch (error) {
        const message =
          error instanceof Error && error.message.length > 0
            ? error.message
            : 'Could not update ability score.'
        if (requestGenerationRef.current[ability] === generation) {
          setAbilityScores((current) => ({
            ...current,
            [ability]: previousScore,
          }))
          setCommitErrors((current) => ({
            ...current,
            [ability]: message,
          }))
        }
      } finally {
        setPendingAbilities((current) => {
          const next = new Set(current)
          next.delete(ability)
          return next
        })
      }
    },
    [abilityScores, campaignId, characterId, mutation],
  )

  const isAbilityPending = useCallback(
    (ability: Ability) => pendingAbilities.has(ability),
    [pendingAbilities],
  )

  const getCommitError = useCallback((ability: Ability) => commitErrors[ability], [commitErrors])

  if (!campaignId || !characterId) {
    return undefined
  }

  return {
    abilityScores,
    onCommit,
    isAbilityPending,
    getCommitError,
  }
}
