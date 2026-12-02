import { readFileSync, realpathSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

import { render, screen } from '@testing-library/react'
import type { Browser } from 'playwright'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { FIELD_PRESENTATION_SIZE_ATTR } from './field-presentation.lib'
import { Field } from './field.client'
import { TextField } from './text-field'
import { resolveFieldControlSizeClass } from './field-control.styles'
import { fieldLabelHostVariants } from './field.variants'
import { launchHeadlessChromium } from '../../test-utils/launch-headless-chromium.lib'

const here = dirname(fileURLToPath(import.meta.url))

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

describe('field presentation size spike (E3)', () => {
  it('publishes data-field-presentation-size on Field.Root', () => {
    render(
      <Field.Root size="sm" name="demo">
        <Field.Label>Label</Field.Label>
      </Field.Root>,
    )
    const root = screen.getByText('Label').closest(`[${FIELD_PRESENTATION_SIZE_ATTR}]`)
    expect(root).toHaveAttribute(FIELD_PRESENTATION_SIZE_ATTR, 'sm')
  })

  it('Field.Label uses host-sized label stack without text-style utilities', () => {
    render(
      <Field.Root size="md" name="demo">
        <Field.Label>Label</Field.Label>
      </Field.Root>,
    )
    const label = screen.getByText('Label')
    expect(label).toHaveClass('ui-field-label')
    expect(label).not.toHaveClass('text-style-field-label')
    expect(label).not.toHaveClass('text-style-field-label--md')
    expect(label.className).toBe(fieldLabelHostVariants())
  })

  it('Field.Hint uses ui-field-hint without text-style utilities under host', () => {
    render(
      <Field.Root size="md" hint="Helper copy." name="demo">
        <Field.Label>Label</Field.Label>
        <Field.Hint />
      </Field.Root>,
    )
    const hint = screen.getByText('Helper copy.')
    expect(hint).toHaveClass('ui-field-hint')
    expect(hint).not.toHaveClass('text-style-field-hint')
  })

  it('nested roots isolate presentation size per host', () => {
    render(
      <Field.Root size="sm" name="outer">
        <Field.Label>Outer</Field.Label>
        <Field.Root size="lg" name="inner">
          <Field.Label>Inner</Field.Label>
        </Field.Root>
      </Field.Root>,
    )
    const outer = screen.getByText('Outer').closest(`[${FIELD_PRESENTATION_SIZE_ATTR}="sm"]`)
    const inner = screen.getByText('Inner').closest(`[${FIELD_PRESENTATION_SIZE_ATTR}="lg"]`)
    expect(outer).toBeTruthy()
    expect(inner).toBeTruthy()
    expect(outer).not.toEqual(inner)
  })

  it('keeps presentation size on label when controlSize differs', () => {
    render(<TextField id="name" label="Name" size="sm" controlSize="lg" hint="Helper." />)
    const root = screen.getByText('Name').closest(`[${FIELD_PRESENTATION_SIZE_ATTR}="sm"]`)
    expect(root).toBeTruthy()
    const control = document.getElementById('name')
    expect(control).toHaveClass(resolveFieldControlSizeClass('lg'))
    const hint = screen.getByText('Helper.')
    expect(hint).toHaveClass('ui-field-hint')
    expect(hint).not.toHaveClass('text-style-field-hint--sm')
  })
})

describe('field presentation computed inheritance (E3)', () => {
  let browser: Browser
  let css: string

  beforeAll(async () => {
    const tailwind = loadTailwindNode()
    const globalsPath = join(here, '../../styles/globals.css')
    const compiler = await tailwind.compile(readFileSync(globalsPath, 'utf8'), {
      base: dirname(globalsPath),
      from: globalsPath,
      onDependency() {},
    })
    css = compiler.build([
      'ui-field-label',
      'ui-field-hint',
      'ui-field-label--copy',
      'data-field-presentation-size',
    ])
    browser = await launchHeadlessChromium()
  }, 180_000)

  afterAll(async () => {
    await browser?.close()
  })

  it('inherits label and hint font-size from host attribute without child size classes', async () => {
    const page = await browser.newPage()
    await page.setContent(`<!doctype html>
      <body>
        <div data-field-presentation-size="sm">
          <label id="label" class="ui-field-label">Sm</label>
          <p id="hint" class="ui-field-hint">Hint</p>
        </div>
        <div data-field-presentation-size="md">
          <label id="label-md" class="ui-field-label">Md</label>
        </div>
        <span data-field-presentation-size="sm" id="detached" class="ui-field-label ui-field-label--copy">Detached</span>
      </body>`)
    await page.addStyleTag({ content: css })

    const sizes = await page.evaluate(() => {
      const read = (id: string) => getComputedStyle(document.getElementById(id)!).fontSize
      return {
        labelSm: read('label'),
        hintSm: read('hint'),
        labelMd: read('label-md'),
        detachedSm: read('detached'),
      }
    })
    await page.close()

    expect(sizes.labelSm).toBe(sizes.detachedSm)
    expect(sizes.labelSm).not.toBe(sizes.labelMd)
    expect(sizes.hintSm).not.toBe(sizes.labelMd)
  })

  it('nested hosts reset vars for inner label', async () => {
    const page = await browser.newPage()
    await page.setContent(`<!doctype html>
      <body>
        <div data-field-presentation-size="sm">
          <label id="outer" class="ui-field-label">Outer</label>
          <div data-field-presentation-size="lg">
            <label id="inner" class="ui-field-label">Inner</label>
          </div>
        </div>
      </body>`)
    await page.addStyleTag({ content: css })

    const sizes = await page.evaluate(() => ({
      outer: getComputedStyle(document.getElementById('outer')!).fontSize,
      inner: getComputedStyle(document.getElementById('inner')!).fontSize,
    }))
    await page.close()

    expect(sizes.outer).not.toBe(sizes.inner)
  })
})
