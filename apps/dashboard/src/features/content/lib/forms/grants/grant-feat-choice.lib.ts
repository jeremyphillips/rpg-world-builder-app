import { featChoiceGrantSchema } from '@rpg/contracts'

/** Reads the shared category and count from an incomplete feat-choice grant row. */
export function readFeatChoiceFromDraft(category: unknown, choose: unknown) {
  const count = typeof choose === 'string' && choose.trim() !== '' ? Number(choose) : choose
  const parsed = featChoiceGrantSchema.safeParse({
    category,
    choose: count === '' ? undefined : count,
  })
  return parsed.success ? parsed.data : undefined
}