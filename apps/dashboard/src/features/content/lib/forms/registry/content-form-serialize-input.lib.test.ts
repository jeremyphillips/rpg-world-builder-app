import { loadSeedClasses } from '@rpg/catalog/classes'
import {
  contentMediaSchema,
  createUploadRoleAssignment,
  emptyContentMediaSchema,
  hasAuthoredContentMediaForCatalogWrite,
} from '@rpg/contracts'
import { describe, expect, it, vi } from 'vitest'
import { z } from 'zod'

import { evaluateClassFormDocument } from '../../../classes/lib/class-form-document-evaluate.lib'
import { classFormDef, type ClassFormValues } from '../../../classes/lib/class-form-def'
import * as contentFormWireEvaluate from '../validation/content-form-wire-evaluate.lib'
import { evaluateContentFormDocumentForWire } from '../validation/content-form-wire-evaluate.lib'
import {
  isManagedContentMediaDirty,
  serializeContentFormInput,
} from './content-form-serialize-input.lib'
import { SystemOverlayWriteNotReadyError } from './system-overlay-write-readiness.lib'

const mediaEnabledDef = {
  routeKey: 'classes' as const,
  supportsManagedMedia: true as const,
  mediaDomain: 'class' as const,
  schema: z.object({ name: z.string(), media: contentMediaSchema.optional() }),
  buildFields: () => [],
  toInput: vi.fn(() => ({ name: 'Test Class' })),
}

const authoredMedia = contentMediaSchema.parse({
  revision: 1,
  images: [{ id: 'image-1', assetId: 'asset-1' }],
  roles: {},
})

describe('isManagedContentMediaDirty', () => {
  it('returns false when media matches baseline', () => {
    expect(isManagedContentMediaDirty(emptyContentMediaSchema, emptyContentMediaSchema)).toBe(false)
  })

  it('returns true when media differs from baseline', () => {
    expect(isManagedContentMediaDirty(emptyContentMediaSchema, authoredMedia)).toBe(true)
  })
})

describe('hasAuthoredContentMediaForCatalogWrite', () => {
  it('returns false for canonical empty media', () => {
    expect(hasAuthoredContentMediaForCatalogWrite(emptyContentMediaSchema)).toBe(false)
  })

  it('returns true when gallery images exist', () => {
    expect(hasAuthoredContentMediaForCatalogWrite(authoredMedia)).toBe(true)
  })
})

describe('serializeContentFormInput', () => {
  const baseValues = { name: 'Test', media: emptyContentMediaSchema }

  it('update: omits media when media matches baseline', () => {
    const result = serializeContentFormInput(
      mediaEnabledDef,
      { ...baseValues, media: authoredMedia },
      undefined,
      'publish',
      { operation: 'update', baselineMedia: authoredMedia, mediaDirty: false },
    ) as Record<string, unknown>

    expect(result.media).toBeUndefined()
  })

  it('update: omits media when an unregistered media path dropped live values', () => {
    const result = serializeContentFormInput(
      mediaEnabledDef,
      { name: 'Test' },
      undefined,
      'publish',
      { operation: 'update', baselineMedia: authoredMedia },
    ) as Record<string, unknown>

    expect(result.media).toBeUndefined()
    expect(result.expectedMediaRevision).toBeUndefined()
  })

  it('update: persists populated media when diverged from baseline', () => {
    const result = serializeContentFormInput(
      mediaEnabledDef,
      { ...baseValues, media: authoredMedia },
      undefined,
      'publish',
      { operation: 'update', baselineMedia: emptyContentMediaSchema },
    ) as Record<string, unknown>

    expect(result.media).toEqual(authoredMedia)
    expect(result.expectedMediaRevision).toBe(1)
  })

  it('update: persists canonical empty media when clearing override', () => {
    const result = serializeContentFormInput(
      mediaEnabledDef,
      { ...baseValues, media: emptyContentMediaSchema },
      undefined,
      'publish',
      { operation: 'update', baselineMedia: authoredMedia },
    ) as Record<string, unknown>

    expect(result.media).toEqual(emptyContentMediaSchema)
  })

  it('create: omits media when nothing authored', () => {
    const result = serializeContentFormInput(mediaEnabledDef, baseValues, undefined, 'publish', {
      operation: 'create',
    }) as Record<string, unknown>

    expect(result.media).toBeUndefined()
  })

  it('create: includes authored media even when not dirty', () => {
    const result = serializeContentFormInput(
      mediaEnabledDef,
      { ...baseValues, media: authoredMedia },
      undefined,
      'publish',
      { operation: 'create' },
    ) as Record<string, unknown>

    expect(result.media).toEqual(authoredMedia)
    expect(result.expectedMediaRevision).toBe(1)
  })

  it('throws when upload roles reference missing gallery attachments', () => {
    expect(() =>
      serializeContentFormInput(
        mediaEnabledDef,
        {
          ...baseValues,
          media: contentMediaSchema.parse({
            revision: 0,
            images: [],
            roles: { primary: createUploadRoleAssignment('missing') },
          }),
        },
        undefined,
        'publish',
        { operation: 'update', mediaDirty: true },
      ),
    ).toThrow(/missing attachment/)
  })

  it('throws instead of posting partial body for system update without overlay context', () => {
    const def = {
      routeKey: 'monsters' as const,
      supportsManagedMedia: false,
      schema: z.object({ name: z.string() }),
      buildFields: () => [],
      buildTabs: () => [],
      toInput: vi.fn(() => ({ name: 'Patched' })),
      normalizeOverlayBody: vi.fn(() => ({ name: 'Patched' })),
    }

    expect(() =>
      serializeContentFormInput(
        def,
        { name: 'Patched' },
        { entity: { catalogLayer: 'system', id: 'srd:owlbear' } },
        'publish',
        { operation: 'update', entityId: 'srd:owlbear' },
      ),
    ).toThrow(SystemOverlayWriteNotReadyError)

    expect(def.toInput).not.toHaveBeenCalled()
  })

  it('serializes a ready system update without an unresolved-overlay flag', () => {
    const schema = z.object({ name: z.string() })
    const def = {
      routeKey: 'monsters' as const,
      supportsManagedMedia: false,
      overlayParticipantId: 'monsters' as const,
      schema,
      buildFields: () => [],
      buildTabs: () => [],
      toInput: vi.fn(() => ({ name: 'Patched' })),
      normalizeOverlayBody: vi.fn(() => ({ name: 'Patched' })),
    }

    const result = serializeContentFormInput(
      def,
      { name: 'Patched' },
      { entity: { catalogLayer: 'system', id: 'srd:owlbear' } },
      'publish',
      {
        operation: 'update',
        entityId: 'srd:owlbear',
        rulesetId: 'srd-cc-5.2.1',
        catalogSeed: { name: 'Seed' },
        overlayBaseline: { name: 'Seed' },
        seedRowIdsByPath: {},
      },
    ) as { systemOverlayIntent?: unknown }

    expect(result.systemOverlayIntent).toBeDefined()
    expect(def.normalizeOverlayBody).toHaveBeenCalled()
    expect(def.toInput).not.toHaveBeenCalled()
  })

  it('evaluates class system overlay draft before normalizeOverlayBody', () => {
    const fighter = loadSeedClasses('srd-cc-5.2.1').find(
      (characterClass) => characterClass.slug === 'fighter',
    )!
    const raw = classFormDef.toFormValues(fighter) as ClassFormValues
    const mutated = {
      ...raw,
      features: raw.features.map((row, index) => (index === 0 ? { ...row, level: '2' } : row)),
    }

    const formCtx = { entityId: fighter.id, entitySlug: fighter.slug }
    const inputCtx = { entity: fighter }
    const evaluatedBaseline = evaluateContentFormDocumentForWire(
      classFormDef,
      classFormDef.toFormValues(fighter) as ClassFormValues,
      formCtx,
      'publish',
    )
    const overlayOptions = {
      operation: 'update' as const,
      entityId: fighter.id,
      rulesetId: 'srd-cc-5.2.1',
      formCtx,
      catalogSeed: { name: fighter.name },
      overlayBaseline: classFormDef.normalizeOverlayBody!(
        evaluatedBaseline as ClassFormValues,
        inputCtx,
        'publish',
      ),
      seedRowIdsByPath: {},
    }

    const normalizeSpy = vi.spyOn(classFormDef, 'normalizeOverlayBody')
    const evaluateSpy = vi.spyOn(contentFormWireEvaluate, 'evaluateContentFormDocumentForWire')

    try {
      serializeContentFormInput(
        classFormDef,
        mutated,
        { entity: { ...fighter, catalogLayer: 'system' as const, overlayVersion: null } },
        'publish',
        overlayOptions,
      )
      expect(evaluateSpy).toHaveBeenCalled()
      const firstArg = normalizeSpy.mock.calls[0]?.[0] as ClassFormValues
      const evaluatedMutated = evaluateClassFormDocument(mutated, formCtx, 'publish')
      expect(firstArg.features[0]?.level).toEqual(evaluatedMutated.features[0]?.level)
    } finally {
      normalizeSpy.mockRestore()
      evaluateSpy.mockRestore()
    }
  })

  it('skips media merge when def does not support managed media', () => {
    const def = {
      routeKey: 'spells' as const,
      supportsManagedMedia: false,
      schema: z.object({ name: z.string(), media: contentMediaSchema.optional() }),
      buildFields: () => [],
      toInput: vi.fn(() => ({ name: 'Spell' })),
    }

    const result = serializeContentFormInput(
      def,
      { name: 'Spell', media: authoredMedia },
      undefined,
      'publish',
      { operation: 'create' },
    ) as Record<string, unknown>

    expect(result.media).toBeUndefined()
  })
})
