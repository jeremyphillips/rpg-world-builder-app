import { formatDistanceAdjective, type Distance } from '../../../primitives/units'

/** Narrow-passage movement clause shared by elemental-form and flexible-form formatters. */
export function formatTraitPresetPassageWidthClause(width: Distance): string {
  return `move through a space as narrow as ${formatDistanceAdjective(width)} without expending extra movement to do so`
}

export function formatTraitPresetPassageWidthSentence(
  subject: string,
  width: Distance,
  leadSubject: (value: string) => string,
): string {
  return `${leadSubject(subject)} can ${formatTraitPresetPassageWidthClause(width)}.`
}
