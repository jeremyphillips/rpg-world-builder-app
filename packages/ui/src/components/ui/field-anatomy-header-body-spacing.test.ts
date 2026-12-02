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
  resolveFieldScaleLegendBodyMargin,
} from './field.variants'
import { launchHeadlessChromium } from '../../test-utils/launch-headless-chromium.lib'

const globalsPath = join(dirname(fileURLToPath(import.meta.url)), '../../styles/globals.css')

const STACK_MD = fieldAnatomyStackVariants({ size: 'md' })
const STACK_SM = fieldAnatomyStackVariants({ size: 'sm' })
const LEGEND_CONTENTS = fieldSetInFlowLegendClasses
const LABEL_COPY = fieldLabelVariants({ copy: true })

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
      <legend class="w-full min-w-0">
        <span data-field-presentation-size="md" class="${LABEL_COPY}">Grants</span>
      </legend>
      <div id="fieldgroup-array-md-body" class="${resolveFieldScaleLegendBodyMargin('md')} flex flex-col gap-6">field</div>
    </fieldset>

    <fieldset id="fieldgroup-section-md" class="border-0 p-0 m-0 min-w-0">
      <legend class="w-full min-w-0 ui-field-legend ui-field-legend--section">Section</legend>
      <div id="fieldgroup-section-md-body" class="mt-5 flex flex-col gap-6">field</div>
    </fieldset>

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
      'sr-only',
      ...LABEL_COPY.split(/\s+/),
      'data-field-presentation-size',
      'ui-field-legend',
      'ui-field-legend--section',
      'text-style-caption',
      'gap-3',
      'gap-6',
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

  it('measures header-bottom to body-top distance for labeled arrays and FieldGroup tiers', async () => {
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
        fieldGroupSection: distance('#fieldgroup-section-md legend', 'fieldgroup-section-md-body'),
        fieldGroupArray: distance('#fieldgroup-array-md legend', 'fieldgroup-array-md-body'),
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
    expect(distances.fieldGroupSection).toBeGreaterThanOrEqual(18)
    expect(distances.fieldGroupArray).toBeCloseTo(6, 0)
    expect(distances.sronlyOnly).toBeLessThan(2)
    expect(distances.sronlyHintBand).toBeCloseTo(6, 0)
  })

  it('keeps stack and label-region tokens on fieldAnatomyHeaderBodyGapClasses', () => {
    expect(fieldAnatomyHeaderBodyGapClasses.md.stack).toBe('ui-field-anatomy--md')
    expect(fieldAnatomyHeaderBodyGapClasses.sm.stack).toBe('ui-field-anatomy--sm')
    expect(fieldAnatomyHeaderBodyGapClasses.md.labelRegionBottom).toBe('ui-field-label-region--md')
    expect(fieldAnatomyHeaderBodyGapClasses.sm.labelRegionBottom).toBe('ui-field-label-region--sm')
    expect(fieldAnatomyHeaderBodyGapClasses.md.bodyMarginTop).toBe('ui-field-legend-body-gap--md')
    expect(fieldAnatomyHeaderBodyGapClasses.sm.bodyMarginTop).toBe('ui-field-legend-body-gap--sm')
  })
})
