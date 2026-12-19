import { Button, InlineInactiveStatus } from '@rpg/ui'
import { INLINE_METADATA_SEPARATOR } from '@rpg/contracts/primitives'

import type { MasterDetailAvailabilityCapability } from '../../../../lib/master-detail/availability/master-detail-availability-capability.types'
import { MasterDetailEditorIssueSummary } from './issue-summary'

export interface MasterDetailEditorStatusRowProps {
  availabilityCapability: MasterDetailAvailabilityCapability
  issueCount?: number
  headerIssues?: readonly { path: string; message: string }[]
  /** Returns the row ellipsis trigger after a recovery action disappears. */
  onRecoveryFocusReturn?: () => void
}

/** Unavailable list parity, validation summary, and row-owned header issues. */
export function MasterDetailEditorStatusRow({
  availabilityCapability,
  issueCount = 0,
  headerIssues = [],
  onRecoveryFocusReturn,
}: MasterDetailEditorStatusRowProps) {
  const showUnavailable =
    availabilityCapability.kind !== 'unsupported' &&
    !availabilityCapability.presentation.isAvailable
  const showIssues = issueCount > 0
  const recovery =
    availabilityCapability.kind === 'boolean' || availabilityCapability.kind === 'access-settings'
      ? availabilityCapability.recovery
      : undefined

  if (!showUnavailable && !showIssues && headerIssues.length === 0) return null

  const inactiveLabel = showUnavailable
    ? availabilityCapability.kind !== 'unsupported'
      ? availabilityCapability.presentation.statusLabel
      : undefined
    : undefined

  return (
    <div className="flex flex-wrap items-center gap-x-6 pt-0.5 text-style-caption">
      {inactiveLabel ? (
        <span className="inline-flex flex-wrap items-center gap-1">
          <InlineInactiveStatus label={inactiveLabel} />
          {recovery ? (
            <>
              <span className="text-muted-foreground" aria-hidden>
                {INLINE_METADATA_SEPARATOR}
              </span>
              <Button
                type="button"
                variant="link"
                size="sm"
                className="h-auto px-0 text-xs"
                onClick={() => {
                  recovery.onActivate()
                  onRecoveryFocusReturn?.()
                }}
              >
                {recovery.label}
              </Button>
            </>
          ) : null}
        </span>
      ) : null}
      {showIssues ? <MasterDetailEditorIssueSummary count={issueCount} /> : null}
      {headerIssues.length > 0 ? (
        <ul
          role="alert"
          className="m-0 flex list-none flex-col gap-1 p-0 text-semantic-destructive"
        >
          {headerIssues.map((issue) => (
            <li key={issue.path}>{issue.message}</li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}
