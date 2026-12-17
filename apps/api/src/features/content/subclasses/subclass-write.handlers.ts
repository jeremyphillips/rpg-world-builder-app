import type { Request, Response } from 'express'

import { HttpError } from '../../../lib/http-error'
import { assertSubclassRouteClassId, subclassWriteConfig } from './subclasses.config'
import { listSubclasses, resolveSubclassesForCampaign } from './list-subclasses'
import { createHomebrewContent, updateContentEntity } from '../lib/content-write.service'
import {
  deleteContentEntity,
  getContentDeletionAvailability,
} from '../lib/content-deletion.service'
import { getContentEntityUsage } from '../lib/content-usage/get-content-entity-usage'
import { contentUsageContextFromRequest } from '../lib/content-usage/content-usage-request-context'
import {
  getContentCampaignAccessAvailability,
  batchGetContentCampaignAccessAvailability,
  updateContentCampaignAccess,
} from '../lib/content-campaign-access.service'
import { assertSubclassBatchTargetsBelongToClass } from './assert-subclass-batch-targets'
import {
  contentReadProjectionViewer,
  projectContentEntityWriteResponse,
} from '../lib/apply-content-list-read-projection'

function routeParams(req: Request): { campaignId: string; classId: string } {
  return req.params as { campaignId: string; classId: string }
}

function subclassRouteParams(req: Request): {
  campaignId: string
  classId: string
  subclassId: string
} {
  return req.params as { campaignId: string; classId: string; subclassId: string }
}

export async function assertResolvedSubclassBelongsToClass(
  campaignId: string,
  classId: string,
  subclassId: string,
): Promise<void> {
  const subclasses = await resolveSubclassesForCampaign(campaignId, classId)
  if (!subclasses.some((subclass) => subclass.id === subclassId)) {
    throw new HttpError(404, 'not_found', 'Subclass not found for this class.')
  }
}

export { listSubclasses }

export async function createSubclassItem(req: Request, res: Response): Promise<void> {
  const { campaignId, classId } = routeParams(req)
  const normalizedBody = assertSubclassRouteClassId(
    'create',
    classId,
    req.body as Record<string, unknown>,
  )
  const entity = await createHomebrewContent(subclassWriteConfig, campaignId, normalizedBody)
  res.status(201).json({ subclasses: entity })
}

export async function updateSubclassItem(req: Request, res: Response): Promise<void> {
  const { campaignId, classId, subclassId } = subclassRouteParams(req)
  await assertResolvedSubclassBelongsToClass(campaignId, classId, subclassId)

  const normalizedBody = assertSubclassRouteClassId(
    'update',
    classId,
    req.body as Record<string, unknown>,
  )
  const entity = await updateContentEntity(
    subclassWriteConfig,
    campaignId,
    subclassId,
    normalizedBody,
  )
  const viewer = contentReadProjectionViewer(req.campaignMembership?.campaignRole)
  const projected = await projectContentEntityWriteResponse(
    subclassWriteConfig,
    campaignId,
    entity,
    viewer,
  )
  res.status(200).json({ subclasses: projected })
}

export async function getSubclassCampaignAccessAvailabilityHandler(
  req: Request,
  res: Response,
): Promise<void> {
  const { campaignId, classId, subclassId } = subclassRouteParams(req)
  await assertResolvedSubclassBelongsToClass(campaignId, classId, subclassId)

  const availability = await getContentCampaignAccessAvailability(
    subclassWriteConfig,
    campaignId,
    subclassId,
  )
  res.status(200).json({ availability })
}

export async function batchGetSubclassCampaignAccessAvailabilityHandler(
  req: Request,
  res: Response,
): Promise<void> {
  const { campaignId, classId } = routeParams(req)
  const { targets } = req.body as { targets: Array<{ entityId: string }> }
  const entityIds = targets.map((target) => target.entityId)

  await assertSubclassBatchTargetsBelongToClass(campaignId, classId, entityIds)

  const batch = await batchGetContentCampaignAccessAvailability(
    subclassWriteConfig,
    campaignId,
    entityIds,
  )
  res.status(200).json(batch)
}

export async function updateSubclassCampaignAccessHandler(
  req: Request,
  res: Response,
): Promise<void> {
  const { campaignId, classId, subclassId } = subclassRouteParams(req)
  await assertResolvedSubclassBelongsToClass(campaignId, classId, subclassId)

  const result = await updateContentCampaignAccess(
    subclassWriteConfig,
    campaignId,
    subclassId,
    req.body,
  )
  if (result.status === 'blocked') {
    res.status(409).json({ result })
    return
  }
  res.status(200).json({ result })
}

export async function getSubclassDeletionAvailabilityHandler(
  req: Request,
  res: Response,
): Promise<void> {
  const { campaignId, classId, subclassId } = subclassRouteParams(req)
  await assertResolvedSubclassBelongsToClass(campaignId, classId, subclassId)

  const availability = await getContentDeletionAvailability(
    subclassWriteConfig,
    campaignId,
    subclassId,
  )
  res.status(200).json({ availability })
}

export async function getSubclassUsageHandler(req: Request, res: Response): Promise<void> {
  const { campaignId, classId, subclassId } = subclassRouteParams(req)
  await assertResolvedSubclassBelongsToClass(campaignId, classId, subclassId)

  const usage = await getContentEntityUsage(
    subclassWriteConfig,
    contentUsageContextFromRequest(req, campaignId),
    subclassId,
  )
  res.status(200).json({ usage })
}

export async function deleteSubclassItem(req: Request, res: Response): Promise<void> {
  const { campaignId, classId, subclassId } = subclassRouteParams(req)
  await assertResolvedSubclassBelongsToClass(campaignId, classId, subclassId)

  const result = await deleteContentEntity(subclassWriteConfig, campaignId, subclassId)
  if (result.status === 'blocked') {
    res.status(409).json({ result })
    return
  }

  res.status(200).json({ result })
}
