import type { CreatureSize } from '@rpg/contracts'

import type { MonsterDefinedFormCaptionFacts } from '../../../lib/master-detail/metadata/master-detail-caption-facts'
import type { MonsterDefinedFormDraft, MonsterFormsDraft } from './monster-forms-form-values'

export function resolveMonsterDefinedFormCaptionFacts(
  forms: MonsterFormsDraft | undefined,
  form: MonsterDefinedFormDraft | undefined,
): MonsterDefinedFormCaptionFacts | undefined {
  if (!form) return undefined
  const designated = forms?.trueForm.kind === 'defined' && forms.trueForm.formId === form.id
  const sizeIds = form.overrides?.sizes
  const sizes = sizeIds && sizeIds.length > 0 ? (sizeIds as readonly CreatureSize[]) : undefined
  if (!designated && !sizes) return undefined
  return {
    designatedTrueForm: designated,
    ...(sizes ? { sizes } : {}),
  }
}
