import {
  areaGeometrySchema,
  areaGeometryShapeSchema,
  type AreaGeometry,
  type AreaGeometryShape,
  type Distance,
  type Spell,
} from '@rpg/contracts'

import { SPELL_AREA_GEOMETRY_NONE } from './spell-form-labels'

export type SpellFormDistance = {
  value: number
  unit?: 'ft'
}

export type SpellFormAreaOfEffect = {
  shape: string
  radius?: SpellFormDistance
  length?: SpellFormDistance
  width?: SpellFormDistance
  size?: SpellFormDistance
  height?: SpellFormDistance
  description?: string
}

export const EMPTY_SPELL_AREA_OF_EFFECT: SpellFormAreaOfEffect = {
  shape: SPELL_AREA_GEOMETRY_NONE,
}

function toPositiveDistance(distance: SpellFormDistance | undefined): Distance {
  return { value: distance?.value ?? 0, unit: 'ft' }
}

function sphereAreaToFormValues(
  area: Extract<AreaGeometry, { shape: 'sphere' | 'emanation' }>,
): SpellFormAreaOfEffect {
  return {
    shape: area.shape,
    radius: { value: area.radius.value, unit: area.radius.unit },
  }
}

function coneAreaToFormValues(
  area: Extract<AreaGeometry, { shape: 'cone' }>,
): SpellFormAreaOfEffect {
  return {
    shape: area.shape,
    length: { value: area.length.value, unit: area.length.unit },
  }
}

function cubeAreaToFormValues(
  area: Extract<AreaGeometry, { shape: 'cube' }>,
): SpellFormAreaOfEffect {
  return {
    shape: area.shape,
    size: { value: area.size.value, unit: area.size.unit },
  }
}

function lineAreaToFormValues(
  area: Extract<AreaGeometry, { shape: 'line' }>,
): SpellFormAreaOfEffect {
  return {
    shape: area.shape,
    length: { value: area.length.value, unit: area.length.unit },
    width: { value: area.width.value, unit: area.width.unit },
  }
}

function cylinderAreaToFormValues(
  area: Extract<AreaGeometry, { shape: 'cylinder' }>,
): SpellFormAreaOfEffect {
  return {
    shape: area.shape,
    radius: { value: area.radius.value, unit: area.radius.unit },
    height: { value: area.height.value, unit: area.height.unit },
  }
}

function specialAreaToFormValues(
  area: Extract<AreaGeometry, { shape: 'special' }>,
): SpellFormAreaOfEffect {
  return {
    shape: area.shape,
    description: area.description,
  }
}

const AREA_GEOMETRY_TO_FORM_VALUES: Record<
  AreaGeometryShape,
  (area: AreaGeometry) => SpellFormAreaOfEffect
> = {
  sphere: (area) => sphereAreaToFormValues(area as Extract<AreaGeometry, { shape: 'sphere' }>),
  emanation: (area) =>
    sphereAreaToFormValues(area as Extract<AreaGeometry, { shape: 'emanation' }>),
  cone: (area) => coneAreaToFormValues(area as Extract<AreaGeometry, { shape: 'cone' }>),
  cube: (area) => cubeAreaToFormValues(area as Extract<AreaGeometry, { shape: 'cube' }>),
  line: (area) => lineAreaToFormValues(area as Extract<AreaGeometry, { shape: 'line' }>),
  cylinder: (area) =>
    cylinderAreaToFormValues(area as Extract<AreaGeometry, { shape: 'cylinder' }>),
  special: (area) => specialAreaToFormValues(area as Extract<AreaGeometry, { shape: 'special' }>),
}

const AREA_GEOMETRY_FROM_FORM_VALUES: Record<
  AreaGeometryShape,
  (area: SpellFormAreaOfEffect) => AreaGeometry
> = {
  sphere: (area) =>
    areaGeometrySchema.parse({
      shape: 'sphere',
      radius: toPositiveDistance(area.radius),
    }),
  emanation: (area) =>
    areaGeometrySchema.parse({
      shape: 'emanation',
      radius: toPositiveDistance(area.radius),
    }),
  cone: (area) =>
    areaGeometrySchema.parse({
      shape: 'cone',
      length: toPositiveDistance(area.length),
    }),
  cube: (area) =>
    areaGeometrySchema.parse({
      shape: 'cube',
      size: toPositiveDistance(area.size),
    }),
  line: (area) =>
    areaGeometrySchema.parse({
      shape: 'line',
      length: toPositiveDistance(area.length),
      width: toPositiveDistance(area.width),
    }),
  cylinder: (area) =>
    areaGeometrySchema.parse({
      shape: 'cylinder',
      radius: toPositiveDistance(area.radius),
      height: toPositiveDistance(area.height),
    }),
  special: (area) =>
    areaGeometrySchema.parse({
      shape: 'special',
      description: area.description?.trim() ?? '',
    }),
}

export function spellAreaOfEffectToFormValues(
  areaOfEffect: Spell['areaOfEffect'],
): SpellFormAreaOfEffect {
  if (!areaOfEffect) return { ...EMPTY_SPELL_AREA_OF_EFFECT }
  return AREA_GEOMETRY_TO_FORM_VALUES[areaOfEffect.shape](areaOfEffect)
}

export function spellAreaOfEffectFromFormValues(
  areaOfEffect: SpellFormAreaOfEffect | undefined,
): AreaGeometry | undefined {
  if (!areaOfEffect?.shape || areaOfEffect.shape === SPELL_AREA_GEOMETRY_NONE) {
    return undefined
  }

  const shape = areaGeometryShapeSchema.parse(areaOfEffect.shape)
  return AREA_GEOMETRY_FROM_FORM_VALUES[shape](areaOfEffect)
}

function areaGeometryCandidateFromFormValues(
  shape: AreaGeometryShape,
  area: SpellFormAreaOfEffect,
): unknown {
  switch (shape) {
    case 'sphere':
      return { shape, radius: toPositiveDistance(area.radius) }
    case 'emanation':
      return { shape, radius: toPositiveDistance(area.radius) }
    case 'cone':
      return { shape, length: toPositiveDistance(area.length) }
    case 'cube':
      return { shape, size: toPositiveDistance(area.size) }
    case 'line':
      return {
        shape,
        length: toPositiveDistance(area.length),
        width: toPositiveDistance(area.width),
      }
    case 'cylinder':
      return {
        shape,
        radius: toPositiveDistance(area.radius),
        height: toPositiveDistance(area.height),
      }
    case 'special':
      return { shape, description: area.description?.trim() ?? '' }
    default:
      return undefined
  }
}

export function trySpellAreaOfEffectFromFormValues(
  areaOfEffect: SpellFormAreaOfEffect | undefined,
): AreaGeometry | undefined {
  if (!areaOfEffect?.shape || areaOfEffect.shape === SPELL_AREA_GEOMETRY_NONE) {
    return undefined
  }

  const shapeResult = areaGeometryShapeSchema.safeParse(areaOfEffect.shape)
  if (!shapeResult.success) return undefined

  const result = areaGeometrySchema.safeParse(
    areaGeometryCandidateFromFormValues(shapeResult.data, areaOfEffect),
  )
  return result.success ? result.data : undefined
}
