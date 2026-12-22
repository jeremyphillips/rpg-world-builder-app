import { loadSeedClasses, loadSeedSubclasses } from '@rpg/catalog/classes'
import { createClassInputSchema, createSubclassInputSchema } from '@rpg/contracts'
import { describe, expect, it } from 'vitest'
import { isFormDocumentDiverged } from '@rpg/ui/form'

import { evaluateContentFormDocumentForWire } from '../../lib/forms/validation/content-form-wire-evaluate.lib'
import { compareFeaturesByLevel } from './class-features-tab-level-normalize.lib'
import { evaluateClassFormDocument } from './class-form-document-evaluate.lib'
import { classFormDef, type ClassFormValues } from './class-form-def'
import { buildClassCreateInput } from './class-form-values'
import { evaluateSubclassFormDocument } from './subclasses/subclass-form-document-evaluate.lib'
import { subclassFormDef } from './subclasses/subclass-form-values'

const SRD_CLASSES = loadSeedClasses('srd-cc-5.2.1')
const SRD_SUBCLASSES = loadSeedSubclasses('srd-cc-5.2.1')

describe('class and subclass wire boundary', () => {
  it('fighter: toFormValues → evaluate → toInput succeeds', () => {
    const fighter = SRD_CLASSES.find((characterClass) => characterClass.slug === 'fighter')!
    const raw = classFormDef.toFormValues(fighter) as ClassFormValues
    expect(raw.features.every((row) => typeof row.level === 'string')).toBe(true)

    const parsed = evaluateClassFormDocument(raw, {})
    const input = classFormDef.toInput(parsed)
    expect(createClassInputSchema.safeParse(input).success).toBe(true)
  })

  it('system subclass: toFormValues → evaluate → toInput succeeds', () => {
    const subclass = SRD_SUBCLASSES[0]!
    const raw = subclassFormDef.toFormValues(subclass)
    const parsed = evaluateSubclassFormDocument(raw, {})
    const input = subclassFormDef.toInput(parsed, subclass.classId)
    expect(createSubclassInputSchema.safeParse(input).success).toBe(true)
  })

  it('fighter overlay baseline matches evaluated re-read', () => {
    const fighter = SRD_CLASSES.find((characterClass) => characterClass.slug === 'fighter')!
    const raw = classFormDef.toFormValues(fighter) as ClassFormValues
    const ctx = { entity: fighter }

    const initialParsed = evaluateClassFormDocument(raw, {})
    const baseline = classFormDef.normalizeOverlayBody!(initialParsed, ctx, 'publish')

    const rereadParsed = evaluateClassFormDocument(raw, {})
    const rereadBaseline = classFormDef.normalizeOverlayBody!(rereadParsed, ctx, 'publish')

    expect(baseline).toEqual(rereadBaseline)
  })

  it('system subclass overlay baseline matches evaluated re-read', () => {
    const subclass = SRD_SUBCLASSES[0]!
    const raw = subclassFormDef.toFormValues(subclass)
    const ctx = { entity: subclass }

    const initialParsed = evaluateSubclassFormDocument(raw, {})
    const baseline = subclassFormDef.normalizeOverlayBody!(initialParsed, subclass.classId, ctx)

    const rereadParsed = evaluateSubclassFormDocument(raw, {})
    const rereadBaseline = subclassFormDef.normalizeOverlayBody!(
      rereadParsed,
      subclass.classId,
      ctx,
    )

    expect(baseline).toEqual(rereadBaseline)
  })

  it('sorts features by numeric level while the store holds strings', () => {
    const rows = [
      { name: 'High', level: '10', grantGroups: [], tables: [], available: true, kind: 'custom' },
      { name: 'Low', level: '2', grantGroups: [], tables: [], available: true, kind: 'custom' },
      { name: 'Mid', level: '5', grantGroups: [], tables: [], available: true, kind: 'custom' },
    ]
    const sorted = [...rows].sort(compareFeaturesByLevel)
    expect(sorted.map((row) => row.name)).toEqual(['Low', 'Mid', 'High'])
  })

  it('restoring a feature level keeps raw dirty equality clean', () => {
    const baseline = {
      name: 'Fighter',
      features: [
        {
          id: 'second-wind',
          kind: 'custom',
          name: 'Second Wind',
          level: '1',
          grantGroups: [],
          tables: [],
          available: true,
        },
      ],
    }
    const edited = {
      ...baseline,
      features: [{ ...baseline.features[0]!, level: '2' }],
    }
    const restored = {
      ...edited,
      features: [{ ...edited.features[0]!, level: '1' }],
    }

    expect(isFormDocumentDiverged(baseline, restored)).toBe(false)
  })

  it('draft omit keeps complete row with raw level "3" as numeric 3', () => {
    const parsed = evaluateClassFormDocument(
      {
        ...classFormDef.createDefaultValues,
        name: 'Draft',
        features: [
          {
            name: 'Test Feature',
            level: '3',
            grantGroups: [],
            tables: [],
            available: true,
            kind: 'custom',
          },
        ],
      } as ClassFormValues,
      {},
      'draft',
    )

    const input = buildClassCreateInput(parsed, undefined, 'draft')
    expect(input.features).toHaveLength(1)
    expect(input.features?.[0]?.level).toBe(3)
  })

  it('draft omit drops incomplete feature rows', () => {
    const parsed = evaluateClassFormDocument(
      {
        ...classFormDef.createDefaultValues,
        name: 'Draft',
        features: [
          {
            name: '',
            level: '3',
            grantGroups: [],
            tables: [],
            available: true,
            kind: 'custom',
          },
        ],
      } as ClassFormValues,
      {},
      'draft',
    )

    const input = buildClassCreateInput(parsed, undefined, 'draft')
    expect(input.features).toHaveLength(0)
  })

  it('blank feature level fails evaluation instead of coercing to a kept row', () => {
    expect(() =>
      evaluateClassFormDocument(
        {
          ...classFormDef.createDefaultValues,
          name: 'Draft',
          features: [
            {
              name: 'Incomplete',
              level: '',
              grantGroups: [],
              tables: [],
              available: true,
              kind: 'custom',
            },
          ],
        } as ClassFormValues,
        {},
        'draft',
      ),
    ).toThrow()
  })

  it('content edit shell uses evaluate before normalizeOverlayBody', () => {
    const fighter = SRD_CLASSES.find((characterClass) => characterClass.slug === 'fighter')!
    const raw = classFormDef.toFormValues(fighter) as ClassFormValues
    const parsed = evaluateContentFormDocumentForWire(classFormDef, raw, {}, 'publish')
    expect(() =>
      classFormDef.normalizeOverlayBody!(parsed as ClassFormValues, { entity: fighter }, 'publish'),
    ).not.toThrow()
  })
})
