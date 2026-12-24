import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import type { SystemRulesetId } from '@rpg/contracts'
import { ButtonLink, Heading } from '@rpg/ui'

import { ROUTES } from '@/app/routes'
import { CharacterListCard } from '@/features/character'
import { IndexPageEmptyState, IndexPageIntro } from '@/components/layout/page/index-page-intro'
import { PageLoadState } from '@/components/layout/page/page-load-state'
import { PageShell } from '@/components/layout/page/page-shell'

import { useBuildContext } from '../hooks/use-build-context'
import { useCharacters } from '../hooks/use-characters'
import { buildCharacterCardViewModel } from '../lib/display/character-display'
import {
  CHARACTERS_INDEX_SECTION_LABELS,
  CHARACTERS_OVERVIEW_COPY,
} from '../lib/characters-overview-copy'
import { resolveCharacterDetailHref } from '@/lib/routing/resolve-character-detail-href'
import { resolveQueryErrorLabel } from '@/lib/query/query-state.lib'

type CharacterListSectionProps = {
  heading: string
  cards: Array<{
    id: string
    card: ReturnType<typeof buildCharacterCardViewModel>
    detailHref: string
    rosterStatus?: 'active' | 'inactive' | 'retired'
  }>
}

function CharacterListSection({ heading, cards }: CharacterListSectionProps) {
  if (cards.length === 0) return null

  return (
    <section aria-labelledby={`characters-section-${heading}`} className="space-y-4">
      <Heading variant="group" as="h2" id={`characters-section-${heading}`}>
        {heading}
      </Heading>
      <ul className="grid gap-4 sm:grid-cols-2">
        {cards.map((entry) => (
          <li key={entry.id}>
            <CharacterListCard
              card={entry.card}
              detailHref={entry.detailHref}
              rosterStatus={entry.rosterStatus}
            />
          </li>
        ))}
      </ul>
    </section>
  )
}

export function CharactersOverview() {
  const {
    data: characters,
    isPending: isCharactersPending,
    isError: isCharactersError,
    error: charactersError,
  } = useCharacters()
  const rulesetId = useMemo((): SystemRulesetId | undefined => {
    return characters?.find((character) => character.rulesetId)?.rulesetId as
      | SystemRulesetId
      | undefined
  }, [characters])
  const {
    catalogIndex,
    context,
    isPending: isCatalogPending,
    isError: isCatalogError,
    error: catalogError,
  } = useBuildContext(rulesetId)

  const groupedCards = useMemo(() => {
    if (!characters || !catalogIndex || !context) {
      return { inCampaigns: [], notInCampaign: [] }
    }

    const inCampaigns: CharacterListSectionProps['cards'] = []
    const notInCampaign: CharacterListSectionProps['cards'] = []

    for (const character of characters) {
      const card = buildCharacterCardViewModel(character, catalogIndex, { context })
      const detailHref = resolveCharacterDetailHref(character)

      if (character.routeContext.kind === 'campaign') {
        inCampaigns.push({
          id: character.id,
          card,
          detailHref,
          rosterStatus: character.routeContext.rosterStatus,
        })
        continue
      }

      notInCampaign.push({
        id: character.id,
        card,
        detailHref,
      })
    }

    return { inCampaigns, notInCampaign }
  }, [catalogIndex, characters, context])

  const isPending = isCharactersPending || isCatalogPending
  const isError = isCharactersError || isCatalogError
  const errorLabel = resolveQueryErrorLabel([
    { isPending: isCharactersPending, isError: isCharactersError, error: charactersError },
    { isPending: isCatalogPending, isError: isCatalogError, error: catalogError },
  ])
  const hasCharacters = groupedCards.inCampaigns.length > 0 || groupedCards.notInCampaign.length > 0

  const characterActions = (
    <>
      <ButtonLink link={<Link to={ROUTES.characters.import} />} variant="outline">
        {CHARACTERS_OVERVIEW_COPY.importLabel}
      </ButtonLink>
      <ButtonLink variant="primary" link={<Link to={ROUTES.characters.new} />}>
        {CHARACTERS_OVERVIEW_COPY.createLabel}
      </ButtonLink>
    </>
  )

  return (
    <PageShell width="narrow" rhythm="list">
      <IndexPageIntro
        title="Characters"
        description={CHARACTERS_OVERVIEW_COPY.description}
        actions={characterActions}
        showActionsInHeader={hasCharacters}
      />

      <PageLoadState
        isPending={isPending}
        isError={isError}
        errorLabel={errorLabel}
        defaultErrorLabel="Could not load characters."
      >
        {!hasCharacters ? (
          <IndexPageEmptyState
            heading={CHARACTERS_OVERVIEW_COPY.empty.heading}
            body={CHARACTERS_OVERVIEW_COPY.empty.body}
            actions={characterActions}
          />
        ) : (
          <div className="space-y-8">
            <CharacterListSection
              heading={CHARACTERS_INDEX_SECTION_LABELS.inCampaigns}
              cards={groupedCards.inCampaigns}
            />
            <CharacterListSection
              heading={CHARACTERS_INDEX_SECTION_LABELS.notInCampaign}
              cards={groupedCards.notInCampaign}
            />
          </div>
        )}
      </PageLoadState>
    </PageShell>
  )
}
