import type { ContentUsageBlocker } from '@rpg/contracts'
import type { Request, Response } from 'express'

import {
  contentReadProjectionViewer,
  projectContentEntityWriteResponse,
} from './apply-content-list-read-projection'
import { projectContentReadModel } from './project-content-read-model'
import type { ContentWriteConfig, WriteEntityBase } from './content-write-config'

let contentOverlayResetWriteProjectionHook: (() => Promise<void>) | null = null

export function setContentOverlayResetWriteProjectionHook(
  hook: (() => Promise<void>) | null,
): void {
  contentOverlayResetWriteProjectionHook = hook
}

export type ContentOverlayResetServiceResult<T extends WriteEntityBase> = {
  entity: T
  seedFallbackEntity: T
  postResetReferences: ContentUsageBlocker[]
  postResetReferenceScanFailed?: true
}

export async function sendContentOverlayResetResponse<
  T extends WriteEntityBase & Record<string, unknown>,
>(input: {
  req: Request
  res: Response
  writeConfig: ContentWriteConfig<T>
  campaignId: string
  result: ContentOverlayResetServiceResult<T>
}): Promise<void> {
  const viewer = contentReadProjectionViewer(input.req.campaignMembership?.campaignRole)
  const { entity, seedFallbackEntity, postResetReferences, postResetReferenceScanFailed } =
    input.result

  let projected = seedFallbackEntity
  let postResetWriteProjectionFailed: true | undefined
  try {
    await contentOverlayResetWriteProjectionHook?.()
    projected = await projectContentEntityWriteResponse(
      input.writeConfig,
      input.campaignId,
      entity,
      viewer,
    )
  } catch (error) {
    postResetWriteProjectionFailed = true
    console.error('Post-commit overlay reset write projection failed.', error)
    projected = projectContentReadModel(seedFallbackEntity, { viewer }) as T
  }

  input.res.status(200).json({
    [input.writeConfig.responseKey]: projected,
    ...(postResetReferences.length > 0 ? { postResetReferences } : {}),
    ...(postResetReferenceScanFailed ? { postResetReferenceScanFailed } : {}),
    ...(postResetWriteProjectionFailed ? { postResetWriteProjectionFailed } : {}),
  })
}
