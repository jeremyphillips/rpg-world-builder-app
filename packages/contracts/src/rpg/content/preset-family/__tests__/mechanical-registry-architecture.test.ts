import { resolveActionDisplayName } from '../../../runtime/monster/action/resolve-action-display-name'
import { describe, expect, it, vi } from 'vitest'
import { resolvedDisplayNameName } from '../../../primitives/identity/resolved-display-name'
import type { z } from 'zod'

import { listRegisteredDefinitions, type MechanicalDefinitionNamespace } from '../../naming'
import { getPresetFamily } from '../mechanical-definition-registry'

type ZodObjectDefLike = {
  type: string
  catchall?: { def?: { type?: string }; type?: string }
  innerType?: ZodObjectDefLike
  out?: ZodObjectDefLike
  schema?: ZodObjectDefLike
}

function asZodDef(schema: z.ZodType): ZodObjectDefLike {
  const raw = schema as unknown as { _zod?: { def?: ZodObjectDefLike }; def?: ZodObjectDefLike }
  return raw._zod?.def ?? raw.def ?? { type: 'unknown' }
}

function underlyingObjectSchema(schema: z.ZodType): z.ZodObject<z.ZodRawShape> | undefined {
  let current = asZodDef(schema)
  for (let guard = 0; guard < 16; guard += 1) {
    if (current.type === 'object') {
      return schema as z.ZodObject<z.ZodRawShape>
    }
    const next =
      current.innerType ?? (current.type === 'pipe' ? current.out : undefined) ?? current.schema
    if (!next) return undefined
    current = next
  }
  return undefined
}

function catchallType(def: ZodObjectDefLike): string | undefined {
  return def.catchall?.def?.type ?? def.catchall?.type
}

/** Detects `z.object({}).strict()` (Zod 4: empty shape + never catchall). */
function isEmptyStrictObjectSchema(schema: z.ZodType): boolean {
  const objectSchema = underlyingObjectSchema(schema)
  if (!objectSchema) return false
  const def = asZodDef(objectSchema)
  if (def.type !== 'object') return false
  if (Object.keys(objectSchema.shape).length > 0) return false
  return catchallType(def) === 'never'
}

const MECHANICAL_NAMESPACES = [
  'creature-trait',
  'monster-action',
] as const satisfies readonly MechanicalDefinitionNamespace[]

describe('mechanical registry architecture', () => {
  it('does not register production definitions with empty strict object schemas when schemas are present', () => {
    const violations: string[] = []

    for (const namespace of MECHANICAL_NAMESPACES) {
      for (const definition of listRegisteredDefinitions({ namespace })) {
        if (!definition.schemas) continue
        const hasPresetSurface = definition.families.size > 0 || definition.flatPresets.size > 0
        if (!hasPresetSurface) continue
        for (const schemaKey of ['publishSchema', 'draftSchema'] as const) {
          const schema = definition.schemas[schemaKey]
          if (isEmptyStrictObjectSchema(schema)) {
            violations.push(`${namespace}:${definition.definitionId}.${schemaKey}`)
          }
        }
      }
    }

    expect(violations).toEqual([])
  })

  it('resolves preset families within namespace and does not cross namespaces', () => {
    const breathWeapon = getPresetFamily('monster-action', 'save', 'breath-weapon')
    expect(breathWeapon).toBeDefined()
    expect(breathWeapon?.id).toBe('breath-weapon')

    expect(getPresetFamily('creature-trait', 'save', 'breath-weapon')).toBeUndefined()
  })
})

describe('mechanical registry naming load path', () => {
  it('reads the same definitions on cold and repeated entrypoint imports', async () => {
    vi.resetModules()
    const naming = await import('../../naming')
    const fromNaming = naming.listRegisteredDefinitions({ namespace: 'monster-action' })
    const content = await import('../../index')
    expect(content.listRegisteredDefinitions({ namespace: 'monster-action' })).toEqual(fromNaming)

    vi.resetModules()
    const afterReset = await import('../../index')
    const afterNaming = await import('../../naming')
    const ids = (rows: ReturnType<typeof afterReset.listRegisteredDefinitions>) =>
      rows.map((definition) => definition.definitionId)
    expect(ids(afterReset.listRegisteredDefinitions({ namespace: 'monster-action' }))).toEqual(
      ids(fromNaming),
    )
    expect(ids(afterNaming.listRegisteredDefinitions({ namespace: 'monster-action' }))).toEqual(
      ids(fromNaming),
    )
  })

  it('resolves Multiattack via naming barrel without direct registration imports', () => {
    expect(
      resolvedDisplayNameName(resolveActionDisplayName({ action: { kind: 'multiattack' } })),
    ).toBe('Multiattack')
  })
})
