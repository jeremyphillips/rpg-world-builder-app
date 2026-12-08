/**
 * Layout-only classes for {@link FormRhythmStack} — peer gap comes from density,
 * not from `className` overrides.
 */
const RHYTHM_OVERRIDE_SEGMENT =
  /^(?:gap(?:-(?:x-|y-)?\S+)?|space-y-\S+|m[trblxy]?-\S+|my-\S+|mt-\S+|mb-\S+)$/

export function formRhythmStackLayoutClassName(className?: string): string | undefined {
  if (!className?.trim()) return undefined
  const kept = className
    .trim()
    .split(/\s+/)
    .filter((segment) => !RHYTHM_OVERRIDE_SEGMENT.test(segment))
  return kept.length > 0 ? kept.join(' ') : undefined
}
