import { Link, useNavigate } from 'react-router-dom'
import { DEFAULT_SYSTEM_RULESET_ID } from '@rpg/contracts'
import { ButtonLink, Heading } from '@rpg/ui'

import { ROUTES } from '@/app/routes'
import { PageShell } from '@/components/layout/page/page-shell'
import { PageLoadState } from '@/components/layout/page/page-load-state'
import { useBuildContext } from '@/features/character'

import { CharacterImportForm } from '../components/character-import-form'
import {
  CHARACTER_IMPORT_DEFAULT_ALIGNMENT,
  CHARACTER_IMPORT_DEFAULT_GENDER,
  type CharacterImportSaveTarget,
} from '../model/character-import-target.lib'

export function CharacterImportRoute() {
  const navigate = useNavigate()
  const { catalogIndex, context, isPending, isError, error } =
    useBuildContext(DEFAULT_SYSTEM_RULESET_ID)

  const saveTarget: CharacterImportSaveTarget | null =
    catalogIndex && context
      ? {
          characterKind: 'pc',
          rulesetId: context.rulesetId,
          catalogIndex,
          defaultAlignment: CHARACTER_IMPORT_DEFAULT_ALIGNMENT,
          defaultGender: CHARACTER_IMPORT_DEFAULT_GENDER,
          saveLabel: 'Save character',
          savingLabel: 'Saving…',
          saveErrorDefault: 'Could not save the imported character.',
        }
      : null

  return (
    <PageShell width="narrow">
      <div className="mb-6 flex items-start justify-between gap-4">
        <Heading variant="page" as="h1">
          Import D&amp;D Beyond character
        </Heading>
        <ButtonLink variant="primary" link={<Link to={ROUTES.characters.list} />} variant="outline">
          Back to characters
        </ButtonLink>
      </div>

      <PageLoadState
        isPending={isPending}
        isError={isError}
        errorLabel={error?.message}
        defaultErrorLabel="Could not load import catalog context."
      >
        <CharacterImportForm
          saveTarget={saveTarget}
          onSaveSuccess={(characterId) => navigate(ROUTES.characters.detail(characterId))}
        />
      </PageLoadState>
    </PageShell>
  )
}
