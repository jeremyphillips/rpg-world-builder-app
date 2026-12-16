import { createRequire } from 'node:module'
import { readFileSync, realpathSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import type { Browser } from 'playwright'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import {
  fieldLabelVerticalGeometryCompliant,
  NEGATIVE_COPY_LABEL_BAND_PROBE,
} from './form-composition-label-band.lib'
import { FORM_COMPOSITION_EXPECTED_PX } from '../../storybook/form-composition-geometry.expected'
import { launchHeadlessChromium } from '../../test-utils/launch-headless-chromium.lib'
import { fieldLabelContentClusterClasses, fieldLabelVariants } from './field.variants'

const globalsPath = join(dirname(fileURLToPath(import.meta.url)), '../../styles/globals.css')
const labelBase = fieldLabelVariants()
const labelCopy = fieldLabelVariants({ copy: true })
const labelInlineSwitch = fieldLabelVariants({ placement: 'inlineSwitch' })
const cluster = fieldLabelContentClusterClasses

const TOLERANCE_PX = 1

function near(actual: number, expected: number) {
  expect(Math.abs(actual - expected)).toBeLessThanOrEqual(TOLERANCE_PX)
}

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

describe('form composition spacing guards (phase 3)', () => {
  let browser: Browser
  let css: string

  beforeAll(async () => {
    browser = await launchHeadlessChromium()
    const node = loadTailwindNode()
    const globals = readFileSync(globalsPath, 'utf8')
    const compiled = await node.compile(globals, {
      base: dirname(globalsPath),
      from: globalsPath,
      onDependency: () => {},
    })
    css = await compiled.build([
      'ui-field',
      'ui-field-anatomy--md',
      'ui-field-anatomy--sm',
      'ui-form-heading-row',
      'ui-form-heading-row--field',
      'ui-form-heading-row__name',
      'ui-field-label__cluster',
    ])
  })

  afterAll(async () => {
    await browser?.close()
  })

  it('applies spec region gap on ui-field and field anatomy hosts', async () => {
    const page = await browser.newPage()
    await page.setContent(`<!doctype html><body>
      <div id="field-md" class="ui-field ui-field-anatomy--md">
        <div id="a">Label</div><div id="b">Control</div>
      </div>
      <div id="field-sm" class="ui-field ui-field-anatomy--sm">
        <div id="c">Label</div><div id="d">Control</div>
      </div>
    </body>`)
    await page.addStyleTag({ content: css })

    const gaps = await page.evaluate(() => ({
      comfortable: parseFloat(getComputedStyle(document.getElementById('field-md')!).rowGap),
      compact: parseFloat(getComputedStyle(document.getElementById('field-sm')!).rowGap),
    }))
    await page.close()

    near(gaps.comfortable, FORM_COMPOSITION_EXPECTED_PX.comfortable.regionGap)
    near(gaps.compact, FORM_COMPOSITION_EXPECTED_PX.compact.regionGap)
  })

  it('keeps copy and default placement typography free of vertical geometry', async () => {
    const page = await browser.newPage()
    await page.setContent(`<!doctype html><body>
      <div data-field-presentation-size="md">
        <span id="copy" class="${labelCopy}">Hit die</span>
        <label id="default" class="${labelBase}">Alignment</label>
        <span id="line" class="${cluster}"><span class="${labelCopy}">Primary</span></span>
        <label id="switch" class="${labelInlineSwitch}">Switch</label>
      </div>
      <span id="negative-copy-band" data-field-presentation-size="md" class="${labelCopy}" style="min-height: 22px">Bad</span>
    </body>`)
    await page.addStyleTag({ content: css })

    const heights = await page.evaluate(() => {
      const minH = (id: string) =>
        parseFloat(getComputedStyle(document.getElementById(id)!).minHeight)
      return {
        copy: minH('copy'),
        defaultLabel: minH('default'),
        cluster: minH('line'),
        inlineSwitch: minH('switch'),
        negativeCopy: minH('negative-copy-band'),
      }
    })
    await page.close()

    expect(
      fieldLabelVerticalGeometryCompliant({ role: 'copyOrDefault', minHeightPx: heights.copy }),
    ).toBe(true)
    expect(
      fieldLabelVerticalGeometryCompliant({
        role: 'copyOrDefault',
        minHeightPx: heights.defaultLabel,
      }),
    ).toBe(true)
    expect(
      fieldLabelVerticalGeometryCompliant({
        role: 'cluster',
        minHeightPx: heights.cluster,
        expectedBandPx: FORM_COMPOSITION_EXPECTED_PX.comfortable.labelBand,
      }),
    ).toBe(true)
    expect(
      fieldLabelVerticalGeometryCompliant({
        role: 'inlineSwitch',
        minHeightPx: heights.inlineSwitch,
      }),
    ).toBe(true)
    expect(
      fieldLabelVerticalGeometryCompliant({
        role: 'copyOrDefault',
        minHeightPx: heights.negativeCopy,
      }),
    ).toBe(false)
    expect(fieldLabelVerticalGeometryCompliant(NEGATIVE_COPY_LABEL_BAND_PROBE)).toBe(false)
  })

  it('does not apply label band min-height on form heading row name slot', async () => {
    const page = await browser.newPage()
    await page.setContent(`<!doctype html><body>
      <div class="ui-form-heading-row ui-form-heading-row--field">
        <div class="ui-form-heading-row__name" id="heading-name"><span id="heading-cluster" class="${cluster}"><span class="${labelCopy}">Alternative</span></span></div>
      </div>
    </body>`)
    await page.addStyleTag({ content: css })

    const heights = await page.evaluate(() => {
      const minH = (id: string) => {
        const raw = getComputedStyle(document.getElementById(id)!).minHeight
        if (raw === 'auto' || raw === '') return 0
        return parseFloat(raw) || 0
      }
      return {
        nameSlot: minH('heading-name'),
        cluster: minH('heading-cluster'),
      }
    })
    await page.close()

    expect(heights.nameSlot).toBe(0)
    expect(
      fieldLabelVerticalGeometryCompliant({
        role: 'cluster',
        minHeightPx: heights.cluster,
        expectedBandPx: FORM_COMPOSITION_EXPECTED_PX.comfortable.labelBand,
      }),
    ).toBe(true)
  })
})
