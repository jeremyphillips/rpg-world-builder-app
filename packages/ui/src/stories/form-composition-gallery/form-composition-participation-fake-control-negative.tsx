'use client'

import {
  FORM_COMPOSITION_CHECKS_ATTR,
  FORM_COMPOSITION_FIXTURE_ATTR,
  type GalleryCheck,
} from '../../storybook/form-composition-geometry'

const FIELD_LABEL = 'Proficiency bonus'

/** Mirrors rejected `presence-copy-fake-control` — visible band, no real control content. */
export const PARTICIPATION_FAKE_CONTROL_NEGATIVE_CHECKS: GalleryCheck[] = [
  { kind: 'noEmptyBand', id: 'no-fake-control-band', field: FIELD_LABEL },
]

/**
 * Deliberate empty interactive control region (sr-only placeholder only).
 * Must fail `noEmptyBand` — production copy-only paths mount copy in the band instead.
 */
export function ParticipationFakeControlNegativeFixture({ width }: { width: number }) {
  const key = `participation-fake-control-negative@${width}`
  return (
    <div
      {...{
        [FORM_COMPOSITION_FIXTURE_ATTR]: key,
        [FORM_COMPOSITION_CHECKS_ATTR]: JSON.stringify(PARTICIPATION_FAKE_CONTROL_NEGATIVE_CHECKS),
      }}
      style={{ width }}
      className="rounded-md border border-border p-4"
    >
      <div className="ui-field ui-field-anatomy--md" data-field-anatomy="">
        <div data-field-label-region className="flex min-w-0 flex-col gap-2">
          <span className="ui-field-label">{FIELD_LABEL}</span>
        </div>
        <div
          data-field-control-region
          data-field-control-participation="interactive"
          className="min-h-9 min-w-0 border border-dashed border-border"
        />
      </div>
    </div>
  )
}
