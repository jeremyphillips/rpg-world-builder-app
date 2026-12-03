import { z } from 'zod'

import { overlayAtomic } from '../content/lib/system-overlay/annotate'
import type { GameTermEntry, VocabularyTerm } from '../vocab/types'
import { getTermCompactLabel } from '../vocab/types'

import { formatFractionalNumber } from './number-format'
import { type PositiveDistance, positiveDistanceSchema } from './units'

// ---------------------------------------------------------------------------
// Area geometry shapes — closed vocabulary for formatter grammar and form selects.
// ---------------------------------------------------------------------------

export const AREA_GEOMETRY_SHAPE_TERM = {
  label: 'Area Shape',
  description: 'The geometric form of a spell or effect area.',
  sentence: {
    singular: 'area shape',
    plural: 'area shapes',
  },
} as const satisfies VocabularyTerm

export const AREA_GEOMETRY_SHAPE_ENTRIES = {
  sphere: {
    label: 'Sphere',
    compactLabel: 'sphere',
    description: 'A spherical area defined by its radius.',
  },
  emanation: {
    label: 'Emanation',
    compactLabel: 'emanation',
    description: 'An area that radiates outward from an origin point.',
  },
  cone: {
    label: 'Cone',
    compactLabel: 'cone',
    description: 'A conical area defined by its length from the point of origin.',
  },
  cube: {
    label: 'Cube',
    compactLabel: 'cube',
    description: 'A cubic area defined by the length of each side.',
  },
  line: {
    label: 'Line',
    compactLabel: 'line',
    description: 'A line-shaped area with length and width.',
  },
  cylinder: {
    label: 'Cylinder',
    compactLabel: 'cylinder',
    description: 'A cylindrical area defined by its radius and height.',
  },
  special: {
    label: 'Special',
    compactLabel: 'special',
    description: 'A non-standard area described in the rules text.',
  },
} as const satisfies Record<string, GameTermEntry>

export type AreaGeometryShape = keyof typeof AREA_GEOMETRY_SHAPE_ENTRIES

export const AREA_GEOMETRY_SHAPES = Object.keys(AREA_GEOMETRY_SHAPE_ENTRIES) as [
  AreaGeometryShape,
  ...AreaGeometryShape[],
]

export const areaGeometryShapeSchema = z.enum(AREA_GEOMETRY_SHAPES)

/** Returns the display label for an area geometry shape. Falls back to the raw value. */
export function getAreaGeometryShapeLabel(id: string): string {
  return AREA_GEOMETRY_SHAPE_ENTRIES[id as AreaGeometryShape]?.label ?? id
}

/** Returns the compact label for an area geometry shape. Falls back to the raw value. */
export function getAreaGeometryShapeCompactLabel(id: string): string {
  const entry = AREA_GEOMETRY_SHAPE_ENTRIES[id as AreaGeometryShape]
  return entry ? getTermCompactLabel(entry) : id
}

const areaGeometrySphereSchema = z
  .object({
    shape: z.literal('sphere'),
    /** Radius of the sphere. */
    radius: positiveDistanceSchema,
  })
  .strict()

const areaGeometryEmanationSchema = z
  .object({
    shape: z.literal('emanation'),
    /** Radius of the emanation. */
    radius: positiveDistanceSchema,
  })
  .strict()

const areaGeometryConeSchema = z
  .object({
    shape: z.literal('cone'),
    /** Distance from the cone's point of origin to its far edge. */
    length: positiveDistanceSchema,
  })
  .strict()

const areaGeometryCubeSchema = z
  .object({
    shape: z.literal('cube'),
    /** Length of each side of the cube. */
    size: positiveDistanceSchema,
  })
  .strict()

const areaGeometryLineSchema = z
  .object({
    shape: z.literal('line'),
    /** Length along the line. */
    length: positiveDistanceSchema,
    /** Width perpendicular to the line. */
    width: positiveDistanceSchema,
  })
  .strict()

const areaGeometryCylinderSchema = z
  .object({
    shape: z.literal('cylinder'),
    /** Radius of the circular base. */
    radius: positiveDistanceSchema,
    /** Height of the cylinder. */
    height: positiveDistanceSchema,
  })
  .strict()

const areaGeometrySpecialSchema = z
  .object({
    shape: z.literal('special'),
    description: z.string().trim().min(1),
  })
  .strict()

/**
 * Models only the geometry and dimensions of an area.
 *
 * Area origin is intentionally not modeled yet. Future mechanics may need to
 * distinguish areas originating from the caster, a target, an object, or a
 * chosen point within range, as well as whether the area moves with its origin.
 *
 * Keep range and area geometry separate so origin semantics can be added later
 * without reshaping authored area data.
 *
 * TODO(spell.effect.area-origin): Model area origin and movement semantics.
 */
export const areaGeometrySchema = overlayAtomic(
  z.discriminatedUnion('shape', [
    areaGeometrySphereSchema,
    areaGeometryEmanationSchema,
    areaGeometryConeSchema,
    areaGeometryCubeSchema,
    areaGeometryLineSchema,
    areaGeometryCylinderSchema,
    areaGeometrySpecialSchema,
  ]),
  'area geometry replaces wholesale',
)

export type AreaGeometry = z.infer<typeof areaGeometrySchema>

const areaGeometrySphereDraftSchema = z
  .object({
    shape: z.literal('sphere'),
    radius: positiveDistanceSchema.optional(),
  })
  .strict()

const areaGeometryEmanationDraftSchema = z
  .object({
    shape: z.literal('emanation'),
    radius: positiveDistanceSchema.optional(),
  })
  .strict()

const areaGeometryConeDraftSchema = z
  .object({
    shape: z.literal('cone'),
    length: positiveDistanceSchema.optional(),
  })
  .strict()

const areaGeometryCubeDraftSchema = z
  .object({
    shape: z.literal('cube'),
    size: positiveDistanceSchema.optional(),
  })
  .strict()

const areaGeometryLineDraftSchema = z
  .object({
    shape: z.literal('line'),
    length: positiveDistanceSchema.optional(),
    width: positiveDistanceSchema.optional(),
  })
  .strict()

const areaGeometryCylinderDraftSchema = z
  .object({
    shape: z.literal('cylinder'),
    radius: positiveDistanceSchema.optional(),
    height: positiveDistanceSchema.optional(),
  })
  .strict()

const areaGeometrySpecialDraftSchema = z
  .object({
    shape: z.literal('special'),
    description: z.string().trim().min(1).optional(),
  })
  .strict()

/** In-progress area geometry. Shape without dimensions is valid until publish. */
export const areaGeometryDraftSchema = overlayAtomic(
  z.preprocess(
    areaGeometryDraftCandidate,
    z.discriminatedUnion('shape', [
      areaGeometrySphereDraftSchema,
      areaGeometryEmanationDraftSchema,
      areaGeometryConeDraftSchema,
      areaGeometryCubeDraftSchema,
      areaGeometryLineDraftSchema,
      areaGeometryCylinderDraftSchema,
      areaGeometrySpecialDraftSchema,
    ]),
  ),
  'area geometry draft replaces wholesale',
)

export type AreaGeometryDraft = z.infer<typeof areaGeometryDraftSchema>

/** Dimension keys each shape publishes. Draft forms may also hold inactive siblings. */
const AREA_GEOMETRY_DIMENSION_KEYS = {
  sphere: ['radius'],
  emanation: ['radius'],
  cone: ['length'],
  cube: ['size'],
  line: ['length', 'width'],
  cylinder: ['radius', 'height'],
  special: ['description'],
} as const satisfies Record<AreaGeometryShape, readonly string[]>

function isAreaGeometryShape(value: unknown): value is AreaGeometryShape {
  return typeof value === 'string' && Object.hasOwn(AREA_GEOMETRY_DIMENSION_KEYS, value)
}

/**
 * Authoring forms keep every dimension field that has been visited. Published
 * geometry is only the active shape's keys, checked by `areaGeometrySchema`.
 */
function areaGeometryDraftDescription(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined
  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed : undefined
}

function areaGeometryDraftCandidate(value: unknown): unknown {
  if (value == null || typeof value !== 'object' || Array.isArray(value)) return value
  const record = Object.fromEntries(Object.entries(value))
  if (!isAreaGeometryShape(record.shape)) return value
  const candidate: Record<string, unknown> = { shape: record.shape }
  for (const key of AREA_GEOMETRY_DIMENSION_KEYS[record.shape]) {
    const dim = record[key]
    if (dim === undefined) continue
    if (key === 'description') {
      const description = areaGeometryDraftDescription(dim)
      if (description !== undefined) candidate[key] = description
      continue
    }
    const distance = positiveDistanceSchema.safeParse(dim)
    if (distance.success) candidate[key] = distance.data
  }
  return candidate
}

/**
 * Published geometry only. Shape-only and partial dimensions are incomplete drafts
 * and stay out of rules formatters. Callers omit the area until this returns a value.
 */
export function completeAreaGeometry(value: unknown): AreaGeometry | undefined {
  const parsed = areaGeometrySchema.safeParse(areaGeometryDraftCandidate(value))
  return parsed.success ? parsed.data : undefined
}

function formatPositiveDistanceFeet(distance: PositiveDistance): string {
  return `${formatFractionalNumber(distance.value)}-ft`
}

function formatPositiveDistanceFeetWithSuffix(distance: PositiveDistance, suffix: string): string {
  return `${formatFractionalNumber(distance.value)}-ft-${suffix}`
}

export type AreaGeometryFormatStyle = 'compact' | 'stat-block'

function formatStatBlockFeet(distance: PositiveDistance): string {
  return `${formatFractionalNumber(distance.value)}-foot`
}

function formatAreaGeometryStatBlock(area: AreaGeometry): string {
  const shapeLabel = getAreaGeometryShapeLabel(area.shape)
  switch (area.shape) {
    case 'sphere':
      return `${formatStatBlockFeet(area.radius)}-radius ${shapeLabel}`
    case 'emanation':
      return `${formatStatBlockFeet(area.radius)} ${shapeLabel}`
    case 'cone':
      return `${formatStatBlockFeet(area.length)} ${shapeLabel}`
    case 'cube':
      return `${formatStatBlockFeet(area.size)} ${shapeLabel}`
    case 'line':
      return `${formatStatBlockFeet(area.length)}-long, ${formatStatBlockFeet(area.width)}-wide ${shapeLabel}`
    case 'cylinder':
      return `${formatStatBlockFeet(area.radius)}-radius, ${formatStatBlockFeet(area.height)}-high ${shapeLabel}`
    case 'special':
      return area.description
  }
}

/** Compact display string for area geometry (e.g. "20-ft-radius sphere"). Does not include range. */
export function formatAreaGeometry(
  area: AreaGeometry,
  style: AreaGeometryFormatStyle = 'compact',
): string {
  if (style === 'stat-block') return formatAreaGeometryStatBlock(area)
  const shapeLabel = getAreaGeometryShapeCompactLabel(area.shape)

  switch (area.shape) {
    case 'sphere':
      return `${formatPositiveDistanceFeetWithSuffix(area.radius, 'radius')} ${shapeLabel}`
    case 'emanation':
      return `${formatPositiveDistanceFeet(area.radius)} ${shapeLabel}`
    case 'cone':
      return `${formatPositiveDistanceFeet(area.length)} ${shapeLabel}`
    case 'cube':
      return `${formatPositiveDistanceFeet(area.size)} ${shapeLabel}`
    case 'line':
      return `${formatPositiveDistanceFeetWithSuffix(area.length, 'long')}, ${formatPositiveDistanceFeetWithSuffix(area.width, 'wide')} ${shapeLabel}`
    case 'cylinder':
      return `${formatPositiveDistanceFeetWithSuffix(area.radius, 'radius')}, ${formatPositiveDistanceFeetWithSuffix(area.height, 'high')} ${shapeLabel}`
    case 'special':
      return area.description
  }
}
