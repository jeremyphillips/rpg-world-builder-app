/**
 * Phase 4 validation sweep for every registered content form def.
 */
import { describe, expect, it } from 'vitest'
import { EQUIPMENT_KINDS, MAX_CHARACTER_LEVEL } from '@rpg/contracts'
import {
  assertFieldPathsRegistered,
  assertInvalidSubmitUsesRefinedMessages,
  assertRegistryCoverage,
  collectValidationIssues,
} from '@rpg/ui/form/test-utils'

import {
  contentFormAllFields,
  contentFormFields,
  type AnyContentFormDef,
} from '../registry/content-form-registry'
import type { ContentTypeKey } from '@rpg/contracts'

import { contentFormRegistry } from './content-form-test-registry'

import { createClassFormSchema } from '../../../classes/lib/class-form-fields'
import {
  buildSubclassFields,
  createSubclassFormSchema,
} from '../../../classes/lib/subclasses/subclass-form-fields'
import {
  heritageFormSchema,
  heritageScalarFields,
} from '../../../species/lib/species-heritage-form-fields'
import { traitRowFormSchema } from '../../../species/lib/species-trait-form-schema'
import { traitRowVariantTopologyFields } from '../../../species/lib/species-trait-form-fields'
import {
  classFeatureItemFields,
  createFeatureRowFormSchema,
} from '../../../classes/lib/class-feature-form-fields'
import {
  startingEquipmentOptionFormSchema,
  startingEquipmentOptionItemFields,
} from '../../../classes/lib/character-creation/class-starting-equipment-form-fields'
import {
  speciesLevelLimitsFields,
  speciesLevelLimitsFormSchema,
} from '../../../species/lib/species-rules-form-fields'
import { createSpeciesFormSchema } from '../../../species/lib/species-form-fields'
import { createFeatFormSchema } from '../../../feats/lib/feat-form-fields'
import { assertNumericSelectStringValuesParse } from './numeric-select-form-schema.lib'
import { equipmentFormDef } from '../../../equipment/lib/equipment-form-def'
import { resolveEquipmentFormSchema } from '../../../equipment/lib/equipment-form-fields'
import { equipmentEconomyFormDefaults } from '../../../equipment/lib/equipment-economy-form-values'

const registryEntries = Object.entries(contentFormRegistry) as [ContentTypeKey, AnyContentFormDef][]

const SLOT_IGNORE = [/^_/] as const

/** Slug is derived on create — optional in schema but not authored in identity fields. */
const SLUG_EXEMPT = ['slug'] as const

/** Server-managed row ids and form-only discriminators not rendered as fields. */
const SERVER_ROW_EXEMPT = ['id', 'kind'] as const

/** Master-detail inline title binds these paths — not body FormItem registry paths. */
const INLINE_TITLE_ROW_EXEMPT = ['name', 'nameOverride'] as const

/** Heritage scalar paths not authored as visible fields (optional id, defaulted choose). */
const HERITAGE_FORM_EXEMPT = ['heritage.id', 'heritage.choose'] as const

/** Starting equipment package count is locked to 1 — not authored as a visible field. */
const STARTING_EQUIPMENT_FORM_EXEMPT = ['characterCreation.startingEquipment.choose'] as const

/** Grant union variants explode many schema paths; grant rows are tested at row scope. */
const GRANT_NESTED_EXEMPT = [/\.grants\.\*\./] as const

/** Family routes omit the Kind select — discriminant is fixed by route context. */
const EQUIPMENT_KIND_EXEMPT = ['kind'] as const

/** Set by preset value sync — not a visible form control. */
const ORGANIZATION_STARTING_POINT_EXEMPT = [
  'startingPointId',
  /_organizationEditFamiliarType$/,
] as const

/**
 * Membership title rows: Label and Rank are visible author fields (registry required).
 * Persistence-only row metadata is exempt — see organization-membership-titles form lib.
 */
const ORGANIZATION_MEMBERSHIP_TITLES_ROW_EXEMPT = [
  'members.titles.*.id',
  'members.titles.*.sourceTitleId',
  'members.titles.*.description',
  'members.titles.*.npcRecommendation.level',
  'members.titles.*.npcRecommendation.classPreferenceOverrideSlugs',
  'members.titles.*.npcRecommendation.skillPreferenceSlugs',
  'members.titles.*.npcRecommendation.toolPreferenceSlugs',
] as const

const ORGANIZATION_SCHEMA_EXEMPT = [
  ...ORGANIZATION_STARTING_POINT_EXEMPT,
  ...ORGANIZATION_MEMBERSHIP_TITLES_ROW_EXEMPT,
] as const

/** Managed in the identity header via ManagedMediaField — not FormItem paths. */
const MANAGED_MEDIA_SCHEMA_EXEMPT = [/^media\b/] as const

/** Cantrip capacity is authored in TableBuilder — not inline scalar form fields. */
const CLASS_SCHEMA_EXEMPT = [
  /^spellcasting\.progression\b/,
  /^spellcasting\.recommendations\b/,
  /^spellSelectionModel$/,
  /^spellSelectionChangePackage$/,
  /^spellbookAcquisition/,
  /^weaponProficiencyReconciliationPending$/,
] as const

const COMMON_SCHEMA_EXEMPT = [
  ...SLOT_IGNORE,
  ...SLUG_EXEMPT,
  ...HERITAGE_FORM_EXEMPT,
  ...STARTING_EQUIPMENT_FORM_EXEMPT,
  ...GRANT_NESTED_EXEMPT,
  ...MANAGED_MEDIA_SCHEMA_EXEMPT,
] as const

const EQUIPMENT_SCHEMA_EXEMPT = [...COMMON_SCHEMA_EXEMPT, ...EQUIPMENT_KIND_EXEMPT] as const

/** Spell root effects tab removed; atomic effects live under resolution. */
const SPELLS_SCHEMA_EXEMPT = [
  ...COMMON_SCHEMA_EXEMPT,
  /^tables\b/,
  /^effects\b/,
  'resolution.methodKind',
  'resolution.selectionMode',
  'resolution.proximityKind',
  'resolution.applicationPatternKind',
  'resolution.attackType',
  'resolution.saveAbility',
  /^resolution\.outcomes\b/,
  /^resolution\.progressionBasis\b/,
  /^resolution\.progressionTracks\b/,
  'resolution.originDistanceFt',
  /^resolution\.target\.proximity\b/,
] as const

describe.each(registryEntries)('ContentFormDef[%s] validation', (routeKey, def) => {
  const ctx = routeKey === 'equipment' ? { equipmentKind: 'weapon' as const } : {}

  it('registers every configured form field path', () => {
    assertFieldPathsRegistered(contentFormAllFields(def, ctx))
  })

  it('registers schema leaf paths in the field error map', () => {
    const fields = contentFormAllFields(def, ctx)
    const schema = def.resolveSchema?.(ctx) ?? def.schema
    const exempt =
      routeKey === 'equipment'
        ? EQUIPMENT_SCHEMA_EXEMPT
        : routeKey === 'organizations'
          ? [...COMMON_SCHEMA_EXEMPT, ...ORGANIZATION_SCHEMA_EXEMPT]
          : routeKey === 'classes'
            ? [...COMMON_SCHEMA_EXEMPT, ...CLASS_SCHEMA_EXEMPT]
            : routeKey === 'spells'
              ? SPELLS_SCHEMA_EXEMPT
              : COMMON_SCHEMA_EXEMPT

    assertRegistryCoverage(schema, fields, { exemptPaths: exempt })
  })

  it('accepts UI numeric select strings without new field-path schema issues', () => {
    const fields = contentFormAllFields(def, ctx)
    const schema = def.resolveSchema?.(ctx) ?? def.schema
    assertNumericSelectStringValuesParse(schema, fields)
  })

  it('rejects invalid submit without Zod default messages', () => {
    const fields = contentFormAllFields(def, ctx)
    const schema = def.resolveSchema?.(ctx) ?? def.schema

    assertInvalidSubmitUsesRefinedMessages(schema, fields, {
      invalidValue: invalidValueFor(routeKey),
    })
  })
})

describe.each(EQUIPMENT_KINDS)('equipment form validation — %s', (kind) => {
  const ctx = { equipmentKind: kind }
  const fields = contentFormAllFields(equipmentFormDef, ctx)
  const schema = resolveEquipmentFormSchema(ctx)

  it('registers every configured form field path', () => {
    assertFieldPathsRegistered(fields)
  })

  it('registers schema leaf paths in the field error map', () => {
    assertRegistryCoverage(schema, fields, { exemptPaths: EQUIPMENT_SCHEMA_EXEMPT })
  })

  it('accepts UI numeric select strings without new field-path schema issues', () => {
    assertNumericSelectStringValuesParse(schema, fields)
  })

  it('smoke: rejects empty name without Zod default messages', () => {
    assertInvalidSubmitUsesRefinedMessages(schema, fields, {
      invalidValue: smokeInvalidValueFor(kind),
    })
  })

  if (kind !== 'magic_item') {
    it('kind-specific: rejects invalid required kind field', () => {
      assertInvalidSubmitUsesRefinedMessages(schema, fields, {
        invalidValue: kindFieldInvalidValueFor(kind),
      })
    })
  }
})

describe('resolveEquipmentFormSchema dispatcher', () => {
  it.each(EQUIPMENT_KINDS)('%s schema discriminant matches kind', (kind) => {
    const schema = resolveEquipmentFormSchema({ equipmentKind: kind })
    const result = schema.safeParse(minimalValidEquipmentFor(kind))
    expect(result.success).toBe(true)
    if (result.success) expect(result.data.kind).toBe(kind)
  })

  it.each(EQUIPMENT_KINDS)(
    '%s family route injects kind when omitted from submit values',
    (kind) => {
      const schema = resolveEquipmentFormSchema({ equipmentKind: kind })
      const { kind: _kind, ...withoutKind } = minimalValidEquipmentFor(kind)
      const result = schema.safeParse(withoutKind)
      expect(result.success).toBe(true)
      if (result.success) expect(result.data.kind).toBe(kind)
    },
  )
})

function minimalValidEquipmentFor(kind: (typeof EQUIPMENT_KINDS)[number]): Record<string, unknown> {
  const economy =
    kind === 'magic_item'
      ? equipmentEconomyFormDefaults('magic_item')
      : { ...equipmentEconomyFormDefaults(kind), cost: { amount: 1, currency: 'gp' } }
  const base = { name: 'Test item', ...economy }

  switch (kind) {
    case 'weapon':
      return {
        ...base,
        kind,
        category: 'simple',
        mode: 'melee',
        mastery: 'cleave',
        properties: [],
        damage: { dice: { count: 1, faces: 6 } },
        damageType: 'slashing',
      }
    case 'armor':
      return { ...base, kind, armorCategory: 'light' }
    case 'adventuring_gear':
      return { ...base, kind, gearKind: 'general' }
    case 'tool':
      return { ...base, kind, toolCategory: 'artisan', ability: 'str' }
    case 'mount':
      return {
        ...base,
        kind,
        carryingCapacity: { value: 480, unit: 'lb' },
        speed: { value: 40, unit: 'ft' },
      }
    case 'vehicle':
      return { ...base, kind, vehicleCategory: 'water', speed: { value: 4, unit: 'mph' } }
    case 'service':
      return { ...base, kind, serviceCategory: 'lodging' }
    case 'magic_item':
      return { ...base, kind }
    default:
      return { ...base, kind }
  }
}

function smokeInvalidValueFor(kind: (typeof EQUIPMENT_KINDS)[number]): unknown {
  return { ...minimalValidEquipmentFor(kind), name: '' }
}

function kindFieldInvalidValueFor(kind: (typeof EQUIPMENT_KINDS)[number]): Record<string, unknown> {
  const valid = minimalValidEquipmentFor(kind)

  switch (kind) {
    case 'weapon':
      return { ...valid, category: '' }
    case 'armor':
      return { ...valid, armorCategory: '' }
    case 'adventuring_gear':
      return { ...valid, gearKind: '' }
    case 'tool':
      return { ...valid, toolCategory: '' }
    case 'mount':
    case 'vehicle':
      return { ...valid, speed: undefined }
    case 'service':
      return { ...valid, serviceCategory: '' }
    default:
      return valid
  }
}

function invalidValueFor(routeKey: string): unknown {
  switch (routeKey) {
    case 'species':
      return {
        name: '',
        creatureType: 'humanoid',
        sizes: [],
        movement: [{ mode: 'walk', feet: 30 }],
        traits: [],
      }
    case 'classes':
      return {
        name: '',
        primaryAbilities: [],
        hitDie: 8,
        hasSpellcasting: false,
        grantsCantrips: false,
        weaponProficiencyMode: 'categories',
        proficiencies: {
          savingThrows: [],
          armor: { categories: [], items: [] },
          weapons: { categories: [] },
          tools: { categories: [] },
          skills: { choose: 0, from: [] },
        },
        features: [],
      }
    case 'spells':
      return {
        name: '',
        school: 'evocation',
        level: 1,
        classIds: [],
        castingTime: {
          normal: { value: 1, unit: 'action' },
          canBeCastAsRitual: false,
        },
        range: { kind: 'self' },
        duration: { kind: 'instant' },
        components: {},
        areaOfEffect: { shape: 'none' },
      }
    case 'feats':
      return {
        name: '',
        category: 'origin',
        prerequisiteEditor: { groups: [] },
        repeatableAllowed: false,
      }
    case 'skill-proficiencies':
      return {
        name: '',
        ability: 'str',
      }
    case 'equipment':
      return smokeInvalidValueFor('weapon')
    case 'monsters':
      return {
        name: '',
        sizes: ['medium'],
        creatureType: 'humanoid',
        alignment: 'n',
        abilityScores: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
        armorClass: { naturalArmorBonus: 0, useFixedAc: false },
        hitPoints: { kind: 'hit-dice', count: 1 },
        movement: [{ mode: 'walk', feet: 30 }],
        communication: {},
        challengeRating: '0',
        proficiencies: {
          savingThrows: [],
          skills: [],
          languages: [],
          weapons: { categories: [], items: [] },
        },
        defenses: {
          vulnerabilities: [],
          resistances: [],
          immunities: [],
          conditionImmunities: [],
        },
        equipment: [],
        traits: [],
        actions: [],
        bonusActions: [],
        reactions: [],
      }
    default:
      return {}
  }
}

describe('embedded content sub-forms validation', () => {
  const ctx = {}

  it('species trait rows', () => {
    const fields = traitRowVariantTopologyFields(ctx)
    assertFieldPathsRegistered(fields)
    assertRegistryCoverage(traitRowFormSchema, fields, {
      exemptPaths: [
        ...SERVER_ROW_EXEMPT,
        ...INLINE_TITLE_ROW_EXEMPT,
        ...GRANT_NESTED_EXEMPT,
        'available',
        'templateId',
        'familyId',
        'recognizedPresetId',
        /^resolution\b/,
      ],
    })
    assertInvalidSubmitUsesRefinedMessages(traitRowFormSchema, fields, {
      invalidValue: { kind: 'custom', name: '', grants: [] },
    })
  })

  it('species heritage scalars', () => {
    const fields = heritageScalarFields(ctx)
    assertFieldPathsRegistered(fields)
    assertRegistryCoverage(heritageFormSchema, fields, {
      exemptPaths: [...SERVER_ROW_EXEMPT, 'choose', /^options\b/, ...GRANT_NESTED_EXEMPT],
    })
    assertInvalidSubmitUsesRefinedMessages(heritageFormSchema, fields, {
      invalidValue: {
        name: '',
        choose: 1,
        options: [{ kind: 'custom', name: 'Option', grants: [] }],
      },
    })
  })

  it('species character-creation rules (level limits)', () => {
    const fields = speciesLevelLimitsFields(ctx)
    assertFieldPathsRegistered(fields)
    assertRegistryCoverage(speciesLevelLimitsFormSchema, fields)
    assertInvalidSubmitUsesRefinedMessages(speciesLevelLimitsFormSchema, fields)
  })

  it('class feature rows', () => {
    const schema = createFeatureRowFormSchema(MAX_CHARACTER_LEVEL)
    const fields = classFeatureItemFields(ctx)
    assertFieldPathsRegistered(fields)
    assertRegistryCoverage(schema, fields, {
      exemptPaths: [...SERVER_ROW_EXEMPT, ...GRANT_NESTED_EXEMPT, 'available'],
    })
    assertInvalidSubmitUsesRefinedMessages(schema, fields, {
      invalidValue: { name: '', level: 1, grants: [] },
    })
  })

  it('class starting equipment options', () => {
    const fields = startingEquipmentOptionItemFields(ctx)
    assertFieldPathsRegistered(fields)
    assertRegistryCoverage(startingEquipmentOptionFormSchema, fields, {
      exemptPaths: [...SERVER_ROW_EXEMPT, ...GRANT_NESTED_EXEMPT, 'available'],
    })
    assertInvalidSubmitUsesRefinedMessages(startingEquipmentOptionFormSchema, fields, {
      invalidValue: { label: '', items: [] },
    })
  })

  it('subclass editor panel', () => {
    const fields = buildSubclassFields(ctx)
    assertFieldPathsRegistered(fields)
    const subclassSchema = createSubclassFormSchema()
    assertRegistryCoverage(subclassSchema, fields, {
      exemptPaths: [...SLUG_EXEMPT, 'campaignAccess'],
    })
    assertInvalidSubmitUsesRefinedMessages(subclassSchema, fields, {
      invalidValue: { name: '', features: [] },
    })
  })
})

describe('content form schema factories', () => {
  it('species heritage.name resolves refined copy via resolverFields', () => {
    const fields = contentFormFields(contentFormRegistry.species!, {})
    const schema = createSpeciesFormSchema(['humanoid'])
    const issues = collectValidationIssues(
      schema,
      {
        name: 'Elf',
        creatureType: 'humanoid',
        sizes: ['medium'],
        movement: [{ mode: 'walk', feet: 30 }],
        traits: [],
        heritage: {
          name: '',
          choose: 1,
          options: [{ kind: 'custom', name: 'Option', grants: [] }],
        },
      },
      fields,
    )

    expect(issues.find((issue) => issue.path === 'heritage.name')?.message).toBe(
      'Name is required.',
    )
  })

  it('species and class campaign-aware schemas reject basics without Zod defaults', () => {
    const speciesFields = contentFormAllFields(contentFormRegistry.species!, {})
    const speciesSchema = createSpeciesFormSchema(['humanoid'])
    assertInvalidSubmitUsesRefinedMessages(speciesSchema, speciesFields, {
      invalidValue: invalidValueFor('species'),
    })

    const classFields = contentFormAllFields(contentFormRegistry.classes!, {})
    const classSchema = createClassFormSchema(MAX_CHARACTER_LEVEL)
    assertInvalidSubmitUsesRefinedMessages(classSchema, classFields, {
      invalidValue: invalidValueFor('classes'),
    })
  })

  it('feat schema with prerequisite slot', () => {
    const fields = contentFormAllFields(contentFormRegistry.feats!, {})
    const schema = createFeatFormSchema(MAX_CHARACTER_LEVEL)
    assertInvalidSubmitUsesRefinedMessages(schema, fields, {
      invalidValue: invalidValueFor('feats'),
    })
  })
})
