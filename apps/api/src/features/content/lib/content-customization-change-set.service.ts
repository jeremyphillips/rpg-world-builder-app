import type {
  CatalogOverlayListFailure,
  ContentCustomizationSummary,
  OverlayChangeEntry,
  OverlayChangeSetIdentityContext,
  OverlayReadDiagnostics,
  SystemOverlayParticipantId,
} from '@rpg/contracts'

import { findCampaignById } from '../../campaign'
import { HttpError } from '../../../lib/http-error'
import { resolveContentListForCampaign } from '../content.service'
import { resolveSubclassesListForCampaign } from '../subclasses/list-subclasses'
import { subclassContentConfig } from '../subclasses/subclasses.config'
import {
  customizationSummaryForOverlayFailure,
  contentCustomizationChangeSetForResolvedSystemRow,
} from './build-content-customization-summaries'
import {
  loadSystemContent,
  loadSystemContentPatches,
  type ContentTypeConfig,
} from './content-type-config'
import type { OverlayPatch } from './resolve-catalog'

const HOMEBREW_CUSTOMIZATION_MESSAGE = 'Homebrew content does not support customization overlays.'
const NON_PARTICIPANT_CUSTOMIZATION_MESSAGE =
  'This content type does not support customization overlays.'

export type ContentCustomizationUnresolvedChangeSet = {
  entityId: string
  summary: ContentCustomizationSummary
  failure: CatalogOverlayListFailure
}

export type ContentCustomizationResolvedChangeSet = {
  entityId: string
  summary: ContentCustomizationSummary
  changes: OverlayChangeEntry[]
  diagnostics: OverlayReadDiagnostics
  identityContext?: OverlayChangeSetIdentityContext
}

export type ContentCustomizationChangeSetResult =
  | ContentCustomizationUnresolvedChangeSet
  | ContentCustomizationResolvedChangeSet

function assertOverlayParticipant<T extends { id: string }>(
  readConfig: ContentTypeConfig<T>,
): SystemOverlayParticipantId {
  const participantId = readConfig.overlayParticipantId
  if (!participantId) {
    throw new HttpError(400, 'bad_request', NON_PARTICIPANT_CUSTOMIZATION_MESSAGE)
  }
  return participantId
}

function assertSystemCatalogRow(record: Record<string, unknown>): void {
  if (record.catalogLayer === 'homebrew') {
    throw new HttpError(400, 'bad_request', HOMEBREW_CUSTOMIZATION_MESSAGE)
  }
}

async function patchForTarget<T extends { id: string }>(
  readConfig: ContentTypeConfig<T>,
  campaignId: string,
  targetId: string,
): Promise<OverlayPatch | undefined> {
  const patches = await loadSystemContentPatches(readConfig, campaignId)
  return patches.find((patch) => patch.targetId === targetId)
}

async function resolvedSystemChangeSetForRecord<T extends { id: string }>(input: {
  readConfig: ContentTypeConfig<T>
  campaignId: string
  participantId: SystemOverlayParticipantId
  record: T
}): Promise<ContentCustomizationResolvedChangeSet> {
  const campaign = await findCampaignById(input.campaignId)
  if (!campaign) {
    throw new HttpError(404, 'not_found', 'Campaign not found.')
  }

  const record = input.record as unknown as Record<string, unknown>
  assertSystemCatalogRow(record)

  const seedById = new Map(
    loadSystemContent(input.readConfig, campaign.rulesetId).map((seed) => [
      seed.id,
      seed as unknown as Record<string, unknown>,
    ]),
  )
  const patch = await patchForTarget(input.readConfig, input.campaignId, input.record.id)
  const resolved = contentCustomizationChangeSetForResolvedSystemRow({
    participantId: input.participantId,
    seedRecord: seedById.get(input.record.id) ?? record,
    row: record,
    patch,
  })

  return {
    entityId: input.record.id,
    summary: resolved.summary,
    changes: resolved.changes,
    diagnostics: resolved.diagnostics,
    identityContext: resolved.identityContext,
  }
}

export async function getContentCustomizationChangeSet<T extends { id: string }>(
  readConfig: ContentTypeConfig<T>,
  campaignId: string,
  entityId: string,
): Promise<ContentCustomizationChangeSetResult> {
  const participantId = assertOverlayParticipant(readConfig)
  const campaign = await findCampaignById(campaignId)
  if (!campaign) {
    throw new HttpError(404, 'not_found', 'Campaign not found.')
  }

  const { items, overlayFailures } = await resolveContentListForCampaign(readConfig, campaignId)
  const overlayFailure = overlayFailures.find((failure) => failure.targetId === entityId)
  if (overlayFailure) {
    const patch = await patchForTarget(readConfig, campaignId, entityId)
    return {
      entityId,
      summary: customizationSummaryForOverlayFailure(patch),
      failure: overlayFailure,
    }
  }

  const entity = items.find((record) => record.id === entityId)
  if (!entity) {
    throw new HttpError(404, 'not_found', 'Content record not found.')
  }

  return resolvedSystemChangeSetForRecord({
    readConfig,
    campaignId,
    participantId,
    record: entity,
  })
}

export async function getSubclassCustomizationChangeSet(
  campaignId: string,
  classId: string,
  subclassId: string,
): Promise<ContentCustomizationChangeSetResult> {
  const participantId = assertOverlayParticipant(subclassContentConfig)
  const campaign = await findCampaignById(campaignId)
  if (!campaign) {
    throw new HttpError(404, 'not_found', 'Campaign not found.')
  }

  const { subclasses, overlayFailures } = await resolveSubclassesListForCampaign(
    campaignId,
    classId,
  )
  const overlayFailure = overlayFailures.find((failure) => failure.targetId === subclassId)
  if (overlayFailure) {
    const patch = await patchForTarget(subclassContentConfig, campaignId, subclassId)
    return {
      entityId: subclassId,
      summary: customizationSummaryForOverlayFailure(patch),
      failure: overlayFailure,
    }
  }

  const subclass = subclasses.find((row) => row.id === subclassId)
  if (!subclass) {
    throw new HttpError(404, 'not_found', 'Subclass not found for this class.')
  }

  return resolvedSystemChangeSetForRecord({
    readConfig: subclassContentConfig,
    campaignId,
    participantId,
    record: subclass,
  })
}
