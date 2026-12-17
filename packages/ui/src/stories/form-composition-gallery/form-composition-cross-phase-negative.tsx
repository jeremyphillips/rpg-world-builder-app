'use client'

import { Button } from '../../components/button/button.client'
import {
  FORM_COMPOSITION_CHECKS_ATTR,
  FORM_COMPOSITION_FIXTURE_ATTR,
  type GalleryCheck,
} from '../../storybook/form-composition-geometry'
import { FORM_COMPOSITION_EXPECTED_PX } from '../../storybook/form-composition-geometry.expected'

const GROUP_LABEL = 'Turn limit'
const COPY_BODY = 'This action can be used only once between turns.'
const FIELD_LABEL = 'Once per turn'

/**
 * Combines Phase 1 fieldset heading grid leak with Phase 2 copy-only body squeezed into the
 * action column and a visible empty control band on a nested field.
 */
export const CROSS_PHASE_NEGATIVE_CHECKS: GalleryCheck[] = [
  {
    kind: 'spansWidth',
    id: 'copy-body-spans-group',
    target: { body: GROUP_LABEL },
    container: { selector: 'fieldset' },
  },
  {
    kind: 'gap',
    id: 'name-to-copy-body',
    from: { text: GROUP_LABEL },
    to: { text: COPY_BODY },
    px: FORM_COMPOSITION_EXPECTED_PX.comfortable.structuralHeadingToBody,
  },
  { kind: 'noEmptyBand', id: 'no-fake-control-band', field: FIELD_LABEL },
]

export function CrossPhaseNegativeFixture({ width }: { width: number }) {
  const key = `cross-phase-heading-leak-copy-only@${width}`
  return (
    <div
      {...{
        [FORM_COMPOSITION_FIXTURE_ATTR]: key,
        [FORM_COMPOSITION_CHECKS_ATTR]: JSON.stringify(CROSS_PHASE_NEGATIVE_CHECKS),
      }}
      style={{ width }}
      className="rounded-md border border-border p-4"
    >
      <fieldset className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] gap-x-4 border-0 p-0">
        <legend className="sr-only">{GROUP_LABEL}</legend>
        <div className="ui-field-group__heading flex min-w-0 flex-col gap-2">
          <div className="flex flex-wrap items-start gap-2">
            <span className="ui-field-description ui-field-description--subsection">
              {GROUP_LABEL}
            </span>
            <Button type="button" variant="ghost" size="sm">
              Remove
            </Button>
          </div>
          <span
            className="ui-field-description ui-field-description--subsection"
            style={{ marginBottom: FORM_COMPOSITION_EXPECTED_PX.comfortable.regionGap }}
          >
            Limit how often this action can be taken.
          </span>
        </div>
        <div
          data-field-width
          className="col-start-2 row-start-2 min-w-0 border border-dashed border-border p-2"
        >
          <span className="ui-field-description ui-field-description--subsection">{COPY_BODY}</span>
        </div>
        <div className="col-span-2 mt-4">
          <div className="ui-field ui-field-anatomy--md" data-field-anatomy="">
            <div data-field-label-region>
              <span className="ui-field-label">{FIELD_LABEL}</span>
            </div>
            <div
              data-field-control-region
              data-field-control-participation="copy-only"
              className="min-h-9 min-w-0 border border-dashed border-border"
            />
          </div>
        </div>
      </fieldset>
    </div>
  )
}
