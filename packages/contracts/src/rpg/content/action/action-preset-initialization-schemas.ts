import { intrinsicActionSchemasByKind } from '../monster/action/schema-helpers'

const naturalWeaponPresetFields = {
  form: true,
  mode: true,
  reach: true,
  damage: true,
  damageType: true,
} as const

const savePresetFields = {
  dcSource: true,
  resolution: true,
  limitedUse: true,
  description: true,
} as const

const publishedIntrinsic = intrinsicActionSchemasByKind('published')
const draftIntrinsic = intrinsicActionSchemasByKind('draft')

export const naturalWeaponPresetPublishSchema = publishedIntrinsic['natural-weapon']
  .pick(naturalWeaponPresetFields)
  .strict()

export const naturalWeaponPresetDraftSchema = draftIntrinsic['natural-weapon']
  .pick(naturalWeaponPresetFields)
  .strict()

export const savePresetPublishSchema = publishedIntrinsic.save.pick(savePresetFields).strict()

export const savePresetDraftSchema = draftIntrinsic.save.pick(savePresetFields).strict()
