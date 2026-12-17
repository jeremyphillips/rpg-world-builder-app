import { randomUUID } from 'node:crypto'

import mongoose, { type InferSchemaType, type Model } from 'mongoose'

const { model, models, Schema } = mongoose

const monsterPatchSchema = new Schema(
  {
    campaignId: { type: String, required: true, index: true },
    targetId: { type: String, required: true, index: true },
    generation: { type: String, required: true, default: () => randomUUID() },
    patch: { type: Schema.Types.Mixed, required: true },
  },
  { timestamps: true },
)

monsterPatchSchema.index({ campaignId: 1, targetId: 1 }, { unique: true })

export type MonsterPatchSchemaType = InferSchemaType<typeof monsterPatchSchema>

if ('MonsterPatch' in models) {
  delete models.MonsterPatch
}

export const MonsterPatchModel: Model<MonsterPatchSchemaType> = model<MonsterPatchSchemaType>(
  'MonsterPatch',
  monsterPatchSchema,
)
