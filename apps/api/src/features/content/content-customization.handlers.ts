import type { Request, Response } from 'express'

import { HttpError } from '../../lib/http-error'
import { getContentTypeConfig, isContentWriteType } from './content-types'
import {
  getContentCustomizationChangeSet,
  getSubclassCustomizationChangeSet,
} from './lib/content-customization-change-set.service'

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
