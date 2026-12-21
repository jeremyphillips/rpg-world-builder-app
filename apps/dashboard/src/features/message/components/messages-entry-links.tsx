import { Link } from 'react-router-dom'
import { ButtonLink } from '@rpg/ui'

import { ROUTES } from '@/app/routes'

import { MESSAGES_ACTION_COPY } from '../lib/messages-copy'

type MessagesEntryLinksTone = 'nav' | 'overview'
type MessagesEntryLinksLayout = 'inline' | 'stacked'

type MessagesEntryLinksProps = {
  campaignId?: string
  tone?: MessagesEntryLinksTone
  layout?: MessagesEntryLinksLayout
}

/** Campaign-scoped and global message entry links for nav chrome, overview, and bell footer. */
export function MessagesEntryLinks({
  campaignId,
  tone = 'nav',
  layout = 'inline',
}: MessagesEntryLinksProps) {
  const containerClassName =
    layout === 'stacked' ? 'flex flex-col gap-1' : 'flex flex-wrap items-center gap-2'
  const stacked = layout === 'stacked'
  const primaryVariant = tone === 'overview' ? 'outline' : 'ghost'

  if (!campaignId) {
    return (
      <ButtonLink
        link={<Link to={ROUTES.messages.list} />}
        variant={primaryVariant}
        size="sm"
        width={stacked ? 'full' : undefined}
      >
        {MESSAGES_ACTION_COPY.viewAll}
      </ButtonLink>
    )
  }

  return (
    <div className={containerClassName}>
      <ButtonLink
        link={<Link to={ROUTES.messages.listScoped(campaignId)} />}
        variant={primaryVariant}
        size="sm"
        width={stacked ? 'full' : undefined}
      >
        {MESSAGES_ACTION_COPY.viewForCampaign}
      </ButtonLink>
      <ButtonLink
        link={<Link to={ROUTES.messages.list} />}
        variant="ghost"
        size="sm"
        width={stacked ? 'full' : undefined}
      >
        {MESSAGES_ACTION_COPY.viewAll}
      </ButtonLink>
    </div>
  )
}
