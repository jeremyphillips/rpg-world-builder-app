import { Link, useNavigate, useParams } from 'react-router-dom'
import { ButtonLink, Heading } from '@rpg/ui'

import { ROUTES } from '@/app/routes'
import { PageShell } from '@/components/layout/page/page-shell'
import { PageLoadState } from '@/components/layout/page/page-load-state'
import { useCampaignNpcBuildContext } from '@/features/character'
import { NpcAuthoringGate } from '@/features/character'

import { CharacterImportForm } from '@/features/character-import'
import {
  CHARACTER_IMPORT_DEFAULT_ALIGNMENT,
  CHARACTER_IMPORT_DEFAULT_GENDER,
  type CharacterImportSaveTarget,
} from '@/features/character-import'

export function NpcImportRoute() {
  const navigate = useNavigate()
  const { campaignId = '' } = useParams<{ campaignId: string }>()
  const { catalogIndex, context, isPending, isError, error } =
    useCampaignNpcBuildContext(campaignId)

  const saveTarget: CharacterImportSaveTarget | null =
    catalogIndex && context
      ? {
          characterKind: 'npc',
          rulesetId: context.rulesetId,
          catalogIndex,
          campaignId,
          defaultAlignment: CHARACTER_IMPORT_DEFAULT_ALIGNMENT,
          defaultGender: CHARACTER_IMPORT_DEFAULT_GENDER,
          saveLabel: 'Save NPC',
          savingLabel: 'Saving…',
          saveErrorDefault: 'Could not save the imported NPC.',
        }
      : null

  return (
    <NpcAuthoringGate campaignId={campaignId}>
      <PageShell width="narrow">
        <div className="mb-6 flex items-start justify-between gap-4">
          <Heading variant="page" as="h1">
            Import D&amp;D Beyond NPC
          </Heading>
          <ButtonLink
            variant="primary"
            link={<Link to={ROUTES.campaign.npcs.list(campaignId)} />}
            variant="outline"
          >
            Back to NPCs
          </ButtonLink>
        </div>

        <PageLoadState
          isPending={isPending}
          isError={isError}
          errorLabel={error?.message}
          defaultErrorLabel="Could not load campaign import context."
        >
          <CharacterImportForm
            saveTarget={saveTarget}
            onSaveSuccess={(npcId) => navigate(ROUTES.campaign.npcs.detail(campaignId, npcId))}
          />
        </PageLoadState>
      </PageShell>
    </NpcAuthoringGate>
  )
}
