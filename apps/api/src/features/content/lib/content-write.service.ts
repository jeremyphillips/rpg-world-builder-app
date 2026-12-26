import {
  contentMediaSchema,
  contentStatusToValidationIntent,
  ContentProvenanceWriteError,
  reconcileContentProvenance,
  toApiValidationIssues,
  type ContentMedia,
  type CatalogLayer,
  type ContentProvenanceWriteAuthority,
  type ContentStatus,
  type ContentValidationIntent,
  type SystemRulesetId,
} from '@rpg/contracts'
import { ZodError } from 'zod'
import { ContentKeyError } from '@rpg/contracts'
import type { ClientSession } from 'mongoose'

import { HttpError } from '../../../lib/http-error'
import { findCampaignById } from '../../campaign'
import { resolveContentListForCampaign } from '../content.service'
import { loadSystemContentSlugs } from './content-type-config'
import { normalizeHomebrewWriteInput } from './apply-content-keys'
import { assertSlugAvailable } from './assert-slug-available'
import {
  contentEntityBody,
  resolveSystemCatalogRecord,
  extractSystemOverlayWriteEnvelope,
  overlayPolicyForValidationIntent,
  readOverlayRevision,
  readOverlayVersionFromPatchDocument,
  reconcileSystemOverlayWrite,
  throwOverlayFailure,
} from './resolve-system-overlay.lib'
import type { ContentWriteConfig, ContentWriteContext, HomebrewDoc } from './content-write-config'
import { resolveStoredSchema, resolveWriteInputSchema } from './content-write-config'
import {
  EXPECTED_OVERLAY_VERSION_FIELD,
  overlayVersionPredicate,
  overlayVersionsEqual,
  parseStoredOverlayInput,
  SYSTEM_OVERLAY_INTENT_FIELD,
  type ApiContentTypeKey,
  type SystemOverlayParticipantId,
} from '@rpg/contracts'
import { randomUUID } from 'node:crypto'
import type {
  ContentSlugCollisionPolicy,
  ResolvedContentSlug,
} from './slug/resolve-unique-content-slug'
import {
  asResolvedContentSlug,
  isSlugDuplicateKeyError,
  resolveNextSlugCandidate,
} from './slug/resolve-unique-content-slug'
import { areMongoTransactionsEnabled, runInTransaction } from '../../../lib/mongo-transaction'

function isPatchTargetDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code?: number }).code === 11000
  )
}
import {
  extractCatalogMediaWriteEnvelope,
  isCatalogMediaContentType,
  reconcileCatalogContentMediaWithSession,
} from './apply-content-catalog-media.lib'
import { deepMerge } from './deep-merge'

const MAX_SLUG_ATTEMPTS = 5

function withCanonicalContentMediaRoles(media: ContentMedia): ContentMedia {
  return contentMediaSchema.parse({ ...media, roles: media.roles ?? {} })
}

export interface CreateHomebrewContentOptions {
  status?: ContentStatus
  catalogLayer?: CatalogLayer
  slugCollisionPolicy?: ContentSlugCollisionPolicy
  resolvedSlug?: ResolvedContentSlug
  /** Skip nested id assignment — duplicate transform already regenerated authored ids. */
  preserveNestedIds?: boolean
  /** Bind every Mongo operation performed by this create to an existing transaction. */
  session?: ClientSession
  provenanceAuthority?: ContentProvenanceWriteAuthority
  provenanceSourceEntity?: Record<string, unknown>
  contentTypeKey?: ApiContentTypeKey
}

type StoredEntity = {
  id: string
  slug: string
  catalogLayer: CatalogLayer
  status: ContentStatus
  campaignId: string | null
  provenance?: unknown
}

function stripUndefined(input: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(Object.entries(input).filter(([, v]) => v !== undefined))
}

function wrapContentProvenanceWriteError(err: unknown): never {
  if (err instanceof ContentProvenanceWriteError) {
    throw new HttpError(400, err.code, err.message)
  }
  throw err
}

function stripRecordProvenance(input: Record<string, unknown>): Record<string, unknown> {
  const { provenance: _provenance, ...rest } = input
  return rest
}

function extractRecordProvenance(input: Record<string, unknown>): unknown | undefined {
  return input.provenance
}

function applyRecordProvenanceReconciliation(args: {
  authority: ContentProvenanceWriteAuthority
  catalogLayer: CatalogLayer
  rulesetId: SystemRulesetId
  contentTypeKey?: ApiContentTypeKey
  normalized: Record<string, unknown>
  existing?: Record<string, unknown>
  provenanceSource?: Record<string, unknown>
}): { normalized: Record<string, unknown>; provenance?: unknown } {
  try {
    const reconciled = reconcileContentProvenance({
      authority: args.authority,
      catalogLayer: args.catalogLayer,
      rulesetId: args.rulesetId,
      contentTypeKey: args.contentTypeKey,
      normalized: args.normalized,
      existing: args.existing,
      provenanceSource: args.provenanceSource,
    })
    const provenance = extractRecordProvenance(reconciled)
    return { normalized: stripRecordProvenance(reconciled), provenance }
  } catch (err) {
    wrapContentProvenanceWriteError(err)
  }
}

async function loadCampaignSlugs<T extends StoredEntity>(
  config: ContentWriteConfig<T>,
  campaignId: string,
  rulesetId: Parameters<ContentWriteConfig<T>['readConfig']['loadHomebrew']>[1],
  session?: ClientSession,
): Promise<Set<string>> {
  if (session) {
    const records = await config.homebrewModel
      .find({ campaignId, rulesetId })
      .select({ slug: 1 })
      .session(session)
      .lean<Array<{ slug: string }>>()
    return new Set(records.map((record) => record.slug))
  }
  const homebrew = await config.readConfig.loadHomebrew(campaignId, rulesetId)
  return new Set(homebrew.map((record) => record.slug))
}

function wrapContentKeyError(err: unknown): never {
  if (err instanceof ContentKeyError) {
    throw new HttpError(400, 'stable_id_conflict', err.message)
  }
  throw err
}

function normalizeWriteInput(
  raw: unknown,
  existingBody?: Record<string, unknown>,
  mode: 'create' | 'update' | 'duplicate' = 'create',
): Record<string, unknown> {
  try {
    return normalizeHomebrewWriteInput(raw, existingBody, mode) as Record<string, unknown>
  } catch (err) {
    wrapContentKeyError(err)
  }
}

function mergeHomebrewEffectiveBody(
  existingBody: Record<string, unknown>,
  input: Record<string, unknown>,
): Record<string, unknown> {
  const merged = deepMerge(existingBody, stripUndefined(input))
  for (const [key, value] of Object.entries(merged)) {
    if (value === null) delete merged[key]
  }
  return merged
}

function seedRecordForSystemEntity<T extends StoredEntity>(
  config: ContentWriteConfig<T>,
  existing: T,
): Record<string, unknown> | undefined {
  const rulesetId = (existing as { rulesetId?: SystemRulesetId }).rulesetId
  const load = config.readConfig.system?.load
  if (!rulesetId || !load) return undefined
  const seed = load(rulesetId).find((row) => row.id === existing.id)
  if (!seed) return undefined
  return seed as unknown as Record<string, unknown>
}

function seedBodyForSystemEntity<T extends StoredEntity>(
  config: ContentWriteConfig<T>,
  existing: T,
): Record<string, unknown> | undefined {
  const seedRecord = seedRecordForSystemEntity(config, existing)
  if (!seedRecord) return undefined
  return contentEntityBody(seedRecord)
}

function overlayParticipantForConfig<T extends StoredEntity>(
  config: ContentWriteConfig<T>,
): SystemOverlayParticipantId {
  const participantId = config.readConfig.overlayParticipantId
  if (!participantId) {
    throw new HttpError(
      500,
      'internal_error',
      'Patchable content type is missing overlay participant wiring.',
    )
  }
  return participantId
}

function applyAtomicMediaToStoredOverlay(
  stored: Record<string, unknown>,
  media: unknown,
): Record<string, unknown> {
  const base = stored as {
    set?: Record<string, unknown>
    version: 1
    revision: number
  }
  return {
    ...base,
    set: { ...(base.set ?? {}), media },
  }
}

type StoredOverlayPatchDocument = {
  generation?: string
  patch: unknown
}

/**
 * Insert or version-gated update of a campaign system overlay patch document.
 * Owns optimistic-concurrency write outcomes (stale / duplicate) for {@link updateSystemPatch}.
 */
async function persistSystemOverlayPatchDocument(input: {
  patchModel: NonNullable<ContentWriteConfig<StoredEntity>['patchModel']>
  campaignId: string
  entityId: string
  existingPatchDoc: StoredOverlayPatchDocument | null
  stored: Record<string, unknown>
  expectedOverlayVersion: string | null
  session?: ClientSession
}): Promise<StoredOverlayPatchDocument> {
  const {
    patchModel,
    campaignId,
    entityId,
    existingPatchDoc,
    stored,
    expectedOverlayVersion,
    session,
  } = input
  const sessionOpt = session ? { session } : {}

  if (existingPatchDoc === null) {
    if (expectedOverlayVersion !== null) {
      throw new HttpError(409, 'stale_revision', 'Content overlay revision is stale.')
    }
    try {
      const inserted = await patchModel.collection.insertOne(
        {
          campaignId,
          targetId: entityId,
          generation: randomUUID(),
          patch: stored,
        },
        sessionOpt,
      )
      const loaded = (await patchModel.collection.findOne(
        { _id: inserted.insertedId },
        sessionOpt,
      )) as StoredOverlayPatchDocument | null
      if (!loaded) {
        throw new HttpError(500, 'internal_error', 'Failed to load inserted overlay patch.')
      }
      return loaded
    } catch (error) {
      if (isPatchTargetDuplicateKeyError(error)) {
        throw new HttpError(409, 'stale_revision', 'Content overlay revision is stale.')
      }
      throw error
    }
  }

  const updated = (await patchModel.collection.findOneAndUpdate(
    overlayVersionPredicate(campaignId, entityId, expectedOverlayVersion),
    { $set: { patch: stored } },
    {
      returnDocument: 'after',
      session,
    },
  )) as StoredOverlayPatchDocument | null

  if (!updated) {
    throw new HttpError(409, 'stale_revision', 'Content overlay revision is stale.')
  }
  return updated
}

function reconcileSystemWriteFromUpdate<T extends StoredEntity>(
  config: ContentWriteConfig<T>,
  existing: T,
  existingPatchDoc: StoredOverlayPatchDocument | null,
  update: Record<string, unknown>,
  rawNormalized: Record<string, unknown>,
  validationIntent: ContentValidationIntent,
): {
  mergedBody: Record<string, unknown>
  stored: Record<string, unknown>
  unchanged: boolean
  expectedOverlayVersion: string | null
} {
  const existingPatch = existingPatchDoc?.patch
  const participantId = overlayParticipantForConfig(config)
  const policy = overlayPolicyForValidationIntent(participantId, validationIntent)
  const seedRecord = seedRecordForSystemEntity(config, existing)
  const seedBody =
    seedBodyForSystemEntity(config, existing) ??
    contentEntityBody(existing as unknown as Record<string, unknown>)
  const { intent, expectedOverlayVersion } = extractSystemOverlayWriteEnvelope(update)

  const currentRevision = readOverlayRevision(existingPatch ?? null)
  const currentOverlayVersion = readOverlayVersionFromPatchDocument(existingPatchDoc)
  if (!overlayVersionsEqual(expectedOverlayVersion, currentOverlayVersion)) {
    throw new HttpError(409, 'stale_revision', 'Content overlay revision is stale.', {
      overlayVersion: currentOverlayVersion,
    })
  }

  const legacyBodyKeys = Object.keys(stripUndefined(rawNormalized)).filter(
    (key) =>
      key !== SYSTEM_OVERLAY_INTENT_FIELD &&
      key !== EXPECTED_OVERLAY_VERSION_FIELD &&
      key !== 'provenance' &&
      key !== 'media' &&
      key !== 'slug',
  )
  if (legacyBodyKeys.length > 0) {
    throw new HttpError(
      400,
      'bad_request',
      'System content updates must use overlay intent instead of partial body fields.',
    )
  }

  const reconciled = reconcileSystemOverlayWrite({
    seedBody,
    storedInput: existingPatch ?? null,
    intent,
    policy,
    currentRevision,
  })

  const mediaUpdate = Object.prototype.hasOwnProperty.call(rawNormalized, 'media')
    ? rawNormalized.media
    : Object.prototype.hasOwnProperty.call(update, 'media')
      ? update.media
      : undefined
  const mediaChanged = mediaUpdate !== undefined
  let stored: Record<string, unknown> = reconciled.stored
  if (mediaChanged) {
    stored = applyAtomicMediaToStoredOverlay(stored, mediaUpdate)
    if (reconciled.unchanged) {
      stored = { ...stored, revision: currentRevision + 1 }
    }
  }

  const publishedRecord =
    seedRecord !== undefined
      ? resolveSystemCatalogRecord(seedRecord, stored, policy)
      : { ...contentEntityBody(existing as unknown as Record<string, unknown>), ...reconciled.body }
  const mergedBody = contentEntityBody(
    mediaChanged ? { ...publishedRecord, media: mediaUpdate } : publishedRecord,
  )

  const unchanged = reconciled.unchanged && !mediaChanged

  return { mergedBody, stored, unchanged, expectedOverlayVersion }
}

function parsePersistedWriteInput<T extends StoredEntity>(
  config: ContentWriteConfig<T>,
  normalized: Record<string, unknown>,
  mode: 'create' | 'update',
  validationIntent: ContentValidationIntent,
): Record<string, unknown> {
  const schema = resolveWriteInputSchema(config, mode, validationIntent)
  const parsed = schema.parse(normalized) as Record<string, unknown>
  return parsed
}

function buildWriteContext(
  campaignId: string,
  rulesetId: SystemRulesetId,
  mode: 'create' | 'update',
  validationIntent: ContentValidationIntent,
  input: Record<string, unknown>,
  normalized: Record<string, unknown>,
  existing?: StoredEntity,
  effectiveBody?: Record<string, unknown>,
): ContentWriteContext {
  return {
    campaignId,
    rulesetId,
    mode,
    validationIntent,
    input,
    normalized,
    existing,
    effectiveBody,
  }
}

/** Shared write and promotion hook entry. */
export async function runValidateBeforeWrite<T extends StoredEntity>(
  config: ContentWriteConfig<T>,
  ctx: ContentWriteContext,
): Promise<void> {
  if (ctx.effectiveBody) {
    const existing = ctx.existing as Record<string, unknown> | undefined
    const existingBody = existing && contentEntityBody(existing)
    const envelope =
      existing && existingBody
        ? Object.fromEntries(
            Object.entries(existing).filter(([key]) => !Object.hasOwn(existingBody, key)),
          )
        : undefined
    const schema = existing
      ? resolveStoredSchema(config, ctx.validationIntent)
      : ctx.validationIntent === 'publish'
        ? config.bodySchema
        : undefined
    const status = ctx.validationIntent === 'publish' ? 'published' : 'draft'
    const candidate = envelope ? { ...envelope, ...ctx.effectiveBody, status } : ctx.effectiveBody
    const parsed = schema?.safeParse(candidate)
    if (parsed && !parsed.success) {
      throw new HttpError(400, 'validation_error', 'Content is incomplete or invalid.', {
        issues: toApiValidationIssues(parsed.error.issues),
      })
    }
  }
  await config.validateBeforeWrite?.(ctx)
}

async function finalizeWriteResult<T extends StoredEntity>(
  config: ContentWriteConfig<T>,
  ctx: ContentWriteContext,
  entity: T,
): Promise<T> {
  if (config.afterWrite) {
    return config.afterWrite({ ...ctx, entity }) as Promise<T>
  }
  return entity
}

function splitMongoUpdate(update: Record<string, unknown>): {
  set: Record<string, unknown>
  unset: Record<string, 1>
} {
  const set: Record<string, unknown> = {}
  const unset: Record<string, 1> = {}

  for (const [key, value] of Object.entries(update)) {
    if (value === null) unset[key] = 1
    else if (value !== undefined) set[key] = value
  }

  return { set, unset }
}

async function updateHomebrewRecord<T extends StoredEntity>(
  config: ContentWriteConfig<T>,
  campaignId: string,
  _rulesetId: Parameters<ContentWriteConfig<T>['readConfig']['loadHomebrew']>[1],
  entityId: string,
  existing: T,
  update: Record<string, unknown>,
  session?: ClientSession,
): Promise<T> {
  const doc = await config.homebrewModel
    .findOne({ _id: entityId, campaignId })
    .session(session ?? null)
    .lean<HomebrewDoc>()
  if (!doc) {
    throw new HttpError(404, 'not_found', 'Homebrew record not found.')
  }

  delete update.slug

  const patch = config.prepareHomebrewUpdate
    ? config.prepareHomebrewUpdate(doc, update)
    : stripUndefined(update)

  const { set, unset } = splitMongoUpdate(patch)
  const mongoUpdate: { $set?: Record<string, unknown>; $unset?: Record<string, 1> } = {}
  if (Object.keys(set).length > 0) mongoUpdate.$set = set
  if (Object.keys(unset).length > 0) mongoUpdate.$unset = unset

  const updated = await config.homebrewModel
    .findOneAndUpdate({ _id: entityId, campaignId, status: existing.status }, mongoUpdate, {
      returnDocument: 'after',
      session,
    })
    .lean<HomebrewDoc>()
  if (!updated) {
    throw new HttpError(
      409,
      'stale_revision',
      'Content changed during the update. Reload and try again.',
    )
  }

  const entity = config.toHomebrewEntity(updated)
  const validationIntent = contentStatusToValidationIntent(
    (entity.status ?? 'published') as ContentStatus,
  )
  return resolveStoredSchema(config, validationIntent).parse(entity)
}

function parseSystemPatchedStoredEntity<T extends StoredEntity>(
  config: ContentWriteConfig<T>,
  existing: T,
  stored: Record<string, unknown>,
  validationIntent: ContentValidationIntent,
): T {
  const existingRecord = existing as Record<string, unknown>
  const participantId = overlayParticipantForConfig(config)
  const policy = overlayPolicyForValidationIntent(participantId, validationIntent)
  const seedRecord = seedRecordForSystemEntity(config, existing)
  if (!seedRecord) {
    throw new HttpError(500, 'internal_error', 'System entity is missing a catalog seed row.')
  }
  const published = {
    ...resolveSystemCatalogRecord(seedRecord, stored, policy),
    status: existing.status,
    catalogLayer: existing.catalogLayer,
    campaignId: existing.campaignId,
  }
  const reconciledBody = reconcileContentProvenance({
    authority: 'preserve',
    catalogLayer: 'system',
    rulesetId: existingRecord.rulesetId as SystemRulesetId,
    contentTypeKey: config.typeName as ApiContentTypeKey,
    normalized: published,
    existing: existingRecord,
  })
  const entityForParse = {
    ...reconciledBody,
    id: existing.id,
    slug: existing.slug,
    catalogLayer: existing.catalogLayer,
    status: existing.status,
    campaignId: existing.campaignId,
    rulesetId: existingRecord.rulesetId,
    createdAt: existingRecord.createdAt,
    updatedAt: existingRecord.updatedAt,
    // Preserve seed-row identity metadata across the stored-schema round-trip so
    // write responses stay list-row complete (form dirty QA / cached-row replace).
    seedRowIdsByPath: existingRecord.seedRowIdsByPath,
  }

  try {
    return config.storedSchema.parse(entityForParse as unknown as T)
  } catch (err) {
    if (err instanceof ZodError) {
      throw new HttpError(400, 'validation_error', 'System overlay update is invalid.', {
        issues: toApiValidationIssues(err.issues),
      })
    }
    throw err
  }
}

async function updateSystemPatch<T extends StoredEntity>(
  config: ContentWriteConfig<T>,
  campaignId: string,
  _rulesetId: SystemRulesetId,
  entityId: string,
  existing: T,
  update: Record<string, unknown>,
  rawNormalized: Record<string, unknown>,
  session?: ClientSession,
): Promise<T> {
  if (!config.patchModel) {
    throw new HttpError(400, 'not_patchable', 'This content type does not support system patches.')
  }

  const validationIntent = contentStatusToValidationIntent(existing.status)

  const existingPatchDoc = (await config.patchModel.collection.findOne(
    { campaignId, targetId: entityId },
    session ? { session } : {},
  )) as StoredOverlayPatchDocument | null

  const existingPatch = existingPatchDoc?.patch
  const parsedExisting = parseStoredOverlayInput(existingPatch ?? null)
  if (existingPatch !== undefined && !parsedExisting.ok) {
    throwOverlayFailure(parsedExisting.failure)
  }

  const { stored, unchanged, expectedOverlayVersion } = reconcileSystemWriteFromUpdate(
    config,
    existing,
    existingPatchDoc,
    update,
    rawNormalized,
    validationIntent,
  )

  const parsed = parseSystemPatchedStoredEntity(config, existing, stored, validationIntent)

  const patchDocumentForRead = unchanged
    ? existingPatchDoc
    : await persistSystemOverlayPatchDocument({
        patchModel: config.patchModel,
        campaignId,
        entityId,
        existingPatchDoc,
        stored,
        expectedOverlayVersion,
        session,
      })

  const overlayVersion = readOverlayVersionFromPatchDocument(patchDocumentForRead)
  return {
    ...(parsed as Record<string, unknown>),
    ...(overlayVersion !== null ? { overlayVersion } : {}),
  } as unknown as T
}

async function saveNewHomebrewRecordWithOptionalMedia<T extends StoredEntity>(
  config: ContentWriteConfig<T>,
  input: {
    campaignId: string
    rulesetId: SystemRulesetId
    slug: string
    status: ContentStatus
    body: Record<string, unknown>
    provenance?: unknown
    mediaEnvelope?: ReturnType<typeof extractCatalogMediaWriteEnvelope>
    validationIntent: ContentValidationIntent
    session?: ClientSession
  },
): Promise<T> {
  const { media: _pendingMedia, ...bodyWithoutMedia } = input.body
  const created = new config.homebrewModel({
    campaignId: input.campaignId,
    rulesetId: input.rulesetId,
    slug: input.slug,
    status: input.status,
    ...(input.provenance !== undefined && { provenance: input.provenance }),
    ...(input.mediaEnvelope ? bodyWithoutMedia : input.body),
  })
  await created.save(input.session ? { session: input.session } : undefined)
  const entityId = String(created._id)

  if (input.mediaEnvelope) {
    if (!input.session) {
      throw new HttpError(
        500,
        'internal_error',
        'Catalog media create requires an active MongoDB session.',
      )
    }
    const reconciledMedia = withCanonicalContentMediaRoles(
      await reconcileCatalogContentMediaWithSession(
        {
          config,
          campaignId: input.campaignId,
          entityId,
          catalogLayer: 'homebrew',
          slug: input.slug,
          rulesetId: input.rulesetId,
          envelope: input.mediaEnvelope,
          mode: 'create',
          currentMedia: null,
        },
        input.session,
      ),
    )
    await config.homebrewModel.updateOne(
      { _id: entityId, campaignId: input.campaignId },
      { $set: { media: reconciledMedia } },
      { session: input.session },
    )
    created.set('media', reconciledMedia)
  }

  let entity = config.toHomebrewEntity(created.toObject() as unknown as HomebrewDoc) as T
  if (input.mediaEnvelope) {
    const media = (entity as T & { media?: ContentMedia }).media
    if (media !== undefined) {
      entity = {
        ...entity,
        media: withCanonicalContentMediaRoles(media),
      } as T
    }
  }
  return resolveStoredSchema(config, input.validationIntent).parse(entity)
}

type HomebrewCreatePersistInput = {
  campaignId: string
  rulesetId: SystemRulesetId
  slug: string
  status: ContentStatus
  body: Record<string, unknown>
  provenance?: unknown
  mediaEnvelope?: ReturnType<typeof extractCatalogMediaWriteEnvelope>
  validationIntent: ContentValidationIntent
}

async function persistResolvedHomebrewCreate<T extends StoredEntity>(
  config: ContentWriteConfig<T>,
  writeCtxWithSlug: ContentWriteContext,
  saveInput: HomebrewCreatePersistInput,
  optionsSession?: ClientSession,
): Promise<T> {
  const parsed = saveInput.mediaEnvelope
    ? optionsSession
      ? await saveNewHomebrewRecordWithOptionalMedia(config, {
          ...saveInput,
          session: optionsSession,
        })
      : await runInTransaction((session) =>
          saveNewHomebrewRecordWithOptionalMedia(config, { ...saveInput, session }),
        )
    : await saveNewHomebrewRecordWithOptionalMedia(config, {
        ...saveInput,
        session: optionsSession,
      })
  return finalizeWriteResult(config, writeCtxWithSlug, parsed)
}

async function createHomebrewWithSlugRetries<T extends StoredEntity>(
  config: ContentWriteConfig<T>,
  params: {
    campaignId: string
    rulesetId: SystemRulesetId
    validationIntent: ContentValidationIntent
    input: Record<string, unknown>
    normalized: Record<string, unknown>
    body: Record<string, unknown>
    provenance?: unknown
    requestedName: string
    status: ContentStatus
    mediaEnvelope?: ReturnType<typeof extractCatalogMediaWriteEnvelope>
    slugCollisionPolicy: ContentSlugCollisionPolicy
    options: CreateHomebrewContentOptions
  },
): Promise<T> {
  const {
    campaignId,
    rulesetId,
    validationIntent,
    input,
    normalized,
    body,
    provenance,
    requestedName,
    status,
    mediaEnvelope,
    slugCollisionPolicy,
    options,
  } = params

  for (let attempt = 0; attempt < MAX_SLUG_ATTEMPTS; attempt++) {
    const slug = await resolveSlugForCreateAttempt({
      attempt,
      resolvedSlug: options.resolvedSlug,
      slugCollisionPolicy,
      contentType: config.typeName as ApiContentTypeKey,
      campaignId,
      name: requestedName,
      rulesetId,
      config,
      session: options.session,
    })

    const slugCheckedInput = { ...input, slug }
    const writeCtxWithSlug = buildWriteContext(
      campaignId,
      rulesetId,
      'create',
      validationIntent,
      slugCheckedInput,
      { ...normalized, slug },
    )

    try {
      return await persistResolvedHomebrewCreate(
        config,
        writeCtxWithSlug,
        {
          campaignId,
          rulesetId,
          slug,
          status,
          body,
          provenance,
          mediaEnvelope,
          validationIntent,
        },
        options.session,
      )
    } catch (error) {
      if (!isSlugDuplicateKeyError(error) || slugCollisionPolicy !== 'suffix') {
        throw error
      }
    }
  }

  throw new HttpError(409, 'slug_conflict', 'Could not allocate a unique slug for this content.')
}

function provenanceAuthorityForCreate(
  options: CreateHomebrewContentOptions,
): ContentProvenanceWriteAuthority {
  if (options.provenanceAuthority) return options.provenanceAuthority
  if (options.provenanceSourceEntity) return 'carry'
  return 'preserve'
}

async function prepareHomebrewCreateProvenance<T extends StoredEntity>(
  config: ContentWriteConfig<T>,
  campaignId: string,
  normalizedRaw: Record<string, unknown>,
  options: CreateHomebrewContentOptions,
): Promise<{
  rulesetId: SystemRulesetId
  normalized: Record<string, unknown>
  provenance?: unknown
}> {
  const campaign = await findCampaignById(campaignId)
  if (!campaign) {
    throw new HttpError(404, 'not_found', 'Campaign not found.')
  }

  const reconciled = applyRecordProvenanceReconciliation({
    authority: provenanceAuthorityForCreate(options),
    catalogLayer: 'homebrew',
    rulesetId: campaign.rulesetId,
    contentTypeKey: options.contentTypeKey ?? (config.typeName as ApiContentTypeKey),
    normalized: normalizedRaw,
    provenanceSource: options.provenanceSourceEntity,
  })
  return { rulesetId: campaign.rulesetId, ...reconciled }
}

/** Create a campaign-owned homebrew record for a content type. */
export async function createHomebrewContent<T extends StoredEntity>(
  config: ContentWriteConfig<T>,
  campaignId: string,
  rawInput: unknown,
  options: CreateHomebrewContentOptions = {},
): Promise<T> {
  const status = options.status ?? 'published'
  const slugCollisionPolicy = options.slugCollisionPolicy ?? 'reject'
  const validationIntent = contentStatusToValidationIntent(status)
  const writeMode = options.preserveNestedIds ? 'duplicate' : 'create'
  const normalizedRaw = normalizeWriteInput(rawInput, undefined, writeMode)
  const mediaEnvelope = isCatalogMediaContentType(config.typeName)
    ? extractCatalogMediaWriteEnvelope(normalizedRaw)
    : undefined

  if (mediaEnvelope && !areMongoTransactionsEnabled()) {
    throw new HttpError(
      503,
      'transactions_unavailable',
      'Content media writes require MongoDB transactions.',
    )
  }

  const { rulesetId, normalized, provenance } = await prepareHomebrewCreateProvenance(
    config,
    campaignId,
    normalizedRaw,
    options,
  )

  const input = parsePersistedWriteInput(config, normalized, 'create', validationIntent)
  const writeCtx = buildWriteContext(
    campaignId,
    rulesetId,
    'create',
    validationIntent,
    input,
    normalized,
    undefined,
    config.bodyFromCreateInput(input),
  )
  await runValidateBeforeWrite(config, writeCtx)

  const requestedName = typeof input.name === 'string' ? input.name : ''
  const body = config.bodyFromCreateInput(input)

  return createHomebrewWithSlugRetries(config, {
    campaignId,
    rulesetId,
    validationIntent,
    input,
    normalized,
    body,
    provenance,
    requestedName,
    status,
    mediaEnvelope,
    slugCollisionPolicy,
    options,
  })
}

async function resolveSlugForCreateAttempt<T extends StoredEntity>({
  attempt,
  resolvedSlug,
  slugCollisionPolicy,
  contentType,
  campaignId,
  name,
  rulesetId,
  config,
  session,
}: {
  attempt: number
  resolvedSlug?: ResolvedContentSlug
  slugCollisionPolicy: ContentSlugCollisionPolicy
  contentType: ApiContentTypeKey
  campaignId: string
  name: string
  rulesetId: SystemRulesetId
  config: ContentWriteConfig<T>
  session?: ClientSession
}): Promise<string> {
  if (attempt === 0 && resolvedSlug) {
    const campaignSlugs = await loadCampaignSlugs(config, campaignId, rulesetId, session)
    if (slugCollisionPolicy === 'reject') {
      assertSlugAvailable({
        slug: resolvedSlug,
        systemSlugs: loadSystemContentSlugs(config.readConfig, rulesetId),
        campaignSlugs,
      })
    }
    return resolvedSlug
  }

  if (slugCollisionPolicy === 'suffix') {
    const next = await resolveNextSlugCandidate({ contentType, campaignId, name })
    return next
  }

  const slug = asResolvedContentSlug(deriveSlugFromInputName(name))
  const campaignSlugs = await loadCampaignSlugs(config, campaignId, rulesetId, session)
  assertSlugAvailable({
    slug,
    systemSlugs: loadSystemContentSlugs(config.readConfig, rulesetId),
    campaignSlugs,
  })
  return slug
}

function deriveSlugFromInputName(name: string): string {
  const normalized = normalizeHomebrewWriteInput({ name }, undefined, 'create') as Record<
    string,
    unknown
  >
  const slug = normalized.slug
  if (typeof slug !== 'string') {
    throw new HttpError(400, 'bad_request', 'Create input must include a non-empty name.')
  }
  return slug
}

/** Validate a complete create, including hooks and slug availability, without mutating MongoDB. */
export async function validateHomebrewContentCreate<T extends StoredEntity>(
  config: ContentWriteConfig<T>,
  campaignId: string,
  rawInput: unknown,
  options: Pick<CreateHomebrewContentOptions, 'status' | 'session'> = {},
): Promise<void> {
  const status = options.status ?? 'published'
  const validationIntent = contentStatusToValidationIntent(status)
  const normalized = normalizeWriteInput(rawInput)
  const input = parsePersistedWriteInput(config, normalized, 'create', validationIntent)
  const campaign = await findCampaignById(campaignId)
  if (!campaign) {
    throw new HttpError(404, 'not_found', 'Campaign not found.')
  }

  const writeCtx = buildWriteContext(
    campaignId,
    campaign.rulesetId,
    'create',
    validationIntent,
    input,
    normalized,
    undefined,
    config.bodyFromCreateInput(input),
  )
  await runValidateBeforeWrite(config, writeCtx)
  await resolveSlugForCreateAttempt({
    attempt: 0,
    slugCollisionPolicy: 'reject',
    contentType: config.typeName as ApiContentTypeKey,
    campaignId,
    name: typeof input.name === 'string' ? input.name : '',
    rulesetId: campaign.rulesetId,
    config,
    session: options.session,
  })
}

/** Resolve a catalog entity for write/delete guards — shared by update and deletion. */
export async function resolveContentEntityForWrite<T extends StoredEntity>(
  config: ContentWriteConfig<T>,
  campaignId: string,
  entityId: string,
): Promise<{ campaign: NonNullable<Awaited<ReturnType<typeof findCampaignById>>>; entity: T }> {
  const campaign = await findCampaignById(campaignId)
  if (!campaign) {
    throw new HttpError(404, 'not_found', 'Campaign not found.')
  }

  const { items: catalog, overlayFailures } = await resolveContentListForCampaign(
    config.readConfig,
    campaignId,
  )
  const existing = catalog.find((record) => record.id === entityId)
  if (!existing) {
    const overlayFailure = overlayFailures.find((failure) => failure.targetId === entityId)
    if (overlayFailure) {
      throw new HttpError(409, overlayFailure.code, overlayFailure.message)
    }
    throw new HttpError(404, 'not_found', 'Content record not found.')
  }

  if (existing.catalogLayer === 'homebrew' && existing.campaignId !== campaignId) {
    throw new HttpError(403, 'forbidden', 'Cannot edit homebrew from another campaign.')
  }

  return { campaign, entity: existing }
}

async function resolveUpdateEffectiveBody<T extends StoredEntity>(
  config: ContentWriteConfig<T>,
  campaignId: string,
  existing: T,
  existingBody: Record<string, unknown>,
  update: Record<string, unknown>,
  rawNormalized: Record<string, unknown>,
): Promise<Record<string, unknown>> {
  if (existing.catalogLayer === 'homebrew') {
    return mergeHomebrewEffectiveBody(existingBody, update)
  }
  if (!config.patchModel) {
    return mergeHomebrewEffectiveBody(existingBody, update)
  }
  const validationIntent = contentStatusToValidationIntent(existing.status)
  const existingPatchDoc = (await config.patchModel.collection.findOne({
    campaignId,
    targetId: existing.id,
  })) as StoredOverlayPatchDocument | null
  return reconcileSystemWriteFromUpdate(
    config,
    existing,
    existingPatchDoc,
    update,
    rawNormalized,
    validationIntent,
  ).mergedBody
}

/** Update a homebrew record or upsert a system overlay patch. */
export async function updateContentEntity<T extends StoredEntity>(
  config: ContentWriteConfig<T>,
  campaignId: string,
  entityId: string,
  rawInput: unknown,
): Promise<T> {
  const { campaign, entity: existing } = await resolveContentEntityForWrite(
    config,
    campaignId,
    entityId,
  )

  const existingBody = contentEntityBody(existing as unknown as Record<string, unknown>)
  const normalizedRaw = normalizeWriteInput(rawInput, existingBody, 'update')
  const mediaEnvelope = isCatalogMediaContentType(config.typeName)
    ? extractCatalogMediaWriteEnvelope(normalizedRaw)
    : undefined

  if (mediaEnvelope && !areMongoTransactionsEnabled()) {
    throw new HttpError(
      503,
      'transactions_unavailable',
      'Content media writes require MongoDB transactions.',
    )
  }

  const { normalized, provenance } = applyRecordProvenanceReconciliation({
    authority: 'preserve',
    catalogLayer: existing.catalogLayer,
    rulesetId: campaign.rulesetId,
    contentTypeKey: config.typeName as ApiContentTypeKey,
    normalized: normalizedRaw,
    existing: existing as unknown as Record<string, unknown>,
  })

  const validationIntent = contentStatusToValidationIntent(existing.status)
  const update = parsePersistedWriteInput(config, normalized, 'update', validationIntent)
  const persistPayload =
    provenance !== undefined ? { ...update, provenance } : (update as Record<string, unknown>)
  const effectiveBody = await resolveUpdateEffectiveBody(
    config,
    campaignId,
    existing,
    existingBody,
    update,
    normalizedRaw,
  )
  const writeCtx = buildWriteContext(
    campaignId,
    campaign.rulesetId,
    'update',
    validationIntent,
    update,
    normalized,
    existing,
    effectiveBody,
  )
  await runValidateBeforeWrite(config, writeCtx)

  const persistUpdate = async (payload: Record<string, unknown>, session?: ClientSession) => {
    if (existing.catalogLayer === 'homebrew') {
      return updateHomebrewRecord(
        config,
        campaignId,
        campaign.rulesetId,
        entityId,
        existing,
        payload,
        session,
      )
    }
    return updateSystemPatch(
      config,
      campaignId,
      campaign.rulesetId,
      entityId,
      existing,
      payload,
      normalizedRaw,
      session,
    )
  }

  if (mediaEnvelope) {
    const slug = existing.slug
    const updated = await runInTransaction(async (session) => {
      const reconciledMedia = withCanonicalContentMediaRoles(
        await reconcileCatalogContentMediaWithSession(
          {
            config,
            campaignId,
            entityId,
            catalogLayer: existing.catalogLayer,
            slug,
            rulesetId: campaign.rulesetId,
            envelope: mediaEnvelope,
            mode: 'update',
          },
          session,
        ),
      )
      return persistUpdate({ ...persistPayload, media: reconciledMedia }, session)
    })
    return finalizeWriteResult(config, writeCtx, updated)
  }

  const updated = await persistUpdate(persistPayload)
  return finalizeWriteResult(config, writeCtx, updated)
}
