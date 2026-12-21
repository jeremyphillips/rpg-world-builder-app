import {
  buildAuthContinuationUrl,
  crossAppCampaignDetailPath,
  resolveCampaignInviteExpiryLabel,
  type CampaignInvitePublicResolution,
} from '@rpg/contracts'
import { Button, ButtonLink } from '@rpg/ui'

import { INVITE_REVIEW_COPY } from './campaign-invite-review-copy'
import { InviteMessageCard } from './invite-message-card'
import {
  isPublicInviteResolution,
  resolveInviteMaskedEmail,
  type CampaignInviteResolution,
} from './resolve-invite-review-state'

export type CampaignInviteReviewNavigation = {
  homeHref: string
  onUseAnotherAccount?: (loginHref: string) => void
}

export function InviteHomeAction({ homeHref }: { homeHref: string }) {
  return (
    <ButtonLink link={<a href={homeHref} />} variant="outline">
      {INVITE_REVIEW_COPY.home}
    </ButtonLink>
  )
}

export function InviteRevokedState({ navigation }: { navigation: CampaignInviteReviewNavigation }) {
  return (
    <InviteMessageCard
      title={INVITE_REVIEW_COPY.revoked.title}
      body={INVITE_REVIEW_COPY.revoked.body}
      action={
        <ButtonLink link={<a href={navigation.homeHref} />} variant="primary">
          {INVITE_REVIEW_COPY.revoked.action}
        </ButtonLink>
      }
    />
  )
}

export function InviteExpiredState({ navigation }: { navigation: CampaignInviteReviewNavigation }) {
  return (
    <InviteMessageCard
      title={INVITE_REVIEW_COPY.expired.title}
      body={INVITE_REVIEW_COPY.expired.body}
      action={
        <ButtonLink link={<a href={navigation.homeHref} />} variant="primary">
          {INVITE_REVIEW_COPY.expired.action}
        </ButtonLink>
      }
    />
  )
}

export function InviteCompletedState({
  campaignId,
  canOpenCampaign,
  returnTo,
}: {
  campaignId: string
  canOpenCampaign: boolean
  returnTo: string
}) {
  return (
    <InviteMessageCard
      title={INVITE_REVIEW_COPY.completed.title}
      body={
        canOpenCampaign
          ? INVITE_REVIEW_COPY.completed.bodyWithSession
          : INVITE_REVIEW_COPY.completed.bodyWithoutSession
      }
      action={
        canOpenCampaign ? (
          <ButtonLink link={<a href={crossAppCampaignDetailPath(campaignId)} />} variant="primary">
            {INVITE_REVIEW_COPY.completed.openCampaign}
          </ButtonLink>
        ) : (
          <ButtonLink
            link={<a href={buildAuthContinuationUrl('/login', returnTo)} />}
            variant="primary"
          >
            {INVITE_REVIEW_COPY.completed.signIn}
          </ButtonLink>
        )
      }
    />
  )
}

export function InvitePendingReviewState({
  resolution,
  mode = 'accept',
  onAccept,
  onContinue,
}: {
  resolution: CampaignInviteResolution
  mode?: 'accept' | 'continue'
  onAccept?: () => void
  onContinue?: () => void
}) {
  const expiryLabel = resolveCampaignInviteExpiryLabel(resolution.expiresAt)

  return (
    <InviteMessageCard
      title={`You're invited to join ${resolution.campaignName}`}
      body={`${resolution.inviterDisplayName} invited you to join this campaign. ${expiryLabel}.`}
      action={
        mode === 'continue' ? (
          <Button type="button" variant="primary" onClick={onContinue}>
            {INVITE_REVIEW_COPY.pendingReview.continue}
          </Button>
        ) : (
          <Button type="button" variant="primary" onClick={onAccept}>
            {INVITE_REVIEW_COPY.pendingReview.accept}
          </Button>
        )
      }
    />
  )
}

export function InviteEmailMismatchState({
  resolution,
  returnTo,
  navigation,
}: {
  resolution: CampaignInvitePublicResolution
  returnTo: string
  navigation: CampaignInviteReviewNavigation
}) {
  const maskedEmail = resolveInviteMaskedEmail(resolution)
  const loginHref = buildAuthContinuationUrl('/login', returnTo)

  return (
    <InviteMessageCard
      title={INVITE_REVIEW_COPY.emailMismatch.title}
      body={`This invitation was sent to ${maskedEmail}. Sign in with that email address to continue.`}
      action={
        navigation.onUseAnotherAccount ? (
          <Button
            type="button"
            variant="outline"
            onClick={() => navigation.onUseAnotherAccount?.(loginHref)}
          >
            {INVITE_REVIEW_COPY.emailMismatch.action}
          </Button>
        ) : null
      }
    />
  )
}

export function InviteUnauthenticatedState({
  resolution,
  returnTo,
}: {
  resolution: CampaignInviteResolution
  returnTo: string
}) {
  const email = isPublicInviteResolution(resolution) ? resolution.invitedEmail : undefined

  return (
    <InviteMessageCard
      title={`You're invited to join ${resolution.campaignName}`}
      body={`${resolution.inviterDisplayName} invited you to join this campaign. ${INVITE_REVIEW_COPY.unauthenticated.bodySuffix}`}
      action={
        <>
          <ButtonLink
            link={
              <a
                href={buildAuthContinuationUrl('/login', returnTo, email ? { email } : undefined)}
              />
            }
            variant="primary"
          >
            {INVITE_REVIEW_COPY.unauthenticated.signIn}
          </ButtonLink>
          <ButtonLink
            link={
              <a
                href={buildAuthContinuationUrl('/signup', returnTo, email ? { email } : undefined)}
              />
            }
            variant="outline"
          >
            {INVITE_REVIEW_COPY.unauthenticated.createAccount}
          </ButtonLink>
        </>
      }
    />
  )
}

export function InviteInvalidSegmentState({
  navigation,
}: {
  navigation: CampaignInviteReviewNavigation
}) {
  return (
    <InviteMessageCard
      title={INVITE_REVIEW_COPY.unavailable.title}
      body="This invitation link is invalid or no longer available."
      action={<InviteHomeAction homeHref={navigation.homeHref} />}
    />
  )
}
