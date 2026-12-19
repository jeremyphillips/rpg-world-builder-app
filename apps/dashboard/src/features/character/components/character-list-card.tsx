import { Link } from 'react-router-dom'
import type { CharacterRosterStatus } from '@rpg/contracts'
import {
  ButtonLink,
  Card,
  CardFooter,
  CardHeader,
  IdentityRowHeadingLine,
  IdentityRowSupporting,
  resolveSurfaceActionButtonSize,
  type GenericCardDensity,
} from '@rpg/ui'

import { OptionCardImage } from './option-card-image/option-card-image'
import { CampaignDisplayName, buildCampaignDisplay } from '@/features/campaign'
import { resolveCharacterRosterStatusPresentation } from '../lib/campaign-roster-presentation'
import type { CharacterListCardData } from './character-list-card.lib'

/** Local copy column — uses card density `--ui-anatomy-row-gap`, not IdentityRow stack BEM. */
export const CHARACTER_LIST_CARD_HEADER_COPY_CLASS =
  'flex min-w-0 flex-col [row-gap:var(--ui-anatomy-row-gap)]' as const

export const CHARACTER_LIST_CARD_HEADER_COPY_TEST_ID = 'character-list-card-header-copy'

export type CharacterListCardProps = {
  card: CharacterListCardData
  detailHref: string
  showCampaign?: boolean
  controllerLine?: string
  rosterStatus?: CharacterRosterStatus
  density?: GenericCardDensity
}

type CharacterListCardHeaderProps = {
  card: CharacterListCardData
  showCampaign: boolean
  controllerLine?: string
  rosterPresentation: ReturnType<typeof resolveCharacterRosterStatusPresentation> | null
  density: GenericCardDensity
}

function CharacterListCardHeader({
  card,
  showCampaign,
  controllerLine,
  rosterPresentation,
  density,
}: CharacterListCardHeaderProps) {
  const campaignLine =
    showCampaign && card.campaign ? (
      <CampaignDisplayName
        display={buildCampaignDisplay({
          id: card.campaign.id,
          name: card.campaign.name,
          emblemUrl: card.campaign.emblemUrl,
        })}
        surface="inlineMuted"
      />
    ) : null

  return (
    <CardHeader>
      <div
        data-testid={CHARACTER_LIST_CARD_HEADER_COPY_TEST_ID}
        className={CHARACTER_LIST_CARD_HEADER_COPY_CLASS}
      >
        <IdentityRowHeadingLine
          heading={<h3>{card.name}</h3>}
          density={density}
          headingBadge={
            rosterPresentation
              ? {
                  appearance: rosterPresentation.appearance,
                  tone: rosterPresentation.tone,
                  children: rosterPresentation.label,
                }
              : undefined
          }
        />
        <IdentityRowSupporting wrap>{card.summary}</IdentityRowSupporting>
        {controllerLine ? (
          <IdentityRowSupporting wrap>{controllerLine}</IdentityRowSupporting>
        ) : null}
        {campaignLine ? <IdentityRowSupporting wrap>{campaignLine}</IdentityRowSupporting> : null}
      </div>
    </CardHeader>
  )
}

/** Roster card for a character summary row — optional stacked art, name, summary, and detail link. */
export function CharacterListCard({
  card,
  detailHref,
  showCampaign = true,
  controllerLine,
  rosterStatus,
  density = 'spacious',
}: CharacterListCardProps) {
  const rosterPresentation = rosterStatus
    ? resolveCharacterRosterStatusPresentation(rosterStatus)
    : null

  return (
    <Card
      density={density}
      stretch
      leadMedia={
        card.displayImagesByRole?.primary ? (
          <OptionCardImage display={card.displayImagesByRole.primary} alt="" />
        ) : undefined
      }
    >
      <CharacterListCardHeader
        card={card}
        showCampaign={showCampaign}
        controllerLine={controllerLine}
        rosterPresentation={rosterPresentation}
        density={density}
      />
      <CardFooter>
        <ButtonLink
          variant="primary"
          link={<Link to={detailHref} />}
          variant="outline"
          size={resolveSurfaceActionButtonSize(density)}
        >
          View
        </ButtonLink>
      </CardFooter>
    </Card>
  )
}
