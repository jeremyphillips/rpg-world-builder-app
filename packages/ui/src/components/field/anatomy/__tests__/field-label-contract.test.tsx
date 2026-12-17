import { createRequire } from 'node:module'
import { readFileSync, realpathSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { render, screen } from '@testing-library/react'
import type { Browser } from 'playwright'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { z } from 'zod'

import { Form } from '../../../../form/shells/form.client'
import { launchHeadlessChromium } from '../../../../test-utils/launch-headless-chromium.lib'
import { ChipsField } from '../../chips-field/chips-field.client'
import { ChooseCountFieldShell } from '../../choose-from-chips-field/choose-count-field-shell.client'
import { Field, FieldSupportingText } from '../field.client'
import { FIELD_PRESENTATION_SIZE_ATTR } from '../field-presentation.lib'
import { resolveFieldControlSizeClass } from '../field-control.styles'
import { fieldLabelVariants } from '../field.variants'
import { TextField } from '../../text-field/text-field'
import { FieldRow } from '../../groups/field-row'
import { FieldRowAnatomyProvider } from '../field-row-anatomy.context'
import { InlineSentenceField } from '../../inline-sentence-field/inline-sentence-field.client'
import { RadioGroupField } from '../../radio-group-field/radio-group-field'

const options = [
  { value: 'medium', label: 'Medium' },
  { value: 'large', label: 'Large' },
]

const here = dirname(fileURLToPath(import.meta.url))

function expectGroupName(
  role: 'group' | 'radiogroup',
  name: string,
  size: 'sm' | 'md',
  visibility: 'visible' | 'srOnly' = 'visible',
) {
  const group = screen.getByRole(role, { name })
  const labelId = group.getAttribute('aria-labelledby')
  expect(labelId).toBeTruthy()
  const label = document.getElementById(labelId!)
  expect(label?.tagName).toBe('SPAN')
  expect(label?.closest('legend')).toBeNull()
  const labelClasses = fieldLabelVariants({ copy: true }).split(/\s+/)
  expect(label).toHaveClass(...labelClasses)
  expect(label).toHaveClass('ui-field-label')
  expect(label).not.toHaveClass('text-style-field-label')
  expect(label).toHaveAttribute('data-field-presentation-size', size)
  if (visibility === 'srOnly') expect(label).toHaveClass('sr-only')
  else expect(label).not.toHaveClass('sr-only')
  return label
}

describe('field label contract', () => {
  it('names a standalone chips field with the radio label span', () => {
    render(
      <>
        <RadioGroupField
          id="availability"
          label="Form availability"
          size="md"
          options={[{ value: 'all', label: 'All forms' }]}
        />
        <ChipsField id="forms" label="Forms" size="md" options={options} value={[]} />
      </>,
    )

    const radio = expectGroupName('radiogroup', 'Form availability', 'md')
    const chips = expectGroupName('group', 'Forms', 'md')
    expect(chips?.className).toBe(radio?.className)
  })

  it('names schema chips, row chips, and choose-count with that span', () => {
    render(
      <>
        <Form
          schema={z.object({ sizes: z.array(z.string()).optional() })}
          fields={[
            {
              type: 'chips',
              name: 'sizes',
              label: 'Sizes',
              options,
            },
          ]}
          onSubmit={() => undefined}
        />
        <FieldRowAnatomyProvider>
          <ChipsField id="row-sizes" label="Row sizes" size="sm" options={options} value={[]} />
        </FieldRowAnatomyProvider>
        <ChooseCountFieldShell id="choose" label="Choose count" size="md">
          {() => <span>Choose</span>}
        </ChooseCountFieldShell>
        <FieldRow>
          <InlineSentenceField
            id="range"
            label="Range"
            size="sm"
            width="full"
            segments={[{ kind: 'text', value: 'ft.' }]}
            controls={[]}
          />
        </FieldRow>
      </>,
    )

    expectGroupName('group', 'Sizes', 'md')
    expectGroupName('group', 'Row sizes', 'sm')
    expectGroupName('group', 'Choose count', 'md')
    expectGroupName('group', 'Range', 'sm')
  })

  it('keeps an sr-only chips name on the same span', () => {
    render(
      <ChipsField
        id="hidden-forms"
        label="Forms"
        labelVisibility="srOnly"
        size="md"
        options={options}
        value={[]}
      />,
    )

    expectGroupName('group', 'Forms', 'md', 'srOnly')
  })

  it('does not let leaf chip or choose-count chrome paint a contents legend', () => {
    const chips = readFileSync(join(here, '../../chips-field/chips-field.client.tsx'), 'utf8')
    const chooseCount = readFileSync(
      join(here, '../../choose-from-chips-field/choose-count-field-shell.client.tsx'),
      'utf8',
    )
    expect(chips).not.toContain('fieldSetInFlowLegendClasses')
    expect(chooseCount).not.toContain('fieldSetInFlowLegendClasses')
  })
})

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

const labelBase = fieldLabelVariants()
const labelCopy = fieldLabelVariants({ copy: true })

describe('field label computed type', () => {
  let browser: Browser
  let css: string

  beforeAll(async () => {
    const tailwind = loadTailwindNode()
    const globalsPath = join(here, '../../../../styles/globals.css')
    const compiler = await tailwind.compile(readFileSync(globalsPath, 'utf8'), {
      base: dirname(globalsPath),
      from: globalsPath,
      onDependency() {},
    })
    css = compiler.build([
      ...labelBase.split(/\s+/),
      ...labelCopy.split(/\s+/),
      'ui-field-label',
      'ui-field-label--copy',
    ])
    browser = await launchHeadlessChromium()
  }, 180_000)

  afterAll(async () => {
    await browser?.close()
  })

  it('resolves the radio and chips names to the same type', async () => {
    const page = await browser.newPage()
    await page.setContent(`<!doctype html>
      <body>
        <span id="radio-md" data-field-presentation-size="md" class="${labelCopy}">Form availability</span>
        <span id="chips-md" data-field-presentation-size="md" class="${labelCopy}">Forms</span>
        <span id="radio-sm" data-field-presentation-size="sm" class="${labelCopy}">Form availability</span>
        <span id="chips-sm" data-field-presentation-size="sm" class="${labelCopy}">Forms</span>
        <legend id="ua-legend">Forms</legend>
      </body>`)
    await page.addStyleTag({ content: css })

    const type = await page.evaluate(() => {
      const read = (id: string) => {
        const style = getComputedStyle(document.getElementById(id)!)
        return {
          fontFamily: style.fontFamily,
          fontSize: style.fontSize,
          fontWeight: style.fontWeight,
          lineHeight: style.lineHeight,
          color: style.color,
          display: style.display,
        }
      }
      return {
        radioMd: read('radio-md'),
        chipsMd: read('chips-md'),
        radioSm: read('radio-sm'),
        chipsSm: read('chips-sm'),
        legend: read('ua-legend'),
      }
    })
    await page.close()

    expect(type.chipsMd).toEqual(type.radioMd)
    expect(type.chipsSm).toEqual(type.radioSm)
    expect(type.chipsMd.fontSize).not.toBe(type.chipsSm.fontSize)
    expect(type.chipsMd.fontWeight).toBe('600')
    expect(type.chipsSm.fontWeight).toBe('600')
    expect(type.chipsMd.fontWeight).not.toBe(type.legend.fontWeight)
    expect(type.chipsMd.display).toBe('inline')
  })
})

const hintBlockClass = 'ui-field-hint'

describe('field hint computed type', () => {
  let browser: Browser
  let css: string

  beforeAll(async () => {
    const tailwind = loadTailwindNode()
    const globalsPath = join(here, '../../../../styles/globals.css')
    const compiler = await tailwind.compile(readFileSync(globalsPath, 'utf8'), {
      base: dirname(globalsPath),
      from: globalsPath,
      onDependency() {},
    })
    css = compiler.build([hintBlockClass, 'ui-field-summary', 'text-style-caption'])
    browser = await launchHeadlessChromium()
  }, 180_000)

  afterAll(async () => {
    await browser?.close()
  })

  it('resolves default md radio hint to field-hint, not caption', async () => {
    render(
      <RadioGroupField
        id="availability"
        label="Available in"
        hint="Choose which forms can use this action."
        orientation="horizontal"
        options={[
          { value: 'all', label: 'All forms' },
          { value: 'selected', label: 'Selected forms' },
        ]}
      />,
    )

    const hint = screen.getByText('Choose which forms can use this action.')
    expect(hint.tagName).toBe('P')
    expect(hint).toHaveClass('ui-field-hint')
    expect(hint).not.toHaveClass('text-style-caption')

    const group = screen.getByRole('radiogroup', { name: 'Available in' })
    expect(group.getAttribute('aria-describedby')?.split(' ')).toContain('availability-hint')

    const page = await browser.newPage()
    await page.setContent(`<!doctype html>
      <body>
        <span id="hint-md" data-field-presentation-size="md" class="${hintBlockClass}">Field hint</span>
        <span id="caption" class="text-style-caption">Caption</span>
        <span id="hint-sm" data-field-presentation-size="sm" class="${hintBlockClass}">Compact hint</span>
      </body>`)
    await page.addStyleTag({ content: css })

    const type = await page.evaluate(() => {
      const read = (id: string) => {
        const style = getComputedStyle(document.getElementById(id)!)
        return {
          fontSize: style.fontSize,
          fontWeight: style.fontWeight,
          lineHeight: style.lineHeight,
          color: style.color,
        }
      }
      return { hintMd: read('hint-md'), caption: read('caption'), hintSm: read('hint-sm') }
    })
    await page.close()

    expect(type.hintMd).not.toEqual(type.caption)
    expect(type.hintSm.fontSize).not.toBe(type.hintMd.fontSize)
  })

  it('uses md field-hint on vertical radio groups', () => {
    render(
      <RadioGroupField
        id="true-form"
        label="True form"
        hint="Profile guidance."
        options={[
          { value: 'profile', label: 'Profile' },
          { value: 'defined', label: 'Defined form' },
        ]}
      />,
    )
    expect(screen.getByText('Profile guidance.')).toHaveClass('ui-field-hint')
  })
})

const summaryBlockClass = 'ui-field-summary'
describe('field summary computed type', () => {
  let browser: Browser
  let css: string

  beforeAll(async () => {
    const tailwind = loadTailwindNode()
    const globalsPath = join(here, '../../../../styles/globals.css')
    const compiler = await tailwind.compile(readFileSync(globalsPath, 'utf8'), {
      base: dirname(globalsPath),
      from: globalsPath,
      onDependency() {},
    })
    css = compiler.build([...labelCopy.split(/\s+/), summaryBlockClass, hintBlockClass])
    browser = await launchHeadlessChromium()
  }, 180_000)

  afterAll(async () => {
    await browser?.close()
  })

  it('matches label md size with normal weight and differs from hint md', async () => {
    const page = await browser.newPage()
    await page.setContent(`<!doctype html>
      <body>
        <span id="label-md" data-field-presentation-size="md" class="${labelCopy}">Label</span>
        <span id="supporting-md" data-field-presentation-size="md" class="${summaryBlockClass}">Supporting</span>
        <span id="hint-md" data-field-presentation-size="md" class="${hintBlockClass}">Hint</span>
      </body>`)
    await page.addStyleTag({ content: css })

    const type = await page.evaluate(() => {
      const read = (id: string) => {
        const style = getComputedStyle(document.getElementById(id)!)
        return {
          fontSize: style.fontSize,
          fontWeight: style.fontWeight,
          lineHeight: style.lineHeight,
        }
      }
      return {
        labelMd: read('label-md'),
        supportingMd: read('supporting-md'),
        hintMd: read('hint-md'),
      }
    })
    await page.close()

    expect(type.supportingMd.fontSize).toBe(type.labelMd.fontSize)
    expect(type.supportingMd.fontWeight).toBe('400')
    expect(type.labelMd.fontWeight).not.toBe(type.supportingMd.fontWeight)
    expect(type.supportingMd.fontSize).not.toBe(type.hintMd.fontSize)
  })

  it('matches label sm size with normal weight', async () => {
    const page = await browser.newPage()
    await page.setContent(`<!doctype html>
      <body>
        <span id="label-sm" data-field-presentation-size="sm" class="${labelCopy}">Label</span>
        <span id="supporting-sm" data-field-presentation-size="sm" class="${summaryBlockClass}">Supporting</span>
      </body>`)
    await page.addStyleTag({ content: css })

    const type = await page.evaluate(() => {
      const read = (id: string) => {
        const style = getComputedStyle(document.getElementById(id)!)
        return {
          fontSize: style.fontSize,
          fontWeight: style.fontWeight,
        }
      }
      return {
        labelSm: read('label-sm'),
        supportingSm: read('supporting-sm'),
      }
    })
    await page.close()

    expect(type.supportingSm.fontSize).toBe(type.labelSm.fontSize)
    expect(type.supportingSm.fontWeight).toBe('400')
  })

  it('renders FieldSupportingText with compact and standard utilities', () => {
    const { rerender } = render(
      <FieldSupportingText id="summary-sm" size="sm">
        Compact summary
      </FieldSupportingText>,
    )
    expect(screen.getByText('Compact summary')).toHaveClass('ui-field-summary')
    expect(screen.getByText('Compact summary')).toHaveAttribute(
      'data-field-presentation-size',
      'sm',
    )

    rerender(
      <FieldSupportingText id="summary-md" size="md">
        Standard summary
      </FieldSupportingText>,
    )
    expect(screen.getByText('Standard summary')).toHaveClass('ui-field-summary')
    expect(screen.getByText('Standard summary')).toHaveAttribute(
      'data-field-presentation-size',
      'md',
    )
  })
})

describe('presentation size inheritance', () => {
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
    expect(label.className).toBe(fieldLabelVariants())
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

describe('presentation size inheritance computed', () => {
  let browser: Browser
  let css: string

  beforeAll(async () => {
    const tailwind = loadTailwindNode()
    const globalsPath = join(here, '../../../../styles/globals.css')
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
