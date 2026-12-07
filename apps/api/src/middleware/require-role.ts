import type { NextFunction, Request, Response } from 'express'
import type { CampaignRole, PlatformRole } from '@rpg/contracts'

import { findCampaignMembershipLeanByCampaignAndUser } from '../features/campaign/membership/campaign-membership.repository'
import {
  loadCampaignMemberRelationshipForUser,
  pcCharacterIdsForRelationship,
} from '../features/campaign/membership/load-campaign-member-relationship.lib'
import { HttpError } from '../lib/http-error'

/**
 * Guard for platform-level routes. Allow only the listed platform roles.
 * Must run after `requireAuth`. Responds 403 when the authenticated user
 * lacks a permitted role.
 */
export function requirePlatformRole(...roles: PlatformRole[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) {
      next(HttpError.unauthorized())
      return
    }
    if (!roles.includes(req.user.role)) {
      next(HttpError.forbidden('Insufficient role'))
      return
    }
    next()
  }
}

function normalizeControlledCharacterId(membership: {
  controlledCharacterId?: string | null
  controlledCharacterIds?: string[]
}): string | null {
  if (membership.controlledCharacterId !== undefined) {
    return membership.controlledCharacterId
  }
  const legacy = membership.controlledCharacterIds
  if (!legacy || legacy.length === 0) return null
  return legacy[0] ?? null
}

/**
 * Guard for campaign-scoped routes. Loads the `CampaignMembership` for
 * `req.user` + `req.params.campaignId`, checks that the membership role is
 * in the allowed list, and attaches the membership to `req.campaignMembership`
 * for downstream handlers.
 *
 * Must run after `requireAuth`. Route must expose `:campaignId` param.
 * Responds 403 when the user is not a member or the role is not permitted.
 */
export function requireCampaignRole(...roles: CampaignRole[]) {
  return async (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) {
      next(HttpError.unauthorized())
      return
    }

    const campaignIdParam = req.params.campaignId
    if (!campaignIdParam) {
      next(HttpError.badRequest('Missing campaignId route parameter'))
      return
    }
    const campaignId = Array.isArray(campaignIdParam) ? campaignIdParam[0]! : campaignIdParam

    try {
      const membership = await findCampaignMembershipLeanByCampaignAndUser(campaignId, req.user.id)

      if (!membership) {
        next(HttpError.forbidden('Not a member of this campaign'))
        return
      }

      if (!roles.includes(membership.campaignRole as CampaignRole)) {
        next(HttpError.forbidden('Insufficient campaign role'))
        return
      }

      const controlledCharacterId = normalizeControlledCharacterId(membership)
      const loaded = await loadCampaignMemberRelationshipForUser({
        campaignId,
        userId: req.user.id,
      })
      const pcCharacterIds = loaded
        ? pcCharacterIdsForRelationship(loaded, controlledCharacterId)
        : []

      req.campaignMembership = {
        campaignId: membership.campaignId,
        userId: membership.userId,
        campaignRole: membership.campaignRole as CampaignRole,
        controlledCharacterId,
        pcCharacterIds,
      }

      next()
    } catch (err) {
      next(err)
    }
  }
}
