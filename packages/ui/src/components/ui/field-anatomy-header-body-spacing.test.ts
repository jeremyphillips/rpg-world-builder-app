import { createRequire } from 'node:module'
import { readFileSync, realpathSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import type { Browser } from 'playwright'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import {
  fieldAnatomyHeaderBodyGapClasses,
  fieldAnatomyStackVariants,
  fieldLabelVariants,
  fieldSetInFlowLegendClasses,
  fieldStackRhythmVariants,
  resolveFieldGroupBodyRelationshipClassName,
} from './field.variants'
import { launchHeadlessChromium } from '../../test-utils/launch-headless-chromium.lib'

const globalsPath = join(dirname(fileURLToPath(import.meta.url)), '../../styles/globals.css')

const STACK_MD = fieldAnatomyStackVariants({ size: 'md' })
const STACK_SM = fieldAnatomyStackVariants({ size: 'sm' })
const LEGEND_CONTENTS = fieldSetInFlowLegendClasses
const LABEL_COPY = fieldLabelVariants({ copy: true })
const BODY_RELATIONSHIP_COMFORTABLE = resolveFieldGroupBodyRelationshipClassName('comfortable')
const BODY_RELATIONSHIP_COMPACT = resolveFieldGroupBodyRelationshipClassName('compact')
const STACK_COMFORTABLE = fieldStackRhythmVariants({ rhythm: 'comfortable' })

const HEADING_GAP_PX = { compact: 12, comfortable: 16 } as const
const STACK_GAP_PX = { compact: 16, comfortable: 24 } as const
const LEGACY_BODY_LADDER_MARGIN_PX = {
  sectionComfortable: 20,
  subsectionComfortable: 16,
  compact: 12,
} as const

function structuralClusterMarkup(options: {
  id: string
  rhythm: 'compact' | 'comfortable'
  description?: string
}): string {
  const stackGap = options.rhythm === 'compact' ? 'gap-1' : 'gap-2'
  const legendClass =
    options.rhythm === 'compact'
      ? 'ui-field-legend ui-field-legend--section--compact'
      : 'ui-field-legend ui-field-legend--section'
  const descriptionClass =
    options.rhythm === 'compact'
      ? 'ui-field-description ui-field-description--section'
      : 'ui-field-description ui-field-description--section'
  const description = options.description
    ? `<span class="${descriptionClass}">${options.description}</span>`
    : ''
  return `<div id="${options.id}" data-field-heading-cluster class="ui-field-group__heading flex flex-col ${stackGap} min-w-0">
    <span class="${legendClass}">Section</span>
    ${description}
  </div>`
}

const PROBE_HTML = `<!doctype html>
<html>
  <body>
    <fieldset id="array-labeled-md" class="border-0 p-0 m-0 ${STACK_MD}">
      <legend class="${LEGEND_CONTENTS} w-full min-w-0">
        <span data-field-presentation-size="md" class="${LABEL_COPY}"><span>Traits</span></span>
      </legend>
      <div id="array-labeled-md-body" class="flex flex-col gap-3">body</div>
    </fieldset>

    <fieldset id="array-labeled-sm" class="border-0 p-0 m-0 ${STACK_SM}">
      <legend class="${LEGEND_CONTENTS} w-full min-w-0">
        <span data-field-presentation-size="sm" class="${LABEL_COPY}"><span>Traits</span></span>
      </legend>
      <div id="array-labeled-sm-body" class="flex flex-col gap-3">body</div>
    </fieldset>

    <fieldset id="composite-md" class="border-0 p-0 ${STACK_MD} min-w-0">
      <legend class="${LEGEND_CONTENTS}">
        <span data-field-presentation-size="md" class="${LABEL_COPY}"><span>Block</span></span>
      </legend>
      <div id="composite-md-body">content</div>
    </fieldset>

    <fieldset id="fieldgroup-array-md" class="border-0 p-0 m-0 min-w-0 ${STACK_MD}">
      <legend class="${LEGEND_CONTENTS} w-full min-w-0">
        <span data-field-presentation-size="md" class="${LABEL_COPY}">Grants</span>
      </legend>
      <div id="fieldgroup-array-md-body" class="flex flex-col gap-6">field</div>
    </fieldset>

    <fieldset id="fieldgroup-section-md" class="border-0 p-0 m-0 min-w-0">
      <legend class="w-full min-w-0">
        ${structuralClusterMarkup({ id: 'cluster-section-md', rhythm: 'comfortable' })}
      </legend>
      <div id="fieldgroup-section-md-body" class="${BODY_RELATIONSHIP_COMFORTABLE} flex flex-col gap-6">field</div>
    </fieldset>

    <fieldset id="fieldgroup-section-md-desc" class="border-0 p-0 m-0 min-w-0">
      <legend class="w-full min-w-0">
        ${structuralClusterMarkup({
          id: 'cluster-section-md-desc',
          rhythm: 'comfortable',
          description: 'Section description.',
        })}
      </legend>
      <div id="fieldgroup-section-md-desc-body" class="${BODY_RELATIONSHIP_COMFORTABLE} flex flex-col gap-6">field</div>
    </fieldset>

    <fieldset id="fieldgroup-section-sm" class="border-0 p-0 m-0 min-w-0">
      <legend class="w-full min-w-0">
        ${structuralClusterMarkup({ id: 'cluster-section-sm', rhythm: 'compact' })}
      </legend>
      <div id="fieldgroup-section-sm-body" class="${BODY_RELATIONSHIP_COMPACT} flex flex-col gap-6">field</div>
    </fieldset>

    <fieldset id="legacy-ladder-section" class="border-0 p-0 m-0 min-w-0">
      <legend class="w-full min-w-0">
        ${structuralClusterMarkup({ id: 'cluster-legacy-section', rhythm: 'comfortable' })}
      </legend>
      <div id="legacy-ladder-section-body" class="mt-5">field</div>
    </fieldset>

    <fieldset id="legacy-ladder-subsection" class="border-0 p-0 m-0 min-w-0">
      <legend class="w-full min-w-0">
        ${structuralClusterMarkup({ id: 'cluster-legacy-subsection', rhythm: 'comfortable' })}
      </legend>
      <div id="legacy-ladder-subsection-body" class="mt-4">field</div>
    </fieldset>

    <fieldset id="legacy-ladder-compact" class="border-0 p-0 m-0 min-w-0">
      <legend class="w-full min-w-0">
        ${structuralClusterMarkup({ id: 'cluster-legacy-compact', rhythm: 'compact' })}
      </legend>
      <div id="legacy-ladder-compact-body" class="mt-3">field</div>
    </fieldset>

    <fieldset id="peer-heading-gap-compact" class="border-0 p-0 m-0 min-w-0">
      <legend class="w-full min-w-0">
        ${structuralClusterMarkup({ id: 'cluster-peer-compact', rhythm: 'compact' })}
      </legend>
      <div id="peer-heading-gap-compact-body" class="ui-field-group-body-relationship ui-form-heading-gap--peer-compact">field</div>
    </fieldset>

    <fieldset id="peer-heading-gap-comfortable" class="border-0 p-0 m-0 min-w-0">
      <legend class="w-full min-w-0">
        ${structuralClusterMarkup({ id: 'cluster-peer-comfortable', rhythm: 'comfortable' })}
      </legend>
      <div id="peer-heading-gap-comfortable-body" class="ui-field-group-body-relationship ui-form-heading-gap--peer-comfortable">field</div>
    </fieldset>

    <div id="nested-stack" class="${STACK_COMFORTABLE}">
      <fieldset id="parent-group" class="border-0 p-0 m-0 min-w-0">
        <legend class="w-full min-w-0">
          ${structuralClusterMarkup({ id: 'cluster-parent', rhythm: 'comfortable' })}
        </legend>
        <div class="${BODY_RELATIONSHIP_COMFORTABLE}">
          <div class="${STACK_COMFORTABLE}">
            <fieldset id="nested-subgroup" class="border-0 p-0 m-0 min-w-0">
              <legend class="w-full min-w-0">
                ${structuralClusterMarkup({ id: 'cluster-subgroup', rhythm: 'comfortable' })}
              </legend>
              <div id="nested-subgroup-body" class="${BODY_RELATIONSHIP_COMFORTABLE}">inner field</div>
            </fieldset>
            <div id="stack-sibling">sibling field</div>
          </div>
        </div>
      </fieldset>
    </div>

    <fieldset id="array-sronly-only" class="border-0 p-0 m-0">
      <legend class="sr-only">Hidden</legend>
      <div id="array-sronly-only-body">body</div>
    </fieldset>

    <fieldset id="array-sronly-hint" class="border-0 p-0 m-0 ${STACK_MD}">
      <legend class="sr-only">Hidden</legend>
      <div class="w-full min-w-0">
        <div class="text-style-caption">Visible hint</div>
      </div>
      <div id="array-sronly-hint-body">body</div>
    </fieldset>
  </body>
</html>`

type TailwindNode = {
  compile: (
    css: string,
    options: { base: string; from: string; onDependency: () => void },
  ) => Promise<{ build: (candidates: string[]) => string }>
}

function loadTailwindNode(): TailwindNode {
  const fromUi = createRequire(import.meta.url)
  const viteEntry = realpathSync(fromUi.resolve('@tailwindcss/vite'))
  const vitePackage = join(dirname(viteEntry), '..', 'package.json')
  return createRequire(vitePackage)('@tailwindcss/node') as TailwindNode
}

function px(value: string): number {
  return Number.parseFloat(value)
}

function near(actual: number, expected: number): void {
  expect(actual).toBeGreaterThanOrEqual(expected - 1)
  expect(actual).toBeLessThanOrEqual(expected + 1)
}

describe('field anatomy header→body spacing', () => {
  let browser: Browser
  let css: string

  beforeAll(async () => {
    const tailwind = loadTailwindNode()
    const compiler = await tailwind.compile(readFileSync(globalsPath, 'utf8'), {
      base: dirname(globalsPath),
      from: globalsPath,
      onDependency() {},
    })
    css = compiler.build([
      ...STACK_MD.split(' '),
      ...STACK_SM.split(' '),
      ...LEGEND_CONTENTS.split(' '),
      ...BODY_RELATIONSHIP_COMFORTABLE.split(' '),
      ...BODY_RELATIONSHIP_COMPACT.split(' '),
      ...STACK_COMFORTABLE.split(' '),
      'sr-only',
      ...LABEL_COPY.split(/\s+/),
      'data-field-presentation-size',
      'data-field-heading-cluster',
      'ui-field-legend',
      'ui-field-legend--section',
      'ui-field-legend--section--compact',
      'ui-field-description',
      'ui-field-description--section',
      'ui-field-group__heading',
      'ui-field-group-body-relationship',
      'ui-form-heading-gap--compact',
      'ui-form-heading-gap--comfortable',
      'ui-form-heading-gap--peer-compact',
      'ui-form-heading-gap--peer-comfortable',
      'text-style-caption',
      'gap-1',
      'gap-2',
      'gap-3',
      'gap-6',
      'mt-3',
      'mt-4',
      'mt-5',
      'ui-field-anatomy',
      'ui-field-anatomy--md',
      'ui-field-anatomy--sm',
      'ui-field-legend-body-gap--md',
      'ui-field-legend-body-gap',
      'flex',
      'flex-col',
      'border-0',
      'p-0',
      'm-0',
      'min-w-0',
      'w-full',
    ])
    browser = await launchHeadlessChromium()
  }, 180_000)

  afterAll(async () => {
    await browser?.close()
  })

  it('maps md/sm row gaps to the canonical header→body steps', async () => {
    const page = await browser.newPage()
    await page.setContent(PROBE_HTML)
    await page.addStyleTag({ content: css })

    const gaps = await page.evaluate(() => {
      const readGap = (id: string) => getComputedStyle(document.getElementById(id)!).rowGap
      return {
        md: readGap('array-labeled-md'),
        sm: readGap('array-labeled-sm'),
        fieldGroupArray: readGap('fieldgroup-array-md'),
        sronlyOnly: readGap('array-sronly-only'),
        sronlyHint: readGap('array-sronly-hint'),
      }
    })

    await page.close()

    expect(px(gaps.md)).toBe(6)
    expect(px(gaps.sm)).toBe(4)
    expect(px(gaps.fieldGroupArray)).toBe(6)
    expect(gaps.sronlyOnly).toBe('normal')
    expect(px(gaps.sronlyHint)).toBe(6)
  })

  it('measures header-bottom to body-top distance for labeled arrays and field-scale groups', async () => {
    const page = await browser.newPage()
    await page.setContent(PROBE_HTML)
    await page.addStyleTag({ content: css })

    const distances = await page.evaluate(() => {
      const distance = (headerSelector: string, bodyId: string) => {
        const header = document.querySelector(headerSelector)!
        const body = document.getElementById(bodyId)!
        return body.getBoundingClientRect().top - header.getBoundingClientRect().bottom
      }
      return {
        arrayMd: distance(
          '#array-labeled-md [data-field-presentation-size="md"]',
          'array-labeled-md-body',
        ),
        arraySm: distance(
          '#array-labeled-sm [data-field-presentation-size="sm"]',
          'array-labeled-sm-body',
        ),
        compositeMd: distance(
          '#composite-md [data-field-presentation-size="md"]',
          'composite-md-body',
        ),
        fieldGroupArray: distance(
          '#fieldgroup-array-md [data-field-presentation-size="md"]',
          'fieldgroup-array-md-body',
        ),
        sronlyOnly: distance('#array-sronly-only legend', 'array-sronly-only-body'),
        sronlyHintBand: distance(
          '#array-sronly-hint .text-style-caption',
          'array-sronly-hint-body',
        ),
      }
    })

    await page.close()

    expect(distances.arrayMd).toBeCloseTo(6, 0)
    expect(distances.arraySm).toBeCloseTo(4, 0)
    expect(distances.compositeMd).toBeCloseTo(6, 0)
    expect(distances.fieldGroupArray).toBeCloseTo(6, 0)
    expect(distances.sronlyOnly).toBeLessThan(2)
    expect(distances.sronlyHintBand).toBeCloseTo(6, 0)
  })

  it('applies 12px / 16px heading-gap tokens from cluster bottom to first field', async () => {
    const page = await browser.newPage()
    await page.setContent(PROBE_HTML)
    await page.addStyleTag({ content: css })

    const measurements = await page.evaluate(() => {
      const clusterToBody = (clusterId: string, bodyId: string) => {
        const cluster = document.getElementById(clusterId)!
        const body = document.getElementById(bodyId)!
        return body.getBoundingClientRect().top - cluster.getBoundingClientRect().bottom
      }
      return {
        comfortable: clusterToBody('cluster-section-md', 'fieldgroup-section-md-body'),
        comfortableWithDescription: clusterToBody(
          'cluster-section-md-desc',
          'fieldgroup-section-md-desc-body',
        ),
        compact: clusterToBody('cluster-section-sm', 'fieldgroup-section-sm-body'),
      }
    })

    await page.close()

    near(measurements.comfortable, HEADING_GAP_PX.comfortable)
    near(measurements.comfortableWithDescription, HEADING_GAP_PX.comfortable)
    near(measurements.compact, HEADING_GAP_PX.compact)
  })

  it('records legacy body margin ladder and peer-gap heading candidates', async () => {
    const page = await browser.newPage()
    await page.setContent(PROBE_HTML)
    await page.addStyleTag({ content: css })

    const measurements = await page.evaluate(() => {
      const marginTop = (bodyId: string) =>
        parseFloat(getComputedStyle(document.getElementById(bodyId)!).marginTop)
      const clusterToBody = (clusterId: string, bodyId: string) => {
        const cluster = document.getElementById(clusterId)!
        const body = document.getElementById(bodyId)!
        return body.getBoundingClientRect().top - cluster.getBoundingClientRect().bottom
      }
      return {
        legacySectionMargin: marginTop('legacy-ladder-section-body'),
        legacySubsectionMargin: marginTop('legacy-ladder-subsection-body'),
        legacyCompactMargin: marginTop('legacy-ladder-compact-body'),
        peerCompactCluster: clusterToBody('cluster-peer-compact', 'peer-heading-gap-compact-body'),
        peerComfortableCluster: clusterToBody(
          'cluster-peer-comfortable',
          'peer-heading-gap-comfortable-body',
        ),
      }
    })

    await page.close()

    near(measurements.legacySectionMargin, LEGACY_BODY_LADDER_MARGIN_PX.sectionComfortable)
    near(measurements.legacySubsectionMargin, LEGACY_BODY_LADDER_MARGIN_PX.subsectionComfortable)
    near(measurements.legacyCompactMargin, LEGACY_BODY_LADDER_MARGIN_PX.compact)
    near(measurements.peerCompactCluster, STACK_GAP_PX.compact)
    near(measurements.peerComfortableCluster, STACK_GAP_PX.comfortable)
  })

  it('keeps subgroup-to-sibling distance on the peer stack gap', async () => {
    const page = await browser.newPage()
    await page.setContent(PROBE_HTML)
    await page.addStyleTag({ content: css })

    const spacing = await page.evaluate(() => {
      const subgroup = document.getElementById('nested-subgroup')!
      const sibling = document.getElementById('stack-sibling')!
      return sibling.getBoundingClientRect().top - subgroup.getBoundingClientRect().bottom
    })

    await page.close()

    near(spacing, STACK_GAP_PX.comfortable)
  })

  it('keeps stack and legend-body tokens on fieldAnatomyHeaderBodyGapClasses', () => {
    expect(fieldAnatomyHeaderBodyGapClasses.md.stack).toBe('ui-field-anatomy--md')
    expect(fieldAnatomyHeaderBodyGapClasses.sm.stack).toBe('ui-field-anatomy--sm')
    expect(fieldAnatomyHeaderBodyGapClasses.md.bodyMarginTop).toBe('ui-field-legend-body-gap--md')
    expect(fieldAnatomyHeaderBodyGapClasses.sm.bodyMarginTop).toBe('ui-field-legend-body-gap--sm')
  })
})
