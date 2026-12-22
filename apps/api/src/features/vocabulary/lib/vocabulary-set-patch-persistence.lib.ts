import type { SystemRulesetId, VocabularyOptionSetPatch } from '@rpg/contracts'

import { HttpError } from '../../../lib/http-error'
import { CampaignRulesetPatchModel } from './campaign-ruleset-patch.model'

export function mergeSetPatchIntoVocabulary(
  vocabulary: VocabularyOptionSetPatch[],
  setPatch: VocabularyOptionSetPatch,
): VocabularyOptionSetPatch[] {
  const index = vocabulary.findIndex((entry) => entry.setId === setPatch.setId)
  if (index === -1) {
    return [...vocabulary, setPatch]
  }

  return vocabulary.map((entry, entryIndex) => (entryIndex === index ? setPatch : entry))
}

function snapshotVocabulary(
  vocabulary: VocabularyOptionSetPatch[] | null | undefined,
): VocabularyOptionSetPatch[] {
  return [...(vocabulary ?? [])]
}

function vocabularySnapshotsEqual(
  left: readonly VocabularyOptionSetPatch[],
  right: readonly VocabularyOptionSetPatch[],
): boolean {
  return JSON.stringify(left) === JSON.stringify(right)
}

export async function persistVocabularySetPatch(
  campaignId: string,
  rulesetId: SystemRulesetId,
  setPatch: VocabularyOptionSetPatch,
  expectedVocabulary: VocabularyOptionSetPatch[],
): Promise<void> {
  const nextVocabulary = mergeSetPatchIntoVocabulary(expectedVocabulary, setPatch)
  const existing = await CampaignRulesetPatchModel.findOne({ campaignId, rulesetId }).lean()

  if (existing) {
    const currentVocabulary = snapshotVocabulary(
      existing.vocabulary as VocabularyOptionSetPatch[] | undefined,
    )

    if (!vocabularySnapshotsEqual(currentVocabulary, expectedVocabulary)) {
      throw new HttpError(
        409,
        'conflict',
        'Someone else changed these game terms. Reopen the form to review the latest changes before saving.',
      )
    }

    const result = await CampaignRulesetPatchModel.updateOne(
      { _id: existing._id, updatedAt: existing.updatedAt },
      { $set: { vocabulary: nextVocabulary } },
    )

    if (result.modifiedCount === 0) {
      throw new HttpError(
        409,
        'conflict',
        'Someone else changed these game terms. Reopen the form to review the latest changes before saving.',
      )
    }

    return
  }

  if (expectedVocabulary.length > 0) {
    throw new HttpError(
      409,
      'conflict',
      'Someone else changed these game terms. Reopen the form to review the latest changes before saving.',
    )
  }

  try {
    await CampaignRulesetPatchModel.create({
      campaignId,
      rulesetId,
      vocabulary: nextVocabulary,
    })
  } catch (error) {
    if (
      typeof error === 'object' &&
      error !== null &&
      (error as { code?: number }).code === 11000
    ) {
      throw new HttpError(
        409,
        'conflict',
        'Someone else changed these game terms. Reopen the form to review the latest changes before saving.',
      )
    }

    throw error
  }
}
