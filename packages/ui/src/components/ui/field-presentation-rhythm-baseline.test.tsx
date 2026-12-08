import { createRequire } from 'node:module'
import { readFileSync, realpathSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { render, screen } from '@testing-library/react'
import type { Browser } from 'playwright'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { FormProvider, useForm } from 'react-hook-form'

import { FormItems } from '../../form/containers/form-items.client'
import type { FormItem } from '../../form/field-config'
import { FormRhythmStack, FormSectionProvider } from '../../form/context/form-section.context'
import { CompositeGroup } from '../../form/presentation/composite-group.client'
import { launchHeadlessChromium } from '../../test-utils/launch-headless-chromium.lib'
import { Field } from './field.client'
import { FieldGroup } from './field-group'
import { FieldLayout } from './field-layout'
import { FormField } from './form-field'
import { SwitchField } from './switch-field'
import { TextField } from './text-field'
import { fieldControlBandVariants } from './field-control-band.variants'
import {
  fieldAnatomyStackVariants,
  fieldInlineSwitchControlColumnClasses,
  fieldInlineToggleRowClasses,
  fieldLabelHintStackClasses,
  fieldLabelRegionVariants,
  fieldLabelVariants,
  fieldMessageRegionVariants,
  fieldSettingsRowClasses,
  fieldStackRhythmVariants,
  resolveFieldGroupBodyRelationshipClassName,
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
const E4_CONTROL_TO_MESSAGE_GAP_PX = { sm: 4, md: 6, lg: 6 } as const
const E4_LABEL_FONT_PX = { sm: 13, md: 15, lg: 16 } as const
const E4_HINT_FONT_PX = { sm: 12, md: 14 } as const
const E4_SUPPORTING_FONT_PX = { sm: 13, md: 15, lg: 16 } as const
const E4_LABEL_MIN_HEIGHT_PX = { sm: 16, md: 22, lg: 22, inlineSwitch: 20 } as const
const E4_STACK_RHYTHM_GAP_PX = { compact: 16, comfortable: 24 } as const
const E4_INLINE_TOGGLE_ROW_GAP_PX = 8
const E4_FIELD_GROUP_SECTION_BODY_MARGIN_TOP_PX = 16
const E4_FIELD_GROUP_SECTION_LEGEND_BODY_DISTANCE_PX = 16

const TOLERANCE_PX = 1

const stackSm = fieldAnatomyStackVariants({ size: 'sm' })
const stackMd = fieldAnatomyStackVariants({ size: 'md' })
const stackLg = fieldAnatomyStackVariants({ size: 'lg' })
const labelBase = fieldLabelVariants()
const labelCopy = fieldLabelVariants({ copy: true })
const labelInlineSwitch = fieldLabelVariants({ placement: 'inlineSwitch' })
const hintBlock = 'ui-field-hint'
const summaryBlock = 'ui-field-summary'
const headingRegionMd = fieldLabelRegionVariants()
const messageRegionMd = fieldMessageRegionVariants()
const stackRhythmCompact = fieldStackRhythmVariants({ rhythm: 'compact' })
const stackRhythmComfortable = fieldStackRhythmVariants({ rhythm: 'comfortable' })
const fieldGroupSectionBody = resolveFieldGroupBodyRelationshipClassName('comfortable')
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

function extractClassNamesFromHtml(html: string): string[] {
  const tokens = new Set<string>()
  const classAttr = /class="([^"]*)"/g
  let match: RegExpExecArray | null
  while ((match = classAttr.exec(html)) !== null) {
    for (const token of (match[1] ?? '').split(/\s+/)) {
      if (token) tokens.add(token)
    }
  }
  return [...tokens]
}

const controlBandSm = fieldControlBandVariants({ size: 'sm', band: 'single-line' })
const controlBandMd = fieldControlBandVariants({ size: 'md', band: 'single-line' })

function buildFcP103ComponentProbeMarkup(): string {
  return renderToStaticMarkup(
    <>
      <section id="probe-lg-in-compact">
        <FormSectionProvider density="compact">
          <FormRhythmStack>
            <TextField id="stack-sm" label="Compact default" />
            <TextField id="stack-lg" label="Large presentation" size="lg" />
          </FormRhythmStack>
        </FormSectionProvider>
      </section>

      <section id="probe-settings-compact">
        <FormField
          id="settings-compact"
          label="Setting"
          labelPosition="settings"
          error="Required."
          size="sm"
        >
          <input id="settings-compact-input" readOnly />
        </FormField>
      </section>

      <section id="probe-settings-md">
        <FormField
          id="settings-md"
          label="Setting"
          labelPosition="settings"
          error="Required."
          size="md"
        >
          <input id="settings-md-input" readOnly />
        </FormField>
      </section>

      <section id="probe-switch-inline-compact">
        <SwitchField
          id="switch-compact"
          label="Toggle"
          hint="Helper copy."
          hintPosition="below-control"
          error="Required."
          size="sm"
        />
      </section>

      <section id="probe-switch-inline-md">
        <SwitchField
          id="switch-md"
          label="Toggle"
          hint="Helper copy."
          hintPosition="below-control"
          error="Required."
          size="md"
        />
      </section>
    </>,
  )
}

const fcP103ComponentProbeMarkup = buildFcP103ComponentProbeMarkup()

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
      ...labelBase.split(/\s+/),
      ...labelCopy.split(/\s+/),
      ...labelInlineSwitch.split(/\s+/),
      hintBlock,
      summaryBlock,
      'ui-field-description',
      'ui-field-description--section',
      'ui-field-legend',
      'ui-field-legend--section',
      ...headingRegionMd.split(/\s+/),
      ...messageRegionMd.split(/\s+/),
      ...stackRhythmCompact.split(/\s+/),
      ...stackRhythmComfortable.split(/\s+/),
      ...fieldGroupSectionBody.split(/\s+/),
      ...fieldGroupSectionLegend.split(/\s+/),
      'ui-field-group__heading',
      'gap-2',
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
      'mb-5',
      'mt-4',
      'mt-5',
      'gap-2',
      'gap-0.5',
      'gap-3',
      'gap-4',
      'gap-6',
      'ui-field-anatomy',
      'ui-field-anatomy--sm',
      'ui-field-anatomy--md',
      'ui-field-anatomy--lg',
      'ui-field',
      'ui-field__heading',
      'ui-field__message',
      fieldSettingsRowClasses,
      ...controlBandSm.split(/\s+/),
      ...controlBandMd.split(/\s+/),
      ...fieldInlineSwitchControlColumnClasses.split(/\s+/),
      'ui-field-label__cluster',
      'ui-field-error',
      'ui-switch',
      'ui-switch__track',
      'ui-switch__thumb',
      'read-only:pointer-events-none',
      ...extractClassNamesFromHtml(fcP103ComponentProbeMarkup),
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
      <div data-field-presentation-size="sm"><label id="label-sm" class="${labelBase}"><span>Sm</span></label></div>
      <div data-field-presentation-size="md"><label id="label-md" class="${labelBase}"><span>Md</span></label></div>
      <div data-field-presentation-size="lg"><label id="label-lg" class="${labelBase}"><span>Lg</span></label></div>
      <div data-field-presentation-size="md"><label id="label-switch" class="${labelInlineSwitch}"><span>Switch</span></label></div>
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
      <span id="label-sm" data-field-presentation-size="sm" class="${labelCopy}">Label</span>
      <span id="label-md" data-field-presentation-size="md" class="${labelCopy}">Label</span>
      <span id="label-lg" data-field-presentation-size="lg" class="${labelCopy}">Label</span>
      <span id="hint-sm" data-field-presentation-size="sm" class="${hintBlock}">Hint</span>
      <span id="hint-md" data-field-presentation-size="md" class="${hintBlock}">Hint</span>
      <span id="support-sm" data-field-presentation-size="sm" class="${summaryBlock}">Summary</span>
      <span id="support-md" data-field-presentation-size="md" class="${summaryBlock}">Summary</span>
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

  it('uses ui-field row-gap for label, control, and message region spacing', async () => {
    const page = await browser.newPage()
    await page.setContent(`<!doctype html><body>
      <div class="ui-field" data-field-presentation-size="md" id="flat-md">
        <div class="${headingRegionMd}" id="flat-label-region">
          <label data-field-presentation-size="md" class="${labelBase}">Name</label>
        </div>
        <div id="flat-control"><input style="height:32px;width:120px" /></div>
        <div class="${messageRegionMd}" id="flat-message">
          <p data-field-presentation-size="md" class="${hintBlock}">Helper</p>
        </div>
      </div>
      <div class="ui-field" data-field-presentation-size="sm" id="flat-sm">
        <div class="${headingRegionMd}" id="flat-sm-label-region">
          <label data-field-presentation-size="sm" class="${labelBase}">Name</label>
        </div>
        <div id="flat-sm-control"><input style="height:32px;width:120px" /></div>
        <div class="${messageRegionMd}" id="flat-sm-message">
          <p data-field-presentation-size="sm" class="${hintBlock}">Helper</p>
        </div>
      </div>
    </body>`)
    await page.addStyleTag({ content: css })

    const spacing = await page.evaluate(() => {
      const gap = (id: string) => parseFloat(getComputedStyle(document.getElementById(id)!).rowGap)
      const distance = (fromId: string, toId: string) => {
        const from = document.getElementById(fromId)!
        const to = document.getElementById(toId)!
        return to.getBoundingClientRect().top - from.getBoundingClientRect().bottom
      }
      return {
        flatStackGap: gap('flat-md'),
        labelToControl: distance('flat-label-region', 'flat-control'),
        controlToMessageMd: distance('flat-control', 'flat-message'),
        controlToMessageSm: distance('flat-sm-control', 'flat-sm-message'),
      }
    })
    await page.close()

    near(spacing.flatStackGap, E4_ANATOMY_STACK_GAP_PX.md)
    near(spacing.labelToControl, E4_ANATOMY_STACK_GAP_PX.md)
    near(spacing.controlToMessageMd, E4_CONTROL_TO_MESSAGE_GAP_PX.md)
    near(spacing.controlToMessageSm, E4_CONTROL_TO_MESSAGE_GAP_PX.sm)
  })

  it('records wrapped label→hint stack and field stack rhythm', async () => {
    const page = await browser.newPage()
    await page.setContent(`<!doctype html><body>
      <div id="label-hint-wrap" class="${fieldLabelHintStackClasses}">
        <label data-field-presentation-size="md" class="${labelBase}">Label</label>
        <p data-field-presentation-size="md" class="${hintBlock}">Hint below label</p>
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

  it('records grouped fieldset cluster → body margin (section tier)', async () => {
    const page = await browser.newPage()
    await page.setContent(
      `<!doctype html><body>
      <fieldset class="border-0 p-0 m-0 min-w-0">
        <legend class="w-full min-w-0">
          <div data-field-heading-cluster class="ui-field-group__heading flex flex-col gap-2 min-w-0">
            <span class="${fieldGroupSectionLegend}">Character basics</span>
          </div>
        </legend>
        <div id="section-body" class="${fieldGroupSectionBody} flex flex-col gap-6">
          <motion-div>field</motion-div>
        </div>
      </fieldset>
    </body>`.replaceAll('motion-div', 'div'),
    )
    await page.addStyleTag({ content: css })

    const group = await page.evaluate(() => {
      const cluster = document.querySelector('[data-field-heading-cluster]')!
      const body = document.getElementById('section-body')!
      const marginTop = parseFloat(getComputedStyle(body).marginTop)
      const clusterBodyDistance =
        body.getBoundingClientRect().top - cluster.getBoundingClientRect().bottom
      return { marginTop, clusterBodyDistance }
    })
    await page.close()

    near(group.marginTop, E4_FIELD_GROUP_SECTION_BODY_MARGIN_TOP_PX)
    near(group.clusterBodyDistance, E4_FIELD_GROUP_SECTION_LEGEND_BODY_DISTANCE_PX)
  })

  it('keeps compact stack gap when a sibling field uses presentation size lg', async () => {
    const page = await browser.newPage()
    await page.setContent(`<!doctype html><body>${fcP103ComponentProbeMarkup}</body>`)
    await page.addStyleTag({ content: css })

    const spacing = await page.evaluate(() => {
      const stack = document.querySelector('#probe-lg-in-compact .flex.flex-col')!
      const compactField = document.getElementById('stack-sm')!.closest('.ui-field')!
      const largeField = document.getElementById('stack-lg')!.closest('.ui-field')!
      const labelRegion = largeField.querySelector('[data-field-label-region]')!
      const controlRegion = largeField.querySelector('[data-field-control-region]')!
      const distance = (from: Element, to: Element) =>
        to.getBoundingClientRect().top - from.getBoundingClientRect().bottom
      return {
        stackRowGap: parseFloat(getComputedStyle(stack).rowGap),
        largeRegionGap: parseFloat(getComputedStyle(largeField).rowGap),
        largeLabelToControl: distance(labelRegion, controlRegion),
        siblingGap: distance(compactField, largeField),
      }
    })
    await page.close()

    near(spacing.stackRowGap, E4_STACK_RHYTHM_GAP_PX.compact)
    near(spacing.largeRegionGap, E4_ANATOMY_STACK_GAP_PX.lg)
    near(spacing.largeLabelToControl, E4_ANATOMY_STACK_GAP_PX.lg)
    near(spacing.siblingGap, E4_STACK_RHYTHM_GAP_PX.compact)
  })

  it('uses a single region gap from control to message on settings rows', async () => {
    const page = await browser.newPage()
    await page.setContent(`<!doctype html><body>${fcP103ComponentProbeMarkup}</body>`)
    await page.addStyleTag({ content: css })

    const spacing = await page.evaluate(() => {
      const distance = (from: Element, to: Element) =>
        to.getBoundingClientRect().top - from.getBoundingClientRect().bottom
      const readSettings = (sectionId: string) => {
        const section = document.getElementById(sectionId)!
        const root = section.querySelector('.ui-field-anatomy') as HTMLElement
        const rowShell = root.children[0] as HTMLElement
        const controlBand = root.querySelector('input')!.parentElement as HTMLElement
        const message = root.querySelector('.ui-field-error') as HTMLElement
        return {
          regionGap: parseFloat(getComputedStyle(root).rowGap),
          rowToMessage: distance(rowShell, message),
          controlBandToMessage: distance(controlBand, message),
          messagePaddingTop: parseFloat(getComputedStyle(message).paddingTop),
        }
      }
      return {
        compact: readSettings('probe-settings-compact'),
        md: readSettings('probe-settings-md'),
      }
    })
    await page.close()

    near(spacing.compact.regionGap, E4_CONTROL_TO_MESSAGE_GAP_PX.sm)
    near(spacing.compact.rowToMessage, E4_CONTROL_TO_MESSAGE_GAP_PX.sm)
    near(spacing.compact.controlBandToMessage, E4_CONTROL_TO_MESSAGE_GAP_PX.sm)
    expect(spacing.compact.messagePaddingTop).toBe(0)

    near(spacing.md.regionGap, E4_CONTROL_TO_MESSAGE_GAP_PX.md)
    near(spacing.md.rowToMessage, E4_CONTROL_TO_MESSAGE_GAP_PX.md)
    near(spacing.md.controlBandToMessage, E4_CONTROL_TO_MESSAGE_GAP_PX.md)
    expect(spacing.md.messagePaddingTop).toBe(0)
  })

  it('uses a single region gap from inline switch control track to message', async () => {
    const page = await browser.newPage()
    await page.setContent(`<!doctype html><body>${fcP103ComponentProbeMarkup}</body>`)
    await page.addStyleTag({ content: css })

    const spacing = await page.evaluate(() => {
      const distance = (from: Element, to: Element) =>
        to.getBoundingClientRect().top - from.getBoundingClientRect().bottom
      const readInline = (sectionId: string) => {
        const root = document.getElementById(sectionId)!.querySelector('.ui-field') as HTMLElement
        const controlRegion = root.querySelector('[data-field-control-region]') as HTMLElement
        const messageRegion = root.querySelector('[data-field-message-region]') as HTMLElement
        const message = messageRegion.querySelector('.ui-field-error') as HTMLElement
        return {
          regionGap: parseFloat(getComputedStyle(root).rowGap),
          controlToMessageRegion: distance(controlRegion, messageRegion),
          controlToMessageCopy: distance(controlRegion, message),
          messageRegionPaddingTop: parseFloat(getComputedStyle(messageRegion).paddingTop),
        }
      }
      return {
        compact: readInline('probe-switch-inline-compact'),
        md: readInline('probe-switch-inline-md'),
      }
    })
    await page.close()

    near(spacing.compact.regionGap, E4_CONTROL_TO_MESSAGE_GAP_PX.sm)
    near(spacing.compact.controlToMessageRegion, E4_CONTROL_TO_MESSAGE_GAP_PX.sm)
    near(spacing.compact.controlToMessageCopy, E4_CONTROL_TO_MESSAGE_GAP_PX.sm)
    expect(spacing.compact.messageRegionPaddingTop).toBe(0)

    near(spacing.md.regionGap, E4_CONTROL_TO_MESSAGE_GAP_PX.md)
    near(spacing.md.controlToMessageRegion, E4_CONTROL_TO_MESSAGE_GAP_PX.md)
    near(spacing.md.controlToMessageCopy, E4_CONTROL_TO_MESSAGE_GAP_PX.md)
    expect(spacing.md.messageRegionPaddingTop).toBe(0)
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
    expect(screen.getByText('Armor and saves.')).toHaveClass(
      'ui-field-description',
      'ui-field-description--section',
    )
  })

  it('omits empty column message regions and keeps disclosure message shells', () => {
    const { container: emptyMessage } = render(
      <Field.Root id="name" anatomy>
        <FieldLayout
          label={<label className={labelBase}>Name</label>}
          control={<input aria-label="Name" />}
        />
      </Field.Root>,
    )
    expect(emptyMessage.querySelector('[data-field-message-region]')).toBeNull()
    expect(emptyMessage.querySelector('[data-field-anatomy]')).toHaveClass('ui-field')

    function OptionalPresenceRhythmProbe() {
      const form = useForm({ defaultValues: { opt: 'seed' } })
      const item = {
        type: 'text',
        name: 'opt',
        label: 'Optional',
        hint: { text: 'Guidance.', position: 'below-control' },
        optionalDisclosure: {
          intent: 'add',
          addLabel: 'Add',
          removeLabel: 'Remove',
        },
      } as const satisfies FormItem
      return (
        <FormProvider {...form}>
          <FormItems items={[item]} idPrefix="rhythm" />
        </FormProvider>
      )
    }

    const { container: disclosure } = render(<OptionalPresenceRhythmProbe />)
    const rhythmRegion = disclosure.querySelector('[data-field-message-region]')
    expect(rhythmRegion).toBeTruthy()
    expect(rhythmRegion).toHaveClass('ui-field__message')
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
