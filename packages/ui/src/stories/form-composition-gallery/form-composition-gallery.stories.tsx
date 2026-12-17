'use client'

import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, userEvent, within } from 'storybook/test'
import { z } from 'zod'

import { Text } from '../../components/typography/text'
import type { FormDensity } from '../../form/form-density'
import { Form } from '../../form/shells/form.client'
import {
  FORM_COMPOSITION_CHECKS_ATTR,
  FORM_COMPOSITION_FIXTURE_ATTR,
  runFormCompositionGeometry,
  type GalleryCheck,
} from '../../storybook/form-composition-geometry'
import { FORM_COMPOSITION_EXPECTED_PX } from '../../storybook/form-composition-geometry.expected'
import { CrossPhaseNegativeFixture } from './form-composition-cross-phase-negative'
import { HeadingLeakNegativeFixture } from './form-composition-heading-leak-negative'
import { ParticipationFakeControlNegativeFixture } from './form-composition-participation-fake-control-negative'
import { PeerDisplayNegativeFixture } from './form-composition-peer-display-negative'
import {
  FORM_COMPOSITION_GALLERY_FIXTURES,
  type GalleryFixtureGroup,
  type GalleryFixtureSpec,
} from './form-composition-gallery.fixtures'

/** Contract widths: narrow, intermediate, wide. */
const GALLERY_WIDTHS = [320, 480, 768, 1280] as const

const permissiveSchema = z.object({}).passthrough()

function fixtureKey(id: string, width: number, phase?: string): string {
  return phase ? `${id}@${width}@${phase}` : `${id}@${width}`
}

function scopeChecks(checks: GalleryCheck[], width: number, phase?: string): GalleryCheck[] {
  return checks.map((check) =>
    check.kind === 'twin' ? { ...check, twin: fixtureKey(check.twin, width, phase) } : check,
  )
}

function GalleryFixture({
  spec,
  density,
  width,
  phase,
  formIdSuffix = '',
}: {
  spec: GalleryFixtureSpec
  density: FormDensity
  width: number
  phase?: string
  formIdSuffix?: string
}) {
  const key = fixtureKey(spec.id, width, phase)
  const checks = scopeChecks(
    spec.checks(FORM_COMPOSITION_EXPECTED_PX[spec.density ?? density]),
    width,
    phase,
  )
  const label = phase ? `${spec.title} at ${width}px (${phase})` : `${spec.title} at ${width}px`
  return (
    <section className="flex flex-col gap-2" aria-label={label}>
      <Text variant="caption">
        {key} · {spec.source}
      </Text>
      <div
        {...{
          [FORM_COMPOSITION_FIXTURE_ATTR]: key,
          [FORM_COMPOSITION_CHECKS_ATTR]: JSON.stringify(checks),
        }}
        style={{ width }}
        className="rounded-md border border-border p-4 data-[gallery-status=fail]:outline-2 data-[gallery-status=fail]:outline-dashed data-[gallery-status=fail]:outline-destructive"
      >
        <Form
          id={`gallery-${density}-${spec.id}-${width}${formIdSuffix}`}
          schema={permissiveSchema}
          defaultValues={spec.defaultValues}
          density={density}
          fields={spec.items}
          onSubmit={() => {}}
        />
      </div>
    </section>
  )
}

function GalleryGroup({
  group,
  density,
  widths = GALLERY_WIDTHS,
}: {
  group: GalleryFixtureGroup
  density: FormDensity
  widths?: readonly number[]
}) {
  const specs = FORM_COMPOSITION_GALLERY_FIXTURES.filter((spec) => spec.group === group)
  return (
    <div className="flex flex-col gap-8 p-4">
      {widths.map((width) => (
        <div key={width} className="flex flex-wrap items-start gap-6">
          {specs.map((spec) => (
            <GalleryFixture key={spec.id} spec={spec} density={density} width={width} />
          ))}
        </div>
      ))}
    </div>
  )
}

/**
 * Zoom simulation at 320 CSS px (reflow budget).
 * Uses CSS `zoom` for Storybook/test-runner repeatability — it is **not** identical to
 * browser page zoom (layout viewport / visual viewport / UA zoom). Phase 0 records CSS-zoom
 * gallery evidence here; true 200%/400% browser zoom is operator-verified on a representative
 * fixture (see plan Verification integrity).
 */
function ZoomGallery({ density, zoom }: { density: FormDensity; zoom: 2 | 4 }) {
  const specs = FORM_COMPOSITION_GALLERY_FIXTURES.filter((spec) =>
    ['headings', 'participation', 'messages'].includes(spec.group),
  )
  return (
    <div className="p-4" style={{ zoom }}>
      <Text variant="caption">
        Zoom {zoom * 100}% · layout width 320 CSS px · density {density}
      </Text>
      <div className="mt-4 flex flex-wrap items-start gap-6">
        {specs.map((spec) => (
          <GalleryFixture
            key={spec.id}
            spec={spec}
            density={density}
            width={320}
            formIdSuffix={`-zoom${zoom}`}
          />
        ))}
      </div>
    </div>
  )
}

const meta = {
  title: 'Internal/Forms/Composition/Gallery',
  tags: ['form-composition-geometry'],
  parameters: { layout: 'fullscreen' },
  play: async ({ canvasElement }) => {
    await runFormCompositionGeometry(canvasElement)
  },
} satisfies Meta

export default meta

type Story = StoryObj<typeof meta>

function story(group: GalleryFixtureGroup, density: FormDensity): Story {
  return { render: () => <GalleryGroup group={group} density={density} /> }
}

export const HeadingsComfortable = story('headings', 'comfortable')
export const HeadingsCompact = story('headings', 'compact')

/** Negative guard — deliberate fieldset grid leak; vitest guard owns enforcement. */
export const HeadingLeakNegativeGuard: Story = {
  tags: ['form-heading-negative-guard', 'storybook-test-runner-skip'],
  render: () => (
    <div className="p-4">
      <HeadingLeakNegativeFixture width={320} />
      <HeadingLeakNegativeFixture width={480} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    await runFormCompositionGeometry(canvasElement)
    const report = window.__formCompositionGeometry
    if (!report) {
      throw new Error('HeadingLeakNegativeGuard: geometry probe did not run')
    }
    await expect(report.failures).toBeGreaterThan(0)
    await expect(
      report.results.some((result) => result.check === 'body-spans-group' && !result.pass),
    ).toBe(true)
  },
}

/** Legacy peer display must not pass message-region gap contracts (prefer derivedMeta). */
export const PeerDisplayNegativeGuard: Story = {
  tags: ['form-messages-negative-guard', 'storybook-test-runner-skip'],
  render: () => (
    <div className="p-4">
      <PeerDisplayNegativeFixture width={320} />
      <PeerDisplayNegativeFixture width={480} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    await runFormCompositionGeometry(canvasElement)
    const report = window.__formCompositionGeometry
    if (!report) {
      throw new Error('PeerDisplayNegativeGuard: geometry probe did not run')
    }
    await expect(report.failures).toBeGreaterThan(0)
    await expect(
      report.results.some((result) => result.check === 'control-to-meta' && !result.pass),
    ).toBe(true)
  },
}

/** Participation: visible interactive band with no control content (rejected fake-control). */
export const ParticipationFakeControlNegativeGuard: Story = {
  tags: ['form-participation-negative-guard', 'storybook-test-runner-skip'],
  render: () => (
    <div className="p-4">
      <ParticipationFakeControlNegativeFixture width={320} />
      <ParticipationFakeControlNegativeFixture width={480} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    await runFormCompositionGeometry(canvasElement)
    const report = window.__formCompositionGeometry
    if (!report) {
      throw new Error('ParticipationFakeControlNegativeGuard: geometry probe did not run')
    }
    await expect(report.failures).toBeGreaterThan(0)
    await expect(
      report.results.some((result) => result.check === 'no-fake-control-band' && !result.pass),
    ).toBe(true)
  },
}

/** Phase 1 heading leak combined with Phase 2 copy-only / empty-band defects. */
export const CrossPhaseNegativeGuard: Story = {
  tags: ['form-cross-phase-negative-guard', 'storybook-test-runner-skip'],
  render: () => (
    <div className="p-4">
      <CrossPhaseNegativeFixture width={320} />
      <CrossPhaseNegativeFixture width={480} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    await runFormCompositionGeometry(canvasElement)
    const report = window.__formCompositionGeometry
    if (!report) {
      throw new Error('CrossPhaseNegativeGuard: geometry probe did not run')
    }
    await expect(report.failures).toBeGreaterThan(0)
    await expect(
      report.results.some((result) => result.check === 'copy-body-spans-group' && !result.pass),
    ).toBe(true)
  },
}

export const ArraysComfortable = story('arrays', 'comfortable')
export const ArraysCompact = story('arrays', 'compact')
export const NamingComfortable = story('naming', 'comfortable')
export const NamingCompact = story('naming', 'compact')
export const ParticipationComfortable = story('participation', 'comfortable')
export const ParticipationCompact = story('participation', 'compact')
export const MessagesComfortable = story('messages', 'comfortable')
export const MessagesCompact = story('messages', 'compact')
export const TransitionsComfortable = story('transitions', 'comfortable')
export const TransitionsCompact = story('transitions', 'compact')

export const Zoom200Comfortable: Story = {
  tags: ['form-composition-geometry-deferred'],
  render: () => <ZoomGallery density="comfortable" zoom={2} />,
}

export const Zoom400Comfortable: Story = {
  tags: ['form-composition-geometry-deferred'],
  render: () => <ZoomGallery density="comfortable" zoom={4} />,
}

/**
 * Interactive state machine: disclosure closed → open → removed, then re-measure.
 * Static transition fixtures cover error / derived-meta / issue-link endpoints;
 * this story exercises the live Add/Remove path the twin guards must survive.
 */
export const DisclosureTransitionPlay: Story = {
  render: () => {
    const spec = FORM_COMPOSITION_GALLERY_FIXTURES.find(
      (entry) => entry.id === 'transition-disclosure-closed',
    )
    if (!spec) {
      throw new Error('Missing transition-disclosure-closed gallery fixture')
    }
    return (
      <div className="flex flex-col gap-8 p-4">
        <GalleryFixture spec={spec} density="comfortable" width={480} formIdSuffix="-play" />
      </div>
    )
  },
  play: async ({ canvasElement }) => {
    const fixtureRoot = canvasElement.querySelector(`[${FORM_COMPOSITION_FIXTURE_ATTR}]`)
    if (!(fixtureRoot instanceof HTMLElement)) {
      throw new Error('DisclosureTransitionPlay: gallery fixture root missing')
    }
    const canvas = within(fixtureRoot)
    // closed (defaultValues absent) — measure
    await runFormCompositionGeometry(canvasElement)
    const add = canvas.queryByRole('button', { name: /add alternative movement/i })
    if (add) {
      await userEvent.click(add)
      const removeButtons = canvas.getAllByRole('button', {
        name: /remove alternative movement/i,
      })
      await expect(removeButtons.length).toBeGreaterThan(0)
      await runFormCompositionGeometry(canvasElement)
      await userEvent.click(removeButtons[0]!)
      await runFormCompositionGeometry(canvasElement)
    }
  },
}
