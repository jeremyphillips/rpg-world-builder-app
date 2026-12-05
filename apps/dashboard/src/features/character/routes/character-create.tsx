import { useCallback } from 'react'
import { useNavigate } from 'react-router-dom'

import { DEFAULT_SYSTEM_RULESET_ID, type CreateCharacterInput } from '@rpg/contracts'

import { ROUTES } from '@/app/routes'
import { PageLoadState } from '@/components/layout/page/page-load-state'

import { CharacterBuilderPageShell, CharacterBuilderShell } from '@/features/character'

import { useBuildContext } from '../hooks/use-build-context'
import { useCreateCharacter } from '../hooks/use-create-character'
import type { CharacterBuilderSubmitInput } from '../lib/builder/character-builder-finalize.lib'

export function CharacterCreate() {
  const navigate = useNavigate()
  const rulesetId = DEFAULT_SYSTEM_RULESET_ID
  const { context, isPending, isError, error } = useBuildContext(rulesetId)
  const { mutateAsync: createCharacter } = useCreateCharacter()

  const catalog = isPending ? 'loading' : isError ? 'failed' : context ? 'ready' : 'loading'

  const submit = useCallback(
    async (input: CharacterBuilderSubmitInput) => {
      const character = await createCharacter(input as CreateCharacterInput)
      return { id: character.id }
    },
    [createCharacter],
  )

  const onSubmitted = useCallback(
    (id: string) => {
      navigate(ROUTES.characters.detail(id))
    },
    [navigate],
  )

  const onExit = useCallback(() => {
    navigate(ROUTES.characters.list)
  }, [navigate])

  return (
    <CharacterBuilderPageShell className="h-dvh">
      <PageLoadState
        isPending={isPending}
        isError={isError}
        errorLabel={error?.message}
        defaultErrorLabel="Could not load character builder."
      >
        {context ? (
          <CharacterBuilderShell
            context={context}
            catalog={catalog}
            submit={submit}
            onSubmitted={onSubmitted}
            onExit={onExit}
          />
        ) : null}
      </PageLoadState>
    </CharacterBuilderPageShell>
  )
}
