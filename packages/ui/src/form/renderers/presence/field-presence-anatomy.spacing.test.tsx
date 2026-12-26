import { createRequire } from 'node:module'
import { readFileSync, realpathSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { renderToStaticMarkup } from 'react-dom/server'
import type { Browser } from 'playwright'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { FormProvider, useForm } from 'react-hook-form'

import { FormRhythmStack, FormSectionProvider } from '../../context/form-section.context'
import { launchHeadlessChromium } from '../../../test-utils/launch-headless-chromium.lib'
import { FormField } from '../../../components/field/anatomy/form-field'
import { JoinedPairFieldForm } from '../../../components/field/joined-pair-field/joined-pair-field-form.client'
import { FieldPresenceProvider } from './field-presence-context.client'
import type { FieldPresenceFrame } from './field-presence.types'

const here = dirname(fileURLToPath(import.meta.url))
const globalsPath = join(here, '../../../styles/globals.css')
const TOLERANCE_PX = 1
const LABEL_TO_CONTROL = { sm: 4, md: 6 } as const
const CONTROL_TO_MESSAGE = { sm: 4, md: 6 } as const
const STACK = { compact: 16, comfortable: 24 } as const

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

function near(actual: number, expected: number) {
  expect(actual).toBeGreaterThanOrEqual(expected - TOLERANCE_PX)
  expect(actual).toBeLessThanOrEqual(expected + TOLERANCE_PX)
}

function extractClassNames(html: string): string[] {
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

function openFrame(): FieldPresenceFrame {
  return {
    commands: {
      isPopulated: true,
      requestAdd: () => {},
      requestRemove: () => {},
    },
    chrome: {
      intent: 'add',
      addLabel: 'Add',
      removeLabel: 'Remove',
      addAccessibleName: 'Add',
      removeAccessibleName: 'Remove',
      expandWhenPopulated: true,
      labeled: false,
      addDisabled: false,
      hideCollapsedAdd: false,
    },
  }
}

function TextProbe({
  id,
  size,
  disclosed,
  labelPosition,
}: {
  id: string
  size: 'sm' | 'md'
  disclosed?: boolean
  labelPosition?: 'settings'
}) {
  const form = useForm()
  const field = (
    <FormField
      id={id}
      label="Note"
      size={size}
      hint="Keep it short"
      hintPosition="below-control"
      error="Required."
      labelPosition={labelPosition}
    >
      <input aria-label="Note" readOnly />
    </FormField>
  )
  return (
    <FormProvider {...form}>
      {disclosed ? (
        <FieldPresenceProvider value={openFrame()}>{field}</FieldPresenceProvider>
      ) : (
        field
      )}
    </FormProvider>
  )
}

function PairProbe({
  id,
  size,
  disclosed,
}: {
  id: string
  size: 'sm' | 'md'
  disclosed?: boolean
}) {
  const form = useForm()
  const field = (
    <JoinedPairFieldForm
      id={id}
      label="Range"
      size={size}
      hint="Distance"
      hintPosition="below-control"
      error="Required."
      start={{
        kind: 'select',
        id: `${id}-start`,
        value: '80',
        options: [{ value: '80', label: '80' }],
        onChange: () => {},
        ariaLabel: 'Range feet',
      }}
      end={{ kind: 'label', text: 'ft.', ariaLabel: 'Range unit' }}
      startOccupant={{
        kind: 'select',
        name: 'feet',
        options: [{ value: '80', label: '80' }],
        ariaLabel: 'Range feet',
      }}
      endOccupant={{ kind: 'label', text: 'ft.', ariaLabel: 'Range unit' }}
    />
  )
  return (
    <FormProvider {...form}>
      {disclosed ? (
        <FieldPresenceProvider value={openFrame()}>{field}</FieldPresenceProvider>
      ) : (
        field
      )}
    </FormProvider>
  )
}

function StackProbe() {
  return (
    <>
      <section id="stack-compact">
        <FormSectionProvider density="compact">
          <FormRhythmStack>
            <TextProbe id="compact-a" size="sm" />
            <TextProbe id="compact-b" size="sm" />
          </FormRhythmStack>
        </FormSectionProvider>
      </section>
      <section id="stack-comfortable">
        <FormSectionProvider density="comfortable">
          <FormRhythmStack>
            <TextProbe id="comfortable-a" size="md" />
            <TextProbe id="comfortable-b" size="md" />
          </FormRhythmStack>
        </FormSectionProvider>
      </section>
    </>
  )
}

function buildMarkup(): string {
  return renderToStaticMarkup(
    <>
      <section id="text-standard-sm">
        <TextProbe id="text-sm" size="sm" />
      </section>
      <section id="text-standard-md">
        <TextProbe id="text-md" size="md" />
      </section>
      <section id="text-disclosed-sm">
        <TextProbe id="text-open-sm" size="sm" disclosed />
      </section>
      <section id="text-disclosed-md">
        <TextProbe id="text-open-md" size="md" disclosed />
      </section>
      <section id="text-settings-md">
        <TextProbe id="text-settings" size="md" labelPosition="settings" />
      </section>
      <section id="pair-standard-sm">
        <PairProbe id="pair-sm" size="sm" />
      </section>
      <section id="pair-standard-md">
        <PairProbe id="pair-md" size="md" />
      </section>
      <section id="pair-disclosed-sm">
        <PairProbe id="pair-open-sm" size="sm" disclosed />
      </section>
      <section id="pair-disclosed-md">
        <PairProbe id="pair-open-md" size="md" disclosed />
      </section>
      <StackProbe />
    </>,
  )
}

describe('field presence anatomy spacing', () => {
  let browser: Browser
  let css: string
  const markup = buildMarkup()

  beforeAll(async () => {
    const tailwind = loadTailwindNode()
    const compiler = await tailwind.compile(readFileSync(globalsPath, 'utf8'), {
      base: dirname(globalsPath),
      from: globalsPath,
      onDependency() {},
    })
    css = compiler.build(extractClassNames(markup))
    browser = await launchHeadlessChromium()
  }, 180_000)

  afterAll(async () => {
    await browser?.close()
  })

  it('keeps label→control and control→message gaps for standard and disclosed shells', async () => {
    const page = await browser.newPage()
    await page.setContent(`<!doctype html><body>${markup}</body>`)
    await page.addStyleTag({ content: css })
    const spacing = await page.evaluate(() => {
      const distance = (from: Element, to: Element) =>
        to.getBoundingClientRect().top - from.getBoundingClientRect().bottom
      const read = (sectionId: string) => {
        const root = document
          .getElementById(sectionId)!
          .querySelector('.ui-field, .ui-field-anatomy') as HTMLElement
        const label = root.querySelector('[data-field-label-region]')
        const control = root.querySelector('[data-field-control-region]')
        const message = root.querySelector('[data-field-message-region]')
        return {
          labelToControl: label && control ? distance(label, control) : Number.NaN,
          controlToMessage: control && message ? distance(control, message) : Number.NaN,
          regionGap: Number.parseFloat(getComputedStyle(root).rowGap),
        }
      }
      const stackGap = (sectionId: string) => {
        const stack = document
          .getElementById(sectionId)!
          .querySelector('.flex.flex-col') as HTMLElement
        return Number.parseFloat(getComputedStyle(stack).rowGap)
      }
      return {
        textSm: read('text-standard-sm'),
        textMd: read('text-standard-md'),
        disclosedSm: read('text-disclosed-sm'),
        disclosedMd: read('text-disclosed-md'),
        settingsMd: read('text-settings-md'),
        pairSm: read('pair-standard-sm'),
        pairMd: read('pair-standard-md'),
        pairOpenSm: read('pair-disclosed-sm'),
        pairOpenMd: read('pair-disclosed-md'),
        compactStack: stackGap('stack-compact'),
        comfortableStack: stackGap('stack-comfortable'),
      }
    })
    await page.close()

    for (const sample of [
      spacing.textSm,
      spacing.disclosedSm,
      spacing.pairSm,
      spacing.pairOpenSm,
    ]) {
      near(sample.labelToControl, LABEL_TO_CONTROL.sm)
      near(sample.controlToMessage, CONTROL_TO_MESSAGE.sm)
    }
    for (const sample of [
      spacing.textMd,
      spacing.disclosedMd,
      spacing.pairMd,
      spacing.pairOpenMd,
    ]) {
      near(sample.labelToControl, LABEL_TO_CONTROL.md)
      near(sample.controlToMessage, CONTROL_TO_MESSAGE.md)
    }
    near(spacing.settingsMd.regionGap, CONTROL_TO_MESSAGE.md)
    near(spacing.compactStack, STACK.compact)
    near(spacing.comfortableStack, STACK.comfortable)
  })
})
