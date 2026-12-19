import { Link } from 'react-router-dom'
import { ButtonLink, Heading, Text } from '@rpg/ui'

import { PageHeader } from '@/components/layout/page/page-header'
import { PageShell } from '@/components/layout/page/page-shell'
import { ROUTES } from '@/app/routes'

import { HomebrewDetailMain } from './homebrew-detail-main'

export type HomebrewDetailFallbackStatus = 'unknown' | 'disabled'

export type HomebrewDetailFallbackProps = {
  status: HomebrewDetailFallbackStatus
  heading: string
  message: string
  /** Required when `status` is `'unknown'` — renders the hub back link. */
  campaignId?: string
}

/**
 * Hub detail fallback copy.
 *
 * - `unknown` — full-page fallback (invalid or unrecognized IDs).
 * - `disabled` — inline body for a known registry entry; compose inside
 *   {@link HomebrewDetailShell} so hub nav stays visible.
 */
export function HomebrewDetailFallback({
  status,
  heading,
  message,
  campaignId,
}: HomebrewDetailFallbackProps) {
  const body = (
    <>
      <PageHeader heading={heading} />
      {status === 'disabled' ? (
        <Heading variant="section" as="h2">
          Not available yet
        </Heading>
      ) : null}
      <Text variant="muted">{message}</Text>
      {status === 'unknown' && campaignId ? (
        <ButtonLink
          variant="primary"
          link={<Link to={ROUTES.homebrew.hub(campaignId)} />}
          variant="outline"
        >
          Back to Homebrew
        </ButtonLink>
      ) : null}
    </>
  )

  if (status === 'unknown') {
    return (
      <PageShell width="full" rhythm="relaxed">
        {body}
      </PageShell>
    )
  }

  return <HomebrewDetailMain>{body}</HomebrewDetailMain>
}
