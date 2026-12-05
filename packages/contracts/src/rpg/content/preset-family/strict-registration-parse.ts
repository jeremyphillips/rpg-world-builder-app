import { type z } from 'zod'

type ZodLike = {
  def: {
    type: string
    innerType?: ZodLike
    out?: ZodLike
    schema?: ZodLike
    shape?: Record<string, unknown>
  }
  shape?: Record<string, unknown>
  strict?: () => z.ZodType
}

function asZod(schema: z.ZodType): ZodLike {
  return schema as unknown as ZodLike
}

function underlyingObject(schema: z.ZodType): z.ZodObject<z.ZodRawShape> | undefined {
  let current = asZod(schema)
  for (let guard = 0; guard < 16; guard += 1) {
    if (current.def.type === 'object') {
      return schema as z.ZodObject<z.ZodRawShape>
    }
    const next =
      current.def.innerType ??
      (current.def.type === 'pipe' ? current.def.out : undefined) ??
      (current.def.type === 'transform' ? current.def.schema : undefined)
    if (!next) return undefined
    current = next
  }
  return undefined
}

function objectShapeKeys(schema: z.ZodObject<z.ZodRawShape>): Set<string> {
  return new Set(Object.keys(schema.shape))
}

function assertNoUnknownKeys(schema: z.ZodType, value: unknown): void {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return
  const objectSchema = underlyingObject(schema)
  if (!objectSchema) return
  const allowed = objectShapeKeys(objectSchema)
  for (const key of Object.keys(value as Record<string, unknown>)) {
    if (!allowed.has(key)) {
      throw new Error(`Registration config has unknown key "${key}".`)
    }
  }
}

/** Parse preset config at registration time with unknown-key rejection. */
export function parsePublishConfigForRegistration<T extends z.ZodType>(
  schema: T,
  value: unknown,
  context: string,
): z.output<T> {
  try {
    assertNoUnknownKeys(schema, value)
    const core = asZod(schema)
    const objectSchema =
      core.def.type === 'object' ? (schema as unknown as z.ZodObject<z.ZodRawShape>) : undefined
    const parsed = (
      objectSchema?.strict ? objectSchema.strict().parse(value) : schema.parse(value)
    ) as z.output<T>
    if (core.def.type !== 'object') {
      assertNoUnknownKeys(schema, value)
    }
    return parsed
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error)
    throw new Error(`${context}: ${detail}`, { cause: error })
  }
}

export function parseDraftConfigForRegistration<T extends z.ZodType>(
  schema: T,
  value: unknown,
  context: string,
): z.output<T> {
  return parsePublishConfigForRegistration(schema, value, context)
}
