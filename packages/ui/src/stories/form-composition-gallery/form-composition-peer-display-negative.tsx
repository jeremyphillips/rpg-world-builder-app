'use client'

import { z } from 'zod'

import {
  FORM_COMPOSITION_CHECKS_ATTR,
  FORM_COMPOSITION_FIXTURE_ATTR,
  type GalleryCheck,
} from '../../storybook/form-composition-geometry'
import { FORM_COMPOSITION_EXPECTED_PX } from '../../storybook/form-composition-geometry.expected'
import { Form } from '../../form/shells/form.client'
import type { FormItem } from '../../form/field-config'

const CR_LABEL = 'Challenge rating'
const CR_META = 'XP 450; PB +2'
const CR_OPTIONS = [
  { value: '1', label: '1' },
  { value: '2', label: '2' },
]

const permissiveSchema = z.object({}).passthrough()

const PEER_DISPLAY_ITEMS: FormItem[] = [
  {
    type: 'select',
    name: 'challengeRating',
    label: CR_LABEL,
    options: CR_OPTIONS,
    required: true,
  },
  {
    kind: 'display',
    id: 'cr-meta',
    content: { variant: 'text', text: CR_META, role: 'supporting' },
  },
]

/** Legacy peer display — meta must not satisfy field message-region gap (use derivedMeta instead). */
export const PEER_DISPLAY_NEGATIVE_CHECKS: GalleryCheck[] = [
  {
    kind: 'gap',
    id: 'control-to-meta',
    from: { control: CR_LABEL },
    to: { text: CR_META },
    px: FORM_COMPOSITION_EXPECTED_PX.comfortable.regionGap,
  },
]

/**
 * Deliberate legacy CR peer display layout. Must fail region-gap guards — production
 * targets {@link messages-cr-derived-meta} with derivedMeta in the message region.
 */
export function PeerDisplayNegativeFixture({ width }: { width: number }) {
  const key = `messages-cr-peer-display@${width}`
  return (
    <div
      {...{
        [FORM_COMPOSITION_FIXTURE_ATTR]: key,
        [FORM_COMPOSITION_CHECKS_ATTR]: JSON.stringify(PEER_DISPLAY_NEGATIVE_CHECKS),
      }}
      style={{ width }}
      className="rounded-md border border-border p-4"
    >
      <Form
        id={`gallery-peer-display-negative-${width}`}
        schema={permissiveSchema}
        defaultValues={{ challengeRating: '2' }}
        density="comfortable"
        fields={PEER_DISPLAY_ITEMS}
        onSubmit={() => {}}
      />
    </div>
  )
}
