'use client'

import { Button } from '../../components/button/button.client'
import {
  FORM_COMPOSITION_CHECKS_ATTR,
  FORM_COMPOSITION_FIXTURE_ATTR,
  type GalleryCheck,
} from '../../storybook/form-composition-geometry'
import { FORM_COMPOSITION_EXPECTED_PX } from '../../storybook/form-composition-geometry.expected'

const LEAK_LABEL = 'Action replacement'
const LEAK_HINT = 'Replace attacks with one of the selected actions.'

export const HEADING_LEAK_NEGATIVE_CHECKS: GalleryCheck[] = [
  {
    kind: 'gap',
    id: 'name-to-description',
    from: { text: LEAK_LABEL },
    to: { text: LEAK_HINT },
    px: FORM_COMPOSITION_EXPECTED_PX.comfortable.structuralNameToDescription,
  },
  {
    kind: 'spansWidth',
    id: 'body-spans-group',
    target: { body: LEAK_LABEL },
    container: { selector: 'fieldset' },
  },
]

/**
 * Deliberate pre-recovery leak: fieldset grid places hint and body in the action column.
 * Must fail geometry guards — do not copy into production paths.
 */
export function HeadingLeakNegativeFixture({ width }: { width: number }) {
  const key = `heading-leak-negative@${width}`
  return (
    <div
      {...{
        [FORM_COMPOSITION_FIXTURE_ATTR]: key,
        [FORM_COMPOSITION_CHECKS_ATTR]: JSON.stringify(HEADING_LEAK_NEGATIVE_CHECKS),
      }}
      style={{ width }}
      className="rounded-md border border-border p-4"
    >
      <fieldset className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] gap-x-4 border-0 p-0">
        <legend className="sr-only">{LEAK_LABEL}</legend>
        <div className="ui-field-group__heading flex min-w-0 flex-col gap-2">
          <div className="flex flex-wrap items-start gap-2">
            <span className="ui-field-description ui-field-description--subsection">
              {LEAK_LABEL}
            </span>
            <Button type="button" variant="ghost" size="sm">
              Remove
            </Button>
          </div>
          <span className="ui-field-description ui-field-description--subsection">{LEAK_HINT}</span>
        </div>
        <div
          data-field-width
          className="col-start-2 row-start-2 min-h-9 min-w-0 border border-dashed border-border"
        >
          body squeezed beside hint
        </div>
      </fieldset>
    </div>
  )
}
