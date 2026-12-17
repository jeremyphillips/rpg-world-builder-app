import type { Request, Response } from 'express'

import { contentOverlayResetRequestSchema } from '@rpg/contracts'

import { HttpError } from '../../lib/http-error'
import { getContentTypeConfig, getContentWriteConfig, isContentWriteType } from './content-types'
import {
  contentReadProjectionViewer,
  projectContentEntityWriteResponse,
} from './lib/apply-content-list-read-projection'
import {
  getContentCustomizationChangeSet,
  getSubclassCustomizationChangeSet,
} from './lib/content-customization-change-set.service'
import {
  getContentOverlayResetAvailability,
  resetContentOverlay,
} from './lib/content-overlay-reset.service'
import { subclassWriteConfig } from './subclasses/subclasses.config'
import { assertResolvedSubclassBelongsToClass } from './subclasses/subclass-write.handlers'

export async function getContentCustomizationChangeSetHandler(
  req: Request,
  res: Response,
): Promise<void> {
  const { campaignId, contentType, entityId } = req.params as {
    campaignId: string
    contentType: string
    entityId: string
  }
  if (!isContentWriteType(contentType)) {
    throw new HttpError(404, 'not_found', `Unknown content type "${contentType}".`)
  }

  const readConfig = getContentTypeConfig(contentType)
  const result = await getContentCustomizationChangeSet(readConfig, campaignId, entityId)
  res.status(200).json(result)
}

export async function getSubclassCustomizationChangeSetHandler(
  req: Request,
  res: Response,
): Promise<void> {
  const { campaignId, classId, subclassId } = req.params as {
    campaignId: string
    classId: string
    subclassId: string
  }
  const result = await getSubclassCustomizationChangeSet(campaignId, classId, subclassId)
  res.status(200).json(result)
}

export async function getContentOverlayResetAvailabilityHandler(
  req: Request,
  res: Response,
): Promise<void> {
  const { campaignId, contentType, entityId } = req.params as {
    campaignId: string
    contentType: string
    entityId: string
  }
  if (!isContentWriteType(contentType)) {
    throw new HttpError(404, 'not_found', `Unknown content type "${contentType}".`)
  }
  const writeConfig = getContentWriteConfig(contentType)!
  const availability = await getContentOverlayResetAvailability(writeConfig, campaignId, entityId)
  res.status(200).json(availability)
}

export async function deleteContentOverlayHandler(req: Request, res: Response): Promise<void> {
  const { campaignId, contentType, entityId } = req.params as {
    campaignId: string
    contentType: string
    entityId: string
  }
  if (!isContentWriteType(contentType)) {
    throw new HttpError(404, 'not_found', `Unknown content type "${contentType}".`)
  }
  const writeConfig = getContentWriteConfig(contentType)!
  const body = contentOverlayResetRequestSchema.parse(req.body)
  const { entity, postResetReferences, postResetReferenceScanFailed } = await resetContentOverlay(
    writeConfig,
    campaignId,
    entityId,
    body.expectedOverlayVersion,
  )
  const viewer = contentReadProjectionViewer(req.campaignMembership?.campaignRole)
  const projected = await projectContentEntityWriteResponse(writeConfig, campaignId, entity, viewer)
  res.status(200).json({
    [writeConfig.responseKey]: projected,
    ...(postResetReferences.length > 0 ? { postResetReferences } : {}),
    ...(postResetReferenceScanFailed ? { postResetReferenceScanFailed } : {}),
  })
}

export async function getSubclassOverlayResetAvailabilityHandler(
  req: Request,
  res: Response,
): Promise<void> {
  const { campaignId, classId, subclassId } = req.params as {
    campaignId: string
    classId: string
    subclassId: string
  }
  await assertResolvedSubclassBelongsToClass(campaignId, classId, subclassId)
  const availability = await getContentOverlayResetAvailability(
    subclassWriteConfig,
    campaignId,
    subclassId,
  )
  res.status(200).json(availability)
}

export async function deleteSubclassOverlayHandler(req: Request, res: Response): Promise<void> {
  const { campaignId, classId, subclassId } = req.params as {
    campaignId: string
    classId: string
    subclassId: string
  }
  await assertResolvedSubclassBelongsToClass(campaignId, classId, subclassId)
  const body = contentOverlayResetRequestSchema.parse(req.body)
  const { entity, postResetReferences, postResetReferenceScanFailed } = await resetContentOverlay(
    subclassWriteConfig,
    campaignId,
    subclassId,
    body.expectedOverlayVersion,
  )
  const viewer = contentReadProjectionViewer(req.campaignMembership?.campaignRole)
  const projected = await projectContentEntityWriteResponse(
    subclassWriteConfig,
    campaignId,
    entity,
    viewer,
  )
  res.status(200).json({
    [subclassWriteConfig.responseKey]: projected,
    ...(postResetReferences.length > 0 ? { postResetReferences } : {}),
    ...(postResetReferenceScanFailed ? { postResetReferenceScanFailed } : {}),
  })
}
