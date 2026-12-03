import {
  areaGeometrySchema,
  areaGeometryShapeSchema,
  type AreaGeometry,
  type AreaGeometryShape,
  spellCastingTimeSchema,
  spellComponentsSchema,
  spellDurationSchema,
  spellRangeSchema,
  spellTagsSchema,
  createSpellDraftInputSchema,
  createSpellInputSchema,
  spellDeliveryMethodSchema,
  updateSpellDraftInputSchema,
  updateSpellInputSchema,
  type ContentValidationIntent,
  type CreateSpellInput,
  type Distance,
  type Spell,
  type SpellCastingTime,
  type SpellComponents,
  type SpellDuration,
  type SpellRange,
  type SpellTags,
} from '@rpg/contracts'

import { normalizeRichTextHtml } from '@rpg/ui'

import {
  finalizeContentInput,
  slugForInputParse,
} from '../../lib/forms/registry/content-form-key-helpers'
import type { ContentFormInputCtx } from '../../lib/forms/registry/content-form-registry'
import type { ContentPreparedWrite } from '../../lib/forms/shells/submit/pipeline/content-prepared-write.types'
import {
  createProvenanceAccumulator,
  finishProvenanceAccumulator,
  mergeProvenancePart,
  type ProvenanceAccumulator,
} from '../../lib/forms/shells/submit/pipeline/accumulate-prepared-write-provenance.lib'
import { SPELL_AREA_GEOMETRY_NONE, SPELL_DELIVERY_METHOD_NONE } from './spell-form-labels'
import type { SpellFormValues } from './spell-form-fields'
import { resolutionToForm, resolutionToStored } from '../resolution/lib/form/resolution-form-values'
import { isResolutionFormConfigured } from '../resolution/lib/form/resolution-form-visibility'
import { isSpellResolutionEditorEligible } from './spell-display'
import type { ResolutionFormValues } from '../resolution/lib/form/resolution-form-schema'
import { pruneSpellTablesToDescriptionEmbeds } from './spell-description-tables.lib'

export type SpellFormCastingTime = {
  normal: {
    value: number
    unit: SpellCastingTime['normal']['unit']
    trigger?: string
  }
  canBeCastAsRitual: boolean
}

export type SpellFormRange = {
  kind: SpellRange['kind']
  value?: { value?: number; unit?: 'ft' | 'mi' }
  description?: string
}

export type SpellFormDuration = {
  kind: SpellDuration['kind']
  value?: number
  unit?: Extract<SpellDuration, { kind: 'timed' }>['unit']
  concentration?: boolean
  upTo?: boolean
  description?: string
}

export type SpellFormComponents = {
  verbal?: boolean
  somatic?: boolean
  material?: { enabled?: boolean; description?: string }
}

export type SpellFormTags = {
  roles?: NonNullable<SpellTags['roles']>
  functions?: NonNullable<SpellTags['functions']>
  damageTypes?: NonNullable<SpellTags['damageTypes']>
  conditions?: NonNullable<SpellTags['conditions']>
}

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

export const EMPTY_SPELL_TAGS: SpellFormTags = {
  roles: [],
  functions: [],
  damageTypes: [],
  conditions: [],
}

/** Form-only toggle defaults for optional cantrip/upcast scaling prose. */
export const SPELL_SCALING_FORM_DEFAULTS = {
  hasCantripScaling: false,
  hasHigherLevelSlotEffect: false,
} as const satisfies Pick<SpellFormValues, 'hasCantripScaling' | 'hasHigherLevelSlotEffect'>

export function spellScalingTogglesFromStored(prose: {
  cantripScaling?: string
  higherLevelSlotEffect?: string
}) {
  return {
    hasCantripScaling: Boolean(normalizeRichTextHtml(prose.cantripScaling)),
    hasHigherLevelSlotEffect: Boolean(normalizeRichTextHtml(prose.higherLevelSlotEffect)),
  }
}

export function spellScalingProseFromForm(prose: {
  cantripScaling?: string
  higherLevelSlotEffect?: string
}) {
  return {
    cantripScaling: normalizeRichTextHtml(prose.cantripScaling) || undefined,
    higherLevelSlotEffect: normalizeRichTextHtml(prose.higherLevelSlotEffect) || undefined,
  }
}

/** Create defaults intentionally omit `resolution` — authors enable via Add resolution. */
export const spellCreateDefaultValues: Partial<SpellFormValues> = {
  ...SPELL_SCALING_FORM_DEFAULTS,
  tables: [],
  classIds: [],
  tags: { ...EMPTY_SPELL_TAGS },
  castingTime: {
    normal: { value: 1, unit: 'action' },
    canBeCastAsRitual: false,
  },
  components: { verbal: true, somatic: true, material: { enabled: false } },
  areaOfEffect: { ...EMPTY_SPELL_AREA_OF_EFFECT },
}

export function spellCastingTimeToFormValues(castingTime: SpellCastingTime): SpellFormCastingTime {
  return {
    normal: {
      value: castingTime.normal.value,
      unit: castingTime.normal.unit,
      ...(castingTime.normal.trigger ? { trigger: castingTime.normal.trigger.text } : {}),
    },
    canBeCastAsRitual: castingTime.canBeCastAsRitual,
  }
}

export function spellCastingTimeFromFormValues(
  castingTime: SpellFormCastingTime,
): SpellCastingTime {
  const { value, unit, trigger } = castingTime.normal
  return spellCastingTimeSchema.parse({
    normal: {
      value,
      unit,
      ...(unit === 'reaction' && trigger?.trim() ? { trigger: { text: trigger.trim() } } : {}),
    },
    canBeCastAsRitual: castingTime.canBeCastAsRitual,
  })
}

export function trySpellCastingTimeFromFormValues(
  castingTime: SpellFormCastingTime | undefined,
): SpellCastingTime | undefined {
  if (!castingTime) return undefined

  const { value, unit, trigger } = castingTime.normal
  const result = spellCastingTimeSchema.safeParse({
    normal: {
      value,
      unit,
      ...(unit === 'reaction' && trigger?.trim() ? { trigger: { text: trigger.trim() } } : {}),
    },
    canBeCastAsRitual: castingTime.canBeCastAsRitual,
  })

  return result.success ? result.data : undefined
}

export function spellRangeToFormValues(range: SpellRange): SpellFormRange {
  switch (range.kind) {
    case 'distance':
      return { kind: range.kind, value: { value: range.value.value, unit: range.value.unit } }
    case 'special':
      return { kind: range.kind, description: range.description }
    default:
      return { kind: range.kind }
  }
}

export function spellRangeFromFormValues(range: SpellFormRange): SpellRange {
  switch (range.kind) {
    case 'distance':
      return spellRangeSchema.parse({
        kind: 'distance',
        value: { value: range.value?.value, unit: range.value?.unit ?? 'ft' },
      })
    case 'special':
      return spellRangeSchema.parse({
        kind: 'special',
        description: range.description?.trim() ?? '',
      })
    default:
      return spellRangeSchema.parse({ kind: range.kind })
  }
}

export function spellDurationToFormValues(duration: SpellDuration): SpellFormDuration {
  switch (duration.kind) {
    case 'timed':
      return {
        kind: duration.kind,
        value: duration.value,
        unit: duration.unit,
        concentration: duration.concentration === true,
        upTo: duration.upTo === true,
      }
    case 'special':
      return { kind: duration.kind, description: duration.description }
    default:
      return { kind: duration.kind }
  }
}

export function spellDurationFromFormValues(duration: SpellFormDuration): SpellDuration {
  switch (duration.kind) {
    case 'timed': {
      const base = {
        kind: 'timed' as const,
        value: duration.value ?? 1,
        unit: duration.unit ?? 'round',
      }
      if (duration.concentration) {
        return spellDurationSchema.parse({
          ...base,
          concentration: true as const,
          ...(duration.upTo ? { upTo: true as const } : {}),
        })
      }
      if (duration.upTo) {
        return spellDurationSchema.parse({ ...base, upTo: true as const })
      }
      return spellDurationSchema.parse(base)
    }
    case 'special':
      return spellDurationSchema.parse({
        kind: 'special',
        description: duration.description?.trim() ?? '',
      })
    default:
      return spellDurationSchema.parse({ kind: 'instantaneous' })
  }
}

export function spellComponentsToFormValues(components: SpellComponents): SpellFormComponents {
  return {
    verbal: components.verbal === true,
    somatic: components.somatic === true,
    material: {
      enabled: components.material !== undefined,
      ...(components.material !== undefined && {
        description: components.material.description,
      }),
    },
  }
}

function spellComponentsPayloadFromFormValues(components: SpellFormComponents): SpellComponents {
  const parsed: SpellComponents = {}
  if (components.verbal) parsed.verbal = true
  if (components.somatic) parsed.somatic = true
  if (components.material?.enabled) {
    const materialDescription = components.material.description?.trim()
    if (materialDescription) {
      parsed.material = { description: materialDescription }
    }
  }
  return parsed
}

export function trySpellComponentsFromFormValues(
  components: SpellFormComponents | undefined,
): SpellComponents | undefined {
  if (!components) return undefined
  const result = spellComponentsSchema.safeParse(spellComponentsPayloadFromFormValues(components))
  return result.success ? result.data : undefined
}

export function spellComponentsFromFormValues(components: SpellFormComponents): SpellComponents {
  return spellComponentsSchema.parse(spellComponentsPayloadFromFormValues(components))
}

export function trySpellRangeFromFormValues(
  range: SpellFormRange | undefined,
): SpellRange | undefined {
  if (!range?.kind) return undefined
  const result = spellRangeSchema.safeParse(
    range.kind === 'distance'
      ? {
          kind: 'distance',
          value: { value: range.value?.value, unit: range.value?.unit ?? 'ft' },
        }
      : range.kind === 'special'
        ? {
            kind: 'special',
            description: range.description?.trim() ?? '',
          }
        : { kind: range.kind },
  )
  return result.success ? result.data : undefined
}

function trySpellTimedDurationFromForm(duration: SpellFormDuration): SpellDuration | undefined {
  const base = {
    kind: 'timed' as const,
    value: duration.value ?? 1,
    unit: duration.unit ?? 'round',
  }
  const timedPayload = duration.concentration
    ? {
        ...base,
        concentration: true as const,
        ...(duration.upTo ? { upTo: true as const } : {}),
      }
    : duration.upTo
      ? { ...base, upTo: true as const }
      : base
  const result = spellDurationSchema.safeParse(timedPayload)
  return result.success ? result.data : undefined
}

export function trySpellDurationFromFormValues(
  duration: SpellFormDuration | undefined,
): SpellDuration | undefined {
  if (!duration?.kind) return undefined

  if (duration.kind === 'timed') {
    return trySpellTimedDurationFromForm(duration)
  }

  if (duration.kind === 'special') {
    const result = spellDurationSchema.safeParse({
      kind: 'special',
      description: duration.description?.trim() ?? '',
    })
    return result.success ? result.data : undefined
  }

  const result = spellDurationSchema.safeParse({ kind: duration.kind })
  return result.success ? result.data : undefined
}

export function spellTagsToFormValues(tags: Spell['tags']): SpellFormTags {
  if (!tags) return { ...EMPTY_SPELL_TAGS }
  return {
    roles: tags.roles ?? [],
    functions: tags.functions ?? [],
    damageTypes: tags.damageTypes ?? [],
    conditions: tags.conditions ?? [],
  }
}

export function spellTagsFromFormValues(tags: SpellFormTags | undefined): SpellTags | undefined {
  if (!tags) return undefined

  const result: SpellTags = {}
  if (tags.roles?.length) result.roles = tags.roles
  if (tags.functions?.length) result.functions = tags.functions
  if (tags.damageTypes?.length) result.damageTypes = tags.damageTypes
  if (tags.conditions?.length) result.conditions = tags.conditions

  if (Object.keys(result).length === 0) return undefined
  return spellTagsSchema.parse(result)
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

/** Maps resolution form state to create/update payload semantics. */
export function resolutionToPatchInput(
  values: SpellFormValues,
  ctx?: ContentFormInputCtx<Spell>,
  provenance?: ProvenanceAccumulator,
): Spell['resolution'] | null | undefined {
  const hadStoredResolution = ctx?.entity?.resolution != null
  const configured = isResolutionFormConfigured(values as Record<string, unknown>)

  if (!configured) {
    return hadStoredResolution ? null : undefined
  }

  return resolutionToStored(values.resolution as ResolutionFormValues | undefined, provenance)
}

export function spellToFormValues(entity: Spell): SpellFormValues {
  return {
    name: entity.name,
    slug: entity.slug,
    description: entity.description,
    tables: entity.tables ?? [],
    ...spellScalingTogglesFromStored(entity),
    cantripScaling: entity.cantripScaling,
    higherLevelSlotEffect: entity.higherLevelSlotEffect,
    school: entity.school,
    ...(entity.level !== undefined ? { level: entity.level } : {}),
    classIds: entity.classIds ?? [],
    ...(entity.castingTime
      ? { castingTime: spellCastingTimeToFormValues(entity.castingTime) }
      : { castingTime: spellCreateDefaultValues.castingTime! }),
    ...(entity.range ? { range: spellRangeToFormValues(entity.range) } : {}),
    ...(entity.duration ? { duration: spellDurationToFormValues(entity.duration) } : {}),
    ...(entity.components
      ? { components: spellComponentsToFormValues(entity.components) }
      : { components: spellCreateDefaultValues.components! }),
    tags: spellTagsToFormValues(entity.tags),
    areaOfEffect: spellAreaOfEffectToFormValues(entity.areaOfEffect),
    ...(entity.deliveryMethod ? { deliveryMethod: entity.deliveryMethod } : {}),
    ...(entity.resolution && isSpellResolutionEditorEligible(entity)
      ? (() => {
          const resolution = resolutionToForm(entity.resolution)
          return resolution ? { resolution } : {}
        })()
      : {}),
  } as SpellFormValues
}

function spellDeliveryMethodFromForm(deliveryMethod: string | undefined) {
  const rawDelivery = deliveryMethod?.trim()
  return rawDelivery && rawDelivery !== SPELL_DELIVERY_METHOD_NONE
    ? spellDeliveryMethodSchema.parse(rawDelivery)
    : undefined
}

function spellSchoolForWire(
  school: SpellFormValues['school'] | undefined,
  validationIntent: ContentValidationIntent,
) {
  const trimmed = typeof school === 'string' ? school.trim() : ''
  if (!trimmed) {
    return validationIntent === 'draft' ? undefined : school
  }
  return trimmed
}

function spellIdentityWireFields(
  persistedValues: Omit<SpellFormValues, 'effects'>,
  ctx?: ContentFormInputCtx<Spell>,
  validationIntent: ContentValidationIntent = 'publish',
  provenance?: ProvenanceAccumulator,
) {
  const school = spellSchoolForWire(persistedValues.school, validationIntent)

  const description = persistedValues.description || undefined
  const tables = pruneSpellTablesToDescriptionEmbeds(
    description,
    persistedValues.tables ?? [],
    provenance,
  )

  return {
    slug: slugForInputParse(persistedValues.name, ctx),
    name: persistedValues.name,
    description,
    ...(tables.length > 0 ? { tables } : {}),
    ...spellScalingProseFromForm(persistedValues),
    ...(school !== undefined ? { school } : {}),
  }
}

function spellOptionalAreaAndDelivery(persistedValues: Omit<SpellFormValues, 'effects'>) {
  const areaOfEffect = spellAreaOfEffectFromFormValues(
    persistedValues.areaOfEffect as SpellFormAreaOfEffect | undefined,
  )
  const deliveryMethod = spellDeliveryMethodFromForm(persistedValues.deliveryMethod)

  return {
    ...(areaOfEffect !== undefined && { areaOfEffect }),
    ...(deliveryMethod !== undefined && { deliveryMethod }),
  }
}

function spellDraftOptionalCastingBlock(persistedValues: Omit<SpellFormValues, 'effects'>) {
  const components = persistedValues.components
    ? spellComponentsSchema.safeParse(
        spellComponentsFromFormValues(persistedValues.components as SpellFormComponents),
      )
    : undefined

  return {
    ...(persistedValues.level !== undefined ? { level: persistedValues.level } : {}),
    ...(persistedValues.classIds.length ? { classIds: persistedValues.classIds } : {}),
    ...(persistedValues.castingTime
      ? {
          castingTime: spellCastingTimeFromFormValues(
            persistedValues.castingTime as SpellFormCastingTime,
          ),
        }
      : {}),
    ...(() => {
      const range = trySpellRangeFromFormValues(persistedValues.range as SpellFormRange)
      return range ? { range } : {}
    })(),
    ...(persistedValues.duration
      ? { duration: spellDurationFromFormValues(persistedValues.duration as SpellFormDuration) }
      : {}),
    ...(components?.success ? { components: components.data } : {}),
  }
}

function spellPublishWirePayload(
  values: SpellFormValues,
  ctx?: ContentFormInputCtx<Spell>,
  provenance?: ProvenanceAccumulator,
) {
  const { effects: _effects, ...persistedValues } = values
  const resolution = resolutionToPatchInput(values, ctx, provenance)

  return {
    ...spellIdentityWireFields(persistedValues, ctx, 'publish', provenance),
    level: persistedValues.level,
    classIds: persistedValues.classIds,
    castingTime: spellCastingTimeFromFormValues(
      persistedValues.castingTime as SpellFormCastingTime,
    ),
    range: spellRangeFromFormValues(persistedValues.range as SpellFormRange),
    duration: spellDurationFromFormValues(persistedValues.duration as SpellFormDuration),
    components: spellComponentsFromFormValues(persistedValues.components as SpellFormComponents),
    tags: spellTagsFromFormValues(persistedValues.tags),
    ...spellOptionalAreaAndDelivery(persistedValues),
    ...(resolution !== undefined && { resolution }),
  }
}

function spellDraftWirePayload(
  values: SpellFormValues,
  ctx?: ContentFormInputCtx<Spell>,
  provenance?: ProvenanceAccumulator,
) {
  const { effects: _effects, ...persistedValues } = values
  const resolution = resolutionToPatchInput(values, ctx, provenance)
  const tags = spellTagsFromFormValues(persistedValues.tags)

  return {
    ...spellIdentityWireFields(persistedValues, ctx, 'draft', provenance),
    ...spellDraftOptionalCastingBlock(persistedValues),
    ...(tags ? { tags } : {}),
    ...spellOptionalAreaAndDelivery(persistedValues),
    ...(resolution !== undefined && { resolution }),
  }
}

export function buildSpellCreateInput(
  values: SpellFormValues,
  ctx?: ContentFormInputCtx<Spell>,
  validationIntent: ContentValidationIntent = 'publish',
  provenance?: ProvenanceAccumulator,
): CreateSpellInput {
  const isUpdate = Boolean(ctx?.entity)
  const payload =
    validationIntent === 'draft'
      ? spellDraftWirePayload(values, ctx, provenance)
      : spellPublishWirePayload(values, ctx, provenance)
  const schema =
    validationIntent === 'draft'
      ? isUpdate
        ? updateSpellDraftInputSchema
        : createSpellDraftInputSchema
      : isUpdate
        ? updateSpellInputSchema
        : createSpellInputSchema
  const input = schema.parse(payload)

  return finalizeContentInput(input, ctx) as CreateSpellInput
}

export function buildSpellPreparedWrite(
  values: SpellFormValues,
  ctx?: ContentFormInputCtx<Spell>,
  validationIntent: ContentValidationIntent = 'publish',
): ContentPreparedWrite<CreateSpellInput> {
  const acc = createProvenanceAccumulator()
  const payload = buildSpellCreateInput(values, ctx, validationIntent, acc)
  mergeProvenancePart(acc, { pathMap: { name: 'slug' } })
  return { payload, provenance: finishProvenanceAccumulator(acc) }
}
