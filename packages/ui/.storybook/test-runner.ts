import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

import {
  assertResolvedOwnerIconSizes,
  collectIconGeometryCensus,
  snapshotIconGeometryCensus,
} from '@rpg/config/storybook/icon-geometry-census'
import type { Page } from '@playwright/test'
import { getStoryContext, type TestRunnerConfig } from '@storybook/test-runner'

import {
  FORM_COMPOSITION_GEOMETRY_DEFERRED_TAG,
  FORM_COMPOSITION_GEOMETRY_TAG,
} from '../src/storybook/form-anatomy-regression-inventory'
import type { FormCompositionGeometryReport } from '../src/storybook/form-composition-geometry'

const PARITY_OUTPUT_DIR = join(process.cwd(), '.tmp/control-parity/current')

function sanitizeFileName(id: string) {
  return id.replace(/[^a-zA-Z0-9._-]+/g, '_')
}

async function snapshotControlParity(page: Page, storyId: string) {
  const sample = page.locator('[data-semantic-class-target]').first()
  const target =
    (await sample.count()) > 0 ? sample : page.locator('button, input, select, textarea').first()

  if ((await target.count()) === 0) return

  const styles = await target.evaluate((el) => {
    const computed = getComputedStyle(el)
    const svg = el.querySelector('svg')
    const svgStyle = svg ? getComputedStyle(svg) : null
    return {
      height: computed.height,
      width: computed.width,
      paddingInline: computed.paddingInline,
      paddingBlock: computed.paddingBlock,
      gap: computed.gap,
      fontSize: computed.fontSize,
      lineHeight: computed.lineHeight,
      color: computed.color,
      backgroundColor: computed.backgroundColor,
      borderColor: computed.borderTopColor,
      boxShadow: computed.boxShadow,
      svgWidth: svgStyle?.width ?? null,
      svgHeight: svgStyle?.height ?? null,
    }
  })

  mkdirSync(PARITY_OUTPUT_DIR, { recursive: true })
  writeFileSync(
    join(PARITY_OUTPUT_DIR, `${sanitizeFileName(storyId)}.json`),
    `${JSON.stringify(styles, null, 2)}\n`,
  )
}

const COMPOSITION_GEOMETRY_OUTPUT_DIR = join(
  process.cwd(),
  '.tmp/form-composition-geometry/current',
)

/** Report mode by default; `FORM_COMPOSITION_GEOMETRY_ENFORCE=1` fails stories with geometry failures. */
async function recordFormCompositionGeometry(page: Page, storyId: string, tags: string[]) {
  const report = await page.evaluate(
    () =>
      (window as { __formCompositionGeometry?: FormCompositionGeometryReport })
        .__formCompositionGeometry ?? null,
  )
  if (!report) {
    throw new Error(`${storyId}: form composition geometry probe did not run`)
  }

  mkdirSync(COMPOSITION_GEOMETRY_OUTPUT_DIR, { recursive: true })
  writeFileSync(
    join(COMPOSITION_GEOMETRY_OUTPUT_DIR, `${sanitizeFileName(storyId)}.json`),
    `${JSON.stringify(report, null, 2)}\n`,
  )

  const enforce =
    process.env.FORM_COMPOSITION_GEOMETRY_ENFORCE === '1' &&
    tags.includes(FORM_COMPOSITION_GEOMETRY_TAG) &&
    !tags.includes(FORM_COMPOSITION_GEOMETRY_DEFERRED_TAG)
  if (enforce && report.failures > 0) {
    const lines = report.results
      .filter((result) => !result.pass)
      .map((result) => `  ${result.fixture} ${result.check}: ${result.detail}`)
    throw new Error(`${storyId}: ${report.failures} geometry failure(s)\n${lines.join('\n')}`)
  }
}

const config: TestRunnerConfig = {
  tags: {
    exclude: ['storybook-test-runner-skip', 'phase-7-building-flows'],
  },
  async postVisit(page, context) {
    // test-runner 0.24.4: context.tags is undefined in postVisit — always use story context.
    const storyContext = await getStoryContext(page, context)
    const tags = storyContext.tags ?? []
    // Record parity even when smoke a11y failed (e.g. pre-existing color-contrast on ClassReference).
    if (tags.includes('control-parity')) {
      await snapshotControlParity(page, context.id)
    }
    if (context.hasFailure) return
    if (tags.includes(FORM_COMPOSITION_GEOMETRY_TAG)) {
      await recordFormCompositionGeometry(page, context.id, tags)
    }
    const census = await collectIconGeometryCensus(page)
    assertResolvedOwnerIconSizes(census)
    snapshotIconGeometryCensus(census)
  },
}

export default config
