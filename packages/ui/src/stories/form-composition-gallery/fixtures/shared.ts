import type { FormItem } from '../../../form/field-config'
import type { FormDensity } from '../../../form/form-density'
import type { FormCompositionExpectedPx } from '../../../storybook/form-composition-geometry.expected'
import type { GalleryAnchor, GalleryCheck } from '../../../storybook/form-composition-geometry'

/**
 * Gallery fixtures — `FormItem[]` mirrors of production configs (source noted per fixture).
 * Checks encode the recovery contracts against production form anatomy.
 */
export type GalleryFixtureGroup =
  | 'headings'
  | 'arrays'
  | 'naming'
  | 'participation'
  | 'messages'
  | 'transitions'

export type GalleryFixtureSpec = {
  id: string
  group: GalleryFixtureGroup
  title: string
  /** Production config this fixture mirrors. */
  source: string
  items: FormItem[]
  /** Section density pinned by the mirrored production config; selects expected values. */
  density?: FormDensity
  defaultValues: Record<string, unknown>
  checks: (expected: FormCompositionExpectedPx) => GalleryCheck[]
}

export const text = (value: string): GalleryAnchor => ({ text: value })
export const control = (label: string): GalleryAnchor => ({ control: label })
export const labelRegion = (label: string): GalleryAnchor => ({ labelRegion: label })
export const labelCluster = (label: string): GalleryAnchor => ({ labelCluster: label })
export const headingRow = (label: string): GalleryAnchor => ({ headingRow: label })
export const body = (label: string): GalleryAnchor => ({ body: label })
/** The disclosed group, nested in its production parent group. */
export const groupFieldset: GalleryAnchor = { selector: 'fieldset fieldset' }

export function inParentGroup(label: string, item: FormItem): FormItem[] {
  return [{ kind: 'group', heading: { label }, fields: [item] }]
}

export const noOverflow: GalleryCheck = { kind: 'noOverflow', id: 'no-horizontal-overflow' }
