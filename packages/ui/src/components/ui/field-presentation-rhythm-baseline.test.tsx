import { createRequire } from 'node:module'
import { readFileSync, realpathSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { render, screen } from '@testing-library/react'
import type { Browser } from 'playwright'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { CompositeGroup } from '../../form/presentation/composite-group.client'
import { launchHeadlessChromium } from '../../test-utils/launch-headless-chromium.lib'
import { FieldGroup } from './field-group'
import { FieldLabelRegion, FieldMessageRegion } from './field-anatomy-regions'
import { OptionalFieldDisclosure } from './optional-field-disclosure.client'
import { SwitchField } from './switch-field'
import { TextField } from './text-field'
import {
  fieldAnatomyStackVariants,
  fieldHintTypographyVariants,
  fieldInlineToggleRowClasses,
  fieldLabelHintStackClasses,
  fieldLabelRegionVariants,
  fieldLabelTypographyVariants,
  fieldLabelVariants,
  fieldMessageRegionVariants,
  fieldStackRhythmVariants,
  fieldSupportingTypographyVariants,
  resolveFieldGroupBodyGap,
  resolveFieldGroupLegendClassName,
} from './field.variants'

const here = dirname(fileURLToPath(import.meta.url))
const globalsPath = join(here, '../../styles/globals.css')

/**
 * E4 — pre-migration computed rhythm baselines (Phase remediation-baseline).
 * Slice H compares post-migration rects and font sizes against these with ≤1px tolerance.
 */
const E4_ANATOMY_STACK_GAP_PX = { sm: 4, md: 6, lg: 6 } as const
const E4_LABEL_HINT_STACK_GAP_PX = 2
const E4_MESSAGE_REGION_TOP_PADDING_PX = 6
const E4_LABEL_FONT_PX = { sm: 13, md: 15, lg: 16 } as const
const E4_HINT_FONT_PX = { sm: 12, md: 14 } as const
const E4_SUPPORTING_FONT_PX = { sm: 13, md: 15, lg: 16 } as const
const E4_LABEL_MIN_HEIGHT_PX = { sm: 16, md: 22, lg: 22, inlineSwitch: 20 } as const
const E4_STACK_RHYTHM_GAP_PX = { compact: 16, comfortable: 24 } as const
const E4_INLINE_TOGGLE_ROW_GAP_PX = 8
const E4_FIELD_GROUP_SECTION_BODY_MARGIN_TOP_PX = 20
/** Legend `mb-5` plus body `mt-5` (section tier, comfortable rhythm). */
const E4_FIELD_GROUP_SECTION_LEGEND_BODY_DISTANCE_PX = 40

const TOLERANCE_PX = 1

const stackSm = fieldAnatomyStackVariants({ size: 'sm' })
const stackMd = fieldAnatomyStackVariants({ size: 'md' })
const stackLg = fieldAnatomyStackVariants({ size: 'lg' })
const labelSm = fieldLabelVariants({ size: 'sm' })
const labelMd = fieldLabelVariants({ size: 'md' })
const labelLg = fieldLabelVariants({ size: 'lg' })
const labelInlineSwitch = fieldLabelVariants({ size: 'md', placement: 'inlineSwitch' })
const labelTypoSm = fieldLabelTypographyVariants({ size: 'sm' })
const labelTypoMd = fieldLabelTypographyVariants({ size: 'md' })
const labelTypoLg = fieldLabelTypographyVariants({ size: 'lg' })
const hintSm = fieldHintTypographyVariants({ size: 'sm' })
const hintMd = fieldHintTypographyVariants({ size: 'md' })
const supportingMd = fieldSupportingTypographyVariants({ size: 'md' })
const supportingSm = fieldSupportingTypographyVariants({ size: 'sm' })
const labelRegionMd = fieldLabelRegionVariants({ size: 'md' })
const labelRegionSm = fieldLabelRegionVariants({ size: 'sm' })
const messageRegionMd = fieldMessageRegionVariants({ size: 'md' })
const stackRhythmCompact = fieldStackRhythmVariants({ rhythm: 'compact' })
const stackRhythmComfortable = fieldStackRhythmVariants({ rhythm: 'comfortable' })
const fieldGroupSectionBody = resolveFieldGroupBodyGap({ size: 'section', rhythm: 'comfortable' })
const fieldGroupSectionLegend = resolveFieldGroupLegendClassName({ size: 'section' })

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

function parsePx(value: string): number {
  return Number.parseFloat(value)
}

function near(actual: number, expected: number, tolerance = TOLERANCE_PX): void {
  expect(actual).toBeGreaterThanOrEqual(expected - tolerance)
  expect(actual).toBeLessThanOrEqual(expected + tolerance)
}

describe('field presentation rhythm baseline (E4)', () => {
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
      ...stackSm.split(/\s+/),
      ...stackMd.split(/\s+/),
      ...stackLg.split(/\s+/),
      ...labelSm.split(/\s+/),
      ...labelMd.split(/\s+/),
      ...labelLg.split(/\s+/),
      ...labelInlineSwitch.split(/\s+/),
      ...labelTypoSm.split(/\s+/),
      ...labelTypoMd.split(/\s+/),
      ...labelTypoLg.split(/\s+/),
      ...hintSm.split(/\s+/),
      ...hintMd.split(/\s+/),
      ...supportingSm.split(/\s+/),
      ...supportingMd.split(/\s+/),
      ...labelRegionMd.split(/\s+/),
      ...labelRegionSm.split(/\s+/),
      ...messageRegionMd.split(/\s+/),
      ...stackRhythmCompact.split(/\s+/),
      ...stackRhythmComfortable.split(/\s+/),
      fieldGroupSectionBody,
      ...fieldGroupSectionLegend.split(/\s+/),
      fieldLabelHintStackClasses,
      fieldInlineToggleRowClasses,
      'flex',
      'flex-col',
      'min-w-0',
      'h-5',
      'shrink-0',
      'items-center',
      'border-0',
      'p-0',
      'm-0',
      'w-full',
      'contents',
      'ui-field-hint',
      'ui-field-label',
      'ui-field-label--placement-inlineSwitch',
      'text-style-field-section-description',
      'text-style-field-hint',
      'text-style-field-hint--sm',
      'text-style-field-hint--md',
      'text-style-field-label',
      'text-style-field-label--sm',
      'text-style-field-label--md',
      'text-style-field-label--lg',
      'text-style-field-supporting',
      'text-style-field-supporting--sm',
      'text-style-field-supporting--md',
      'text-style-field-legend',
      'text-style-field-legend--section',
      'mb-5',
      'mt-4',
      'mt-5',
      'gap-2',
      'gap-0.5',
      'gap-3',
      'gap-4',
      'gap-6',
      'pb-1',
      'pb-1.5',
      'pt-1.5',
    ])
    browser = await launchHeadlessChromium()
  }, 180_000)

  afterAll(async () => {
    await browser?.close()
  })

  it('records label → control stack gap (fieldAnatomyStackVariants)', async () => {
    const page = await browser.newPage()
    await page.setContent(`<!doctype html><body>
      <div id="stack-sm" class="${stackSm}"><div id="a">L</div><div id="b">C</div></div>
      <div id="stack-md" class="${stackMd}"><div id="c">L</div><div id="d">C</div></div>
      <div id="stack-lg" class="${stackLg}"><div id="e">L</div><div id="f">C</div></div>
    </body>`)
    await page.addStyleTag({ content: css })

    const gaps = await page.evaluate(() => ({
      sm: getComputedStyle(document.getElementById('stack-sm')!).rowGap,
      md: getComputedStyle(document.getElementById('stack-md')!).rowGap,
      lg: getComputedStyle(document.getElementById('stack-lg')!).rowGap,
    }))
    await page.close()

    near(parsePx(gaps.sm), E4_ANATOMY_STACK_GAP_PX.sm)
    near(parsePx(gaps.md), E4_ANATOMY_STACK_GAP_PX.md)
    near(parsePx(gaps.lg), E4_ANATOMY_STACK_GAP_PX.lg)
  })

  it('records label min-height band on ui-field-label tiers', async () => {
    const page = await browser.newPage()
    await page.setContent(`<!doctype html><body>
      <label id="label-sm" class="${labelSm}"><span>Sm</span></label>
      <label id="label-md" class="${labelMd}"><span>Md</span></label>
      <label id="label-lg" class="${labelLg}"><span>Lg</span></label>
      <label id="label-switch" class="${labelInlineSwitch}"><span>Switch</span></label>
    </body>`)
    await page.addStyleTag({ content: css })

    const heights = await page.evaluate(() => {
      const minH = (id: string) =>
        parseFloat(getComputedStyle(document.getElementById(id)!).minHeight)
      return {
        sm: minH('label-sm'),
        md: minH('label-md'),
        lg: minH('label-lg'),
        inlineSwitch: minH('label-switch'),
      }
    })
    await page.close()

    near(heights.sm, E4_LABEL_MIN_HEIGHT_PX.sm)
    near(heights.md, E4_LABEL_MIN_HEIGHT_PX.md)
    near(heights.lg, E4_LABEL_MIN_HEIGHT_PX.lg)
    near(heights.inlineSwitch, E4_LABEL_MIN_HEIGHT_PX.inlineSwitch)
  })

  it('records hint and summary (supporting) font-size ladder', async () => {
    const page = await browser.newPage()
    await page.setContent(`<!doctype html><body>
      <span id="label-sm" class="${labelTypoSm}">Label</span>
      <span id="label-md" class="${labelTypoMd}">Label</span>
      <span id="label-lg" class="${labelTypoLg}">Label</span>
      <span id="hint-sm" class="${hintSm}">Hint</span>
      <span id="hint-md" class="${hintMd}">Hint</span>
      <span id="support-sm" class="${supportingSm}">Summary</span>
      <span id="support-md" class="${supportingMd}">Summary</span>
    </body>`)
    await page.addStyleTag({ content: css })

    const sizes = await page.evaluate(() => {
      const font = (id: string) =>
        parseFloat(getComputedStyle(document.getElementById(id)!).fontSize)
      return {
        labelSm: font('label-sm'),
        labelMd: font('label-md'),
        labelLg: font('label-lg'),
        hintSm: font('hint-sm'),
        hintMd: font('hint-md'),
        supportSm: font('support-sm'),
        supportMd: font('support-md'),
      }
    })
    await page.close()

    near(sizes.labelSm, E4_LABEL_FONT_PX.sm)
    near(sizes.labelMd, E4_LABEL_FONT_PX.md)
    near(sizes.labelLg, E4_LABEL_FONT_PX.lg)
    near(sizes.hintSm, E4_HINT_FONT_PX.sm)
    near(sizes.hintMd, E4_HINT_FONT_PX.md)
    near(sizes.supportSm, E4_SUPPORTING_FONT_PX.sm)
    near(sizes.supportMd, E4_SUPPORTING_FONT_PX.md)
    expect(sizes.supportMd).toBe(sizes.labelMd)
  })

  it('contrasts message region anatomy padding vs rhythm shell', async () => {
    const page = await browser.newPage()
    await page.setContent(`<!doctype html><body>
      <div id="anatomy-empty" class="${messageRegionMd.split(/\s+/).join(' ')}"></div>
      <div id="anatomy-filled" class="${messageRegionMd.split(/\s+/).join(' ')}">
        <p class="${hintMd}">Below control</p>
      </div>
      <div id="rhythm-filled" class="min-w-0">
        <p class="${hintMd}">Rhythm track</p>
      </div>
      <div class="${stackMd}" id="flat-md">
        <div class="${labelRegionMd}" id="flat-label-region">
          <label class="${labelMd}">Name</label>
        </div>
        <div id="flat-control"><input style="height:32px;width:120px" /></div>
        <div class="${messageRegionMd}" id="flat-message">
          <p class="${hintMd}">Helper</p>
        </div>
      </div>
    </body>`)
    await page.addStyleTag({ content: css })

    const spacing = await page.evaluate(() => {
      const height = (id: string) => document.getElementById(id)!.getBoundingClientRect().height
      const paddingTop = (id: string) =>
        parseFloat(getComputedStyle(document.getElementById(id)!).paddingTop)
      const gap = (id: string) => parseFloat(getComputedStyle(document.getElementById(id)!).rowGap)
      const distance = (fromId: string, toId: string) => {
        const from = document.getElementById(fromId)!
        const to = document.getElementById(toId)!
        return to.getBoundingClientRect().top - from.getBoundingClientRect().bottom
      }
      return {
        emptyAnatomyHeight: height('anatomy-empty'),
        filledAnatomyPaddingTop: paddingTop('anatomy-filled'),
        rhythmPaddingTop: paddingTop('rhythm-filled'),
        flatStackGap: gap('flat-md'),
        labelToControl: distance('flat-label-region', 'flat-control'),
      }
    })
    await page.close()

    expect(spacing.emptyAnatomyHeight).toBeLessThanOrEqual(TOLERANCE_PX)
    near(spacing.filledAnatomyPaddingTop, E4_MESSAGE_REGION_TOP_PADDING_PX)
    expect(spacing.rhythmPaddingTop).toBeLessThanOrEqual(TOLERANCE_PX)
    near(spacing.flatStackGap, E4_ANATOMY_STACK_GAP_PX.md)
    near(spacing.labelToControl, E4_ANATOMY_STACK_GAP_PX.md)
  })

  it('records wrapped label→hint stack and field stack rhythm', async () => {
    const page = await browser.newPage()
    await page.setContent(`<!doctype html><body>
      <div id="label-hint-wrap" class="${fieldLabelHintStackClasses}">
        <label class="${labelMd}">Label</label>
        <p class="${hintMd}">Hint below label</p>
      </div>
      <div id="sibling-stack-compact" class="flex flex-col ${stackRhythmCompact}">
        <div>a</div><div>b</div>
      </div>
      <div id="sibling-stack-comfortable" class="flex flex-col ${stackRhythmComfortable}">
        <div>a</div><div>b</div>
      </div>
    </body>`)
    await page.addStyleTag({ content: css })

    const rhythm = await page.evaluate(() => {
      const rowGap = (id: string) =>
        parseFloat(getComputedStyle(document.getElementById(id)!).rowGap)
      const labelHint = () => {
        const wrap = document.getElementById('label-hint-wrap')!
        const label = wrap.querySelector('label')!
        const hint = wrap.querySelector('p')!
        return hint.getBoundingClientRect().top - label.getBoundingClientRect().bottom
      }
      return {
        labelHintStackGap: rowGap('label-hint-wrap'),
        labelHintDistance: labelHint(),
        compact: rowGap('sibling-stack-compact'),
        comfortable: rowGap('sibling-stack-comfortable'),
      }
    })
    await page.close()

    near(rhythm.labelHintStackGap, E4_LABEL_HINT_STACK_GAP_PX)
    near(rhythm.labelHintDistance, E4_LABEL_HINT_STACK_GAP_PX)
    near(rhythm.compact, E4_STACK_RHYTHM_GAP_PX.compact)
    near(rhythm.comfortable, E4_STACK_RHYTHM_GAP_PX.comfortable)
  })

  it('records inline toggle row gap beside switch control column', async () => {
    const page = await browser.newPage()
    await page.setContent(
      `<!doctype html><body>
      <div id="toggle-row" class="${fieldInlineToggleRowClasses}">
        <div class="flex h-5 shrink-0 items-center"><span id="switch">○</span></div>
        <motion-div class="${fieldLabelHintStackClasses}" id="text-col">
          <label class="${labelInlineSwitch}">Toggle</label>
        </motion-div>
      </div>
    </body>`.replace('motion-div', 'div'),
    )
    await page.addStyleTag({ content: css })

    const inlineToggle = await page.evaluate(() => {
      const row = document.getElementById('toggle-row')!
      return {
        columnGap: parseFloat(getComputedStyle(row).columnGap),
        switchBand: parseFloat(getComputedStyle(row.firstElementChild as HTMLElement).height),
      }
    })
    await page.close()

    near(inlineToggle.columnGap, E4_INLINE_TOGGLE_ROW_GAP_PX)
    near(inlineToggle.switchBand, 20)
  })

  it('records grouped fieldset legend → body margin (section tier)', async () => {
    const page = await browser.newPage()
    await page.setContent(
      `<!doctype html><body>
      <fieldset class="border-0 p-0 m-0 min-w-0">
        <legend class="w-full min-w-0 ${fieldGroupSectionLegend}">
          <span class="${labelTypoMd}">Character basics</span>
        </legend>
        <div id="section-body" class="${fieldGroupSectionBody} flex flex-col gap-6">
          <motion-div>field</motion-div>
        </div>
      </fieldset>
    </body>`.replaceAll('motion-div', 'div'),
    )
    await page.addStyleTag({ content: css })

    const group = await page.evaluate(() => {
      const legend = document.querySelector('legend span')!
      const body = document.getElementById('section-body')!
      const marginTop = parseFloat(getComputedStyle(body).marginTop)
      const legendBodyDistance =
        body.getBoundingClientRect().top - legend.getBoundingClientRect().bottom
      return { marginTop, legendBodyDistance }
    })
    await page.close()

    near(group.marginTop, E4_FIELD_GROUP_SECTION_BODY_MARGIN_TOP_PX)
    near(group.legendBodyDistance, E4_FIELD_GROUP_SECTION_LEGEND_BODY_DISTANCE_PX)
  })

  it('keeps composite group and FieldGroup on md anatomy stack tokens', () => {
    render(
      <CompositeGroup heading={{ label: 'Scores', hint: 'Reorder rows.' }}>
        <div>body</div>
      </CompositeGroup>,
    )
    const compositeFieldset = screen.getByText('Scores').closest('fieldset')
    expect(compositeFieldset).toHaveClass(...stackMd.split(/\s+/))

    render(
      <FieldGroup legend="Defenses" hint="Armor and saves.">
        <TextField id="ac" label="AC" />
      </FieldGroup>,
    )
    const groupFieldset = screen.getByRole('group', { name: /Defenses/ })
    expect(groupFieldset.querySelector(`[class~="${fieldGroupSectionBody}"]`)).toBeTruthy()
    expect(screen.getByText('Armor and saves.')).toHaveClass('text-style-field-section-description')
  })

  it('keeps empty message tracks and optional disclosure on rhythm spacing', () => {
    const { container: emptyMessage } = render(
      <div className={stackMd}>
        <FieldLabelRegion size="md">
          <label className={labelMd}>Name</label>
        </FieldLabelRegion>
        <FieldMessageRegion size="md" spacing="anatomy" />
      </div>,
    )
    const emptyRegion = emptyMessage.querySelector('[data-field-message-region]')
    expect(emptyRegion).toBeTruthy()
    expect(emptyRegion).toHaveClass(...messageRegionMd.split(/\s+/))
    expect(emptyRegion?.childElementCount).toBe(0)

    const { container: disclosure } = render(
      <OptionalFieldDisclosure
        controlId="opt"
        fieldLabel="Optional"
        addLabel="Add"
        addAccessibleName="Add"
        removeLabel="Remove"
        removeAccessibleName="Remove"
        open
        labeled
        hint="Guidance."
        onOpenChange={() => undefined}
        onRemove={() => undefined}
      >
        {null}
      </OptionalFieldDisclosure>,
    )
    const rhythmRegion = disclosure.querySelector('[data-field-message-region]')
    expect(rhythmRegion).toBeTruthy()
    expect(rhythmRegion?.className).not.toContain('has-[*]:pt-')
    expect(screen.getByText('Guidance.')).toHaveClass('ui-field-hint')
  })

  it('stacks switch-field inline label and hint with E4 structure classes', () => {
    const hint = 'Cap level.'
    render(<SwitchField id="cap" label="Level cap" hint={hint} />)
    const label = screen.getByText('Level cap').closest('label')
    expect(label).toHaveClass('ui-field-label', 'ui-field-label--placement-inlineSwitch')
    const textColumn = label?.parentElement?.parentElement
    expect(textColumn).toHaveClass(...fieldLabelHintStackClasses.split(/\s+/))
    expect(textColumn?.parentElement).toHaveClass(...fieldInlineToggleRowClasses.split(/\s+/))
    expect(screen.getByText(hint)).toHaveClass('ui-field-hint')
  })
})
