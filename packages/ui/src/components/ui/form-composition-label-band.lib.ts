/** Vitest / gallery probes — label band vs typography-only placement (D4). */
export type FieldLabelVerticalGeometryProbe =
  | { role: 'copyOrDefault'; minHeightPx: number }
  | { role: 'cluster'; minHeightPx: number; expectedBandPx: number; tolerancePx?: number }
  | { role: 'inlineSwitch'; minHeightPx: number }

const DEFAULT_BAND_TOLERANCE_PX = 1

/**
 * Single spacing contract for compiled label placement classes and harness negatives.
 * Copy/default placement must not impose vertical min-height; the name cluster owns the band.
 */
export function fieldLabelVerticalGeometryCompliant(
  probe: FieldLabelVerticalGeometryProbe,
): boolean {
  switch (probe.role) {
    case 'copyOrDefault':
      return probe.minHeightPx === 0
    case 'cluster': {
      const tolerance = probe.tolerancePx ?? DEFAULT_BAND_TOLERANCE_PX
      return Math.abs(probe.minHeightPx - probe.expectedBandPx) <= tolerance
    }
    case 'inlineSwitch':
      return probe.minHeightPx > 0
  }
}

/** Deliberate violation — copy role with imposed min-height (spacing guard negative). */
export const NEGATIVE_COPY_LABEL_BAND_PROBE: FieldLabelVerticalGeometryProbe = {
  role: 'copyOrDefault',
  minHeightPx: 22,
}
