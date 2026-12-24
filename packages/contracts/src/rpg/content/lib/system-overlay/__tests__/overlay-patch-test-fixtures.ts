/** Stable overlay generation UUID for stored overlay patch contract tests. */
export const TEST_OVERLAY_GENERATION = '11111111-2222-4333-8444-555555555555'

/** Required `generation` field on overlay patch documents in schema tests. */
export const testStoredOverlayPatchGeneration = {
  generation: TEST_OVERLAY_GENERATION,
} as const
