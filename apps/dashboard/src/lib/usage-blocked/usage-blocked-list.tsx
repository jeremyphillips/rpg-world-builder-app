import type { ContentUsageBlocker } from '@rpg/contracts'
import { Modal, Text } from '@rpg/ui'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

import { resolveContentUsageReferenceHref } from '@/features/content/lib/delete/resolve-content-usage-href'

import { resolveContentBlockerHref } from './resolve-content-blocker-href'

export type UsageBlockedListInset = 'modal' | 'inline'

export interface UsageBlockedListProps {
  blockers: ContentUsageBlocker[]
  campaignId?: string
  /** `modal` wraps each group in `Modal.Body`; `inline` renders lists without dialog body chrome. */
  inset?: UsageBlockedListInset
}

function BlockerListShell({
  inset,
  children,
}: {
  inset: UsageBlockedListInset
  children: ReactNode
}) {
  if (inset === 'inline') {
    return children
  }
  return <Modal.Body>{children}</Modal.Body>
}

export function UsageBlockedList({ blockers, campaignId, inset = 'modal' }: UsageBlockedListProps) {
  const usageBlockers = blockers.filter((blocker) => blocker.kind === 'usage')
  const contentBlockers = blockers.filter((blocker) => blocker.kind === 'content')
  const ruleBlockers = blockers.filter((blocker) => blocker.kind === 'rule')

  return (
    <>
      {usageBlockers.length > 0 ? (
        <BlockerListShell inset={inset}>
          <ul className="space-y-2">
            {usageBlockers.map((blocker) => (
              <li key={blocker.usage.id}>
                <Link
                  to={resolveContentUsageReferenceHref(blocker.usage)}
                  className="text-style-label text-primary underline-offset-4 hover:underline"
                >
                  {blocker.usage.label}
                </Link>
              </li>
            ))}
          </ul>
        </BlockerListShell>
      ) : null}

      {contentBlockers.length > 0 ? (
        <BlockerListShell inset={inset}>
          <ul className="space-y-2">
            {contentBlockers.map((blocker) => (
              <li key={`${blocker.contentTypeKey}:${blocker.id}`}>
                {campaignId ? (
                  <Link
                    to={resolveContentBlockerHref(campaignId, blocker)}
                    className="text-style-label text-primary underline-offset-4 hover:underline"
                  >
                    {blocker.label}
                  </Link>
                ) : (
                  <Text variant="supporting">{blocker.label}</Text>
                )}
              </li>
            ))}
          </ul>
        </BlockerListShell>
      ) : null}

      {ruleBlockers.length > 0 ? (
        <BlockerListShell inset={inset}>
          <ul className="space-y-2">
            {ruleBlockers.map((blocker) => (
              <li key={blocker.code}>
                <Text variant="supporting">{blocker.message}</Text>
              </li>
            ))}
          </ul>
        </BlockerListShell>
      ) : null}
    </>
  )
}
