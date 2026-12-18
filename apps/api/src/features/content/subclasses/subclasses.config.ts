import type { Subclass } from '@rpg/contracts'
import {
  createSubclassInputSchema,
  subclassBodySchema,
  subclassSchema,
  updateSubclassInputSchema,
} from '@rpg/contracts'

import { assertContentSpellReferences } from '../lib/assert-content-spell-references'
import { resolveValidatedWriteBody } from '../lib/resolve-system-overlay.lib'
import type { ContentTypeConfig } from '../lib/content-type-config'
import type {
  ContentWriteConfig,
  ContentWriteContext,
  HomebrewDoc,
} from '../lib/content-write-config'
import type { OverlayPatch } from '../lib/resolve-catalog'
import { homebrewContentEnvelope } from '../lib/homebrew-envelope'
import { loadSeedSubclasses, seedSubclassSlugs } from '@rpg/catalog/classes'
import {
  assertSubclassParentClassExists,
  assertSubclassRouteClassId,
} from './assert-subclass-parent-class'
import { HomebrewSubclassModel, type HomebrewSubclassSchemaType } from './homebrew-subclass.model'
import { SubclassPatchModel } from './subclass-patch.model'

type HomebrewSubclassRecord = HomebrewSubclassSchemaType & { _id: unknown }

interface SubclassPatchRecord {
  targetId: string
  generation: string
  patch: Record<string, unknown>
}

function toHomebrewSubclass(doc: HomebrewDoc): Subclass {
  const record = doc as HomebrewSubclassRecord
  return {
    ...homebrewContentEnvelope(record),
    name: record.name,
    classId: record.classId,
    ...(record.description !== undefined && { description: record.description }),
    ...(record.tagline !== undefined && { tagline: record.tagline }),
    features: (record.features ?? []) as Subclass['features'],
  } as Subclass
}

function bodyFromCreateInput(input: Record<string, unknown>): Record<string, unknown> {
  const { slug: _slug, ...body } = input
  return body
}

async function validateSubclassBeforeWrite(ctx: ContentWriteContext): Promise<void> {
  const classId =
    (typeof ctx.input.classId === 'string' && ctx.input.classId) ||
    (ctx.existing as { classId?: string } | undefined)?.classId

  if (typeof classId !== 'string' || !classId) {
    throw new Error('Subclass writes require a parent classId.')
  }

  await assertSubclassParentClassExists(ctx.campaignId, classId)
  await assertContentSpellReferences(
    ctx,
    resolveValidatedWriteBody({
      effectiveBody: ctx.effectiveBody,
      mode: ctx.mode,
      existing: ctx.existing as Record<string, unknown> | undefined,
      input: ctx.input,
    }),
  )
}

export const subclassContentConfig: ContentTypeConfig<Subclass> = {
  type: 'subclasses',
  overlayParticipantId: 'subclasses',
  system: {
    load: loadSeedSubclasses,
    slugs: seedSubclassSlugs,
    loadPatches: async (campaignId) => {
      const docs = await SubclassPatchModel.find({ campaignId }).lean<SubclassPatchRecord[]>()
      return docs.map<OverlayPatch>((d) => ({
        targetId: d.targetId,
        generation: d.generation,
        patch: d.patch,
      }))
    },
  },
  loadHomebrew: async (campaignId, rulesetId) => {
    const docs = await HomebrewSubclassModel.find({ campaignId, rulesetId }).lean<
      HomebrewSubclassRecord[]
    >()
    return docs.map(toHomebrewSubclass)
  },
}

export const subclassWriteConfig: ContentWriteConfig<Subclass> = {
  typeName: 'classes',
  campaignAccessTargetType: 'subclasses',
  readConfig: subclassContentConfig,
  responseKey: 'subclasses',
  createInputSchema: createSubclassInputSchema,
  updateInputSchema: updateSubclassInputSchema,
  storedSchema: subclassSchema,
  bodySchema: subclassBodySchema,
  homebrewModel: HomebrewSubclassModel,
  patchModel: SubclassPatchModel,
  toHomebrewEntity: toHomebrewSubclass,
  bodyFromCreateInput,
  validateBeforeWrite: validateSubclassBeforeWrite,
}

export { assertSubclassRouteClassId }
