import {
  isCampaignManager,
  type CampaignRole,
  type CatalogOverlayListFailure,
} from '@rpg/contracts'

import { findCampaignById } from '../../campaign'
import { resolveContentListForCampaign } from '../content.service'
import { attachCampaignAccessForTargetType } from './content-campaign-access.service'
import { buildContentCustomizationSummaryMap } from './build-content-customization-summaries'
import type { ContentWriteConfig, WriteEntityBase } from './content-write-config'
import type { ContentTypeConfig } from './content-type-config'
import {
  projectContentReadModel,
  projectOverlayFailureReadModel,
  type ContentReadProjectionViewer,
  type ProjectedCatalogOverlayListFailure,
} from './project-content-read-model'

export function contentReadProjectionViewer(
  campaignRole: CampaignRole | undefined,
): ContentReadProjectionViewer {
  return {
    viewerIsManager: campaignRole !== undefined && isCampaignManager(campaignRole),
  }
}

export async function projectContentListRows<
  T extends WriteEntityBase & Record<string, unknown>,
>(input: {
  readConfig: ContentTypeConfig<T>
  campaignId: string
  rows: readonly T[]
  overlayFailures: readonly CatalogOverlayListFailure[]
  viewer: ContentReadProjectionViewer
}): Promise<{
  rows: T[]
  overlayFailures: ProjectedCatalogOverlayListFailure[]
}> {
  const summaries = await buildContentCustomizationSummaryMap({
    readConfig: input.readConfig,
    campaignId: input.campaignId,
    systemRows: input.rows,
    overlayFailures: input.overlayFailures,
    viewerIsManager: input.viewer.viewerIsManager,
  })

  const projectedRows = input.rows.map((row) =>
    projectContentReadModel(row, {
      viewer: input.viewer,
      customization: summaries.get(row.id),
    }),
  )

  const projectedFailures = input.overlayFailures.map((failure) =>
    projectOverlayFailureReadModel(failure, {
      viewer: input.viewer,
      customization: summaries.get(failure.targetId),
    }),
  )

  return { rows: projectedRows, overlayFailures: projectedFailures }
}

/** PATCH / reset list-row parity: campaign access, overlay metadata, and customization for managers. */
export async function projectContentEntityWriteResponse<T extends WriteEntityBase>(
  writeConfig: ContentWriteConfig<T>,
  campaignId: string,
  entity: T,
  viewer: ContentReadProjectionViewer,
): Promise<T> {
  const campaign = await findCampaignById(campaignId)
  if (!campaign) {
    return projectContentReadModel(entity as T & Record<string, unknown>, {
      viewer,
    }) as T
  }

  const { items, overlayFailures } = await resolveContentListForCampaign(
    writeConfig.readConfig,
    campaignId,
  )
  const listRow = items.find((row) => row.id === entity.id)
  if (!listRow) {
    return projectContentReadModel(entity as T & Record<string, unknown>, {
      viewer,
    }) as T
  }

  const targetType = writeConfig.campaignAccessTargetType ?? writeConfig.typeName
  const withCampaignAccessRows = await attachCampaignAccessForTargetType(campaignId, targetType, [
    listRow,
  ])
  const withCampaignAccess = withCampaignAccessRows[0]
  if (!withCampaignAccess) {
    return projectContentReadModel(entity as T & Record<string, unknown>, { viewer }) as T
  }

  const summaries = await buildContentCustomizationSummaryMap({
    readConfig: writeConfig.readConfig,
    campaignId,
    systemRows: [withCampaignAccess],
    overlayFailures: overlayFailures.filter((failure) => failure.targetId === entity.id),
    viewerIsManager: viewer.viewerIsManager,
  })

  return projectContentReadModel(withCampaignAccess as T & Record<string, unknown>, {
    viewer,
    customization: summaries.get(entity.id),
  }) as T
}
