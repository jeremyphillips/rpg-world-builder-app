import { createRequire } from 'node:module'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { fieldConfigSupportsOptionalDisclosure } from '../field-config/optional-disclosure-compatibility.lib'
import type { FieldConfig } from '../field-config'
import type { FieldPresenceFrame } from '../renderers/presence/field-presence.types'
import {
  COMBOBOX_CONTROL_KEYS,
  JOINED_PAIR_CONTROL_KEYS,
  NUMBER_CONTROL_KEYS,
  ROLL_VALUE_CONTROL_KEYS,
  SELECT_CONTROL_KEYS,
  TEXT_CONTROL_KEYS,
  TEXT_SUGGESTIONS_CONTROL_KEYS,
  TEXTAREA_CONTROL_KEYS,
  projectComboboxControl,
  projectJoinedPairControl,
  projectNumberControl,
  projectRollValueControl,
  projectSelectControl,
  projectTextControl,
  projectTextSuggestionsControl,
  projectTextareaControl,
  projectBooleanControl,
  BOOLEAN_CONTROL_KEYS,
} from '../renderers/presence/standard-control-projections'
import {
  assertCanonicalFieldComposition,
  type CompositionViolation,
} from './assert-canonical-field-composition'
import {
  REJECTED_ARCHITECTURE_FIXTURES,
  REJECTED_ARCHITECTURE_PATH_FIXTURES,
} from './rejected-architecture.fixtures'

const here = dirname(fileURLToPath(import.meta.url))
const uiSrc = join(here, '../..')
const repoRoot = join(here, '../../../../..')
const dashboardRoot = join(repoRoot, 'apps/dashboard')

const PRESENCE_MODULES = [
  'use-field-presence-state.client.tsx',
  'use-field-presence-frame.client.ts',
  'build-field-presence-regions.tsx',
  'field-presence-context.client.tsx',
]

const REGISTRY_RENDER_FILES = [
  'form/renderers/fields/text-field-registry-renderer.client.tsx',
  'form/renderers/fields/textarea-field-registry-renderer.client.tsx',
  'form/renderers/fields/richtext-field-registry-renderer.client.tsx',
  'form/renderers/fields/number-stepper-field-registry-renderer.client.tsx',
  'form/renderers/fields/combobox/combobox-field-registry-renderer.client.tsx',
  'form/renderers/fields/select/select-field-registry-renderer.client.tsx',
  'form/renderers/fields/select/select-field-renderer-views.client.tsx',
  'form/renderers/fields/text-suggestions-field-registry-renderer.client.tsx',
  'form/renderers/fields/boolean-field-registry-renderer.client.tsx',
]

function walk(dir: string, acc: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry)
    if (statSync(full).isDirectory()) {
      if (entry === 'node_modules' || entry === '__snapshots__') continue
      walk(full, acc)
      continue
    }
    if (entry.endsWith('.ts') || entry.endsWith('.tsx')) acc.push(full)
  }
  return acc
}

function productionSources(): { path: string; text: string }[] {
  const roots = [uiSrc, join(repoRoot, 'apps/dashboard/src')]
  return roots.flatMap((root) =>
    walk(root)
      .filter((path) => !path.includes('.test.') && !path.includes('.stories.'))
      .filter((path) => !path.includes('composition-boundaries/'))
      .filter((path) => !path.endsWith('rejected-architecture.fixtures.ts'))
      .map((path) => ({ path, text: readFileSync(path, 'utf8') })),
  )
}

describe('assertCanonicalFieldComposition', () => {
  it('reports a violation for every rejected fixture', () => {
    for (const [name, text] of Object.entries(REJECTED_ARCHITECTURE_FIXTURES)) {
      const violations = assertCanonicalFieldComposition({
        path: `fixtures/${name}.tsx`,
        text,
      })
      expect(violations.length, name).toBeGreaterThan(0)
    }
    for (const [name, source] of Object.entries(REJECTED_ARCHITECTURE_PATH_FIXTURES)) {
      const violations = assertCanonicalFieldComposition(source)
      expect(violations.length, name).toBeGreaterThan(0)
    }
  })

  it('accepts current production sources', () => {
    const failures: CompositionViolation[] = []
    for (const source of productionSources()) {
      failures.push(...assertCanonicalFieldComposition(source))
    }
    expect(failures).toEqual([])
  })

  it('keeps react-hooks/rules-of-hooks enabled for @rpg/ui', () => {
    const uiEslint = readFileSync(join(uiSrc, '../eslint.config.js'), 'utf8')
    const reactEslint = readFileSync(join(repoRoot, 'packages/config/src/eslint/react.js'), 'utf8')
    expect(uiEslint).toContain('@rpg/config/eslint/react')
    expect(reactEslint).toContain('reactHooks.configs.recommended.rules')
    expect(uiEslint).not.toMatch(/['"]react-hooks\/rules-of-hooks['"]\s*:\s*['"]off['"]/)
    expect(reactEslint).not.toMatch(/['"]react-hooks\/rules-of-hooks['"]\s*:\s*['"]off['"]/)
  })
})

describe('projectControl allowlists', () => {
  it('drops optionalDisclosure and extra keys', () => {
    const sentinel = { sentinel: true }
    const text = projectTextControl({
      type: 'text',
      name: 'note',
      label: 'Note',
      placeholder: 'Write',
      inputType: 'tel',
      optionalDisclosure: { intent: 'add', addLabel: 'Add' },
      ...sentinel,
    } as FieldConfig)
    expect(Object.keys(text).sort()).toEqual([...TEXT_CONTROL_KEYS].sort())
    expect(text).not.toHaveProperty('optionalDisclosure')
    expect(text).not.toHaveProperty('sentinel')

    const textarea = projectTextareaControl({
      type: 'textarea',
      name: 'notes',
      label: 'Notes',
      rows: 3,
      optionalDisclosure: { intent: 'add' },
      sentinel: true,
    } as FieldConfig)
    expect(Object.keys(textarea).sort()).toEqual([...TEXTAREA_CONTROL_KEYS].sort())

    const number = projectNumberControl({
      type: 'number',
      name: 'bonus',
      label: 'Bonus',
      control: 'stepper',
      min: 0,
      optionalDisclosure: { intent: 'add' },
      sentinel: true,
    } as FieldConfig)
    expect(Object.keys(number).sort()).toEqual([...NUMBER_CONTROL_KEYS].sort())

    const select = projectSelectControl({
      type: 'select',
      name: 'school',
      label: 'School',
      options: [],
      optionalDisclosure: { intent: 'add' },
      sentinel: true,
    } as FieldConfig)
    expect(Object.keys(select).sort()).toEqual([...SELECT_CONTROL_KEYS].sort())

    const combobox = projectComboboxControl({
      type: 'combobox',
      name: 'tags',
      label: 'Tags',
      options: [],
      optionalDisclosure: { intent: 'add' },
      sentinel: true,
    } as FieldConfig)
    expect(Object.keys(combobox).sort()).toEqual([...COMBOBOX_CONTROL_KEYS].sort())

    const suggestions = projectTextSuggestionsControl({
      type: 'textSuggestions',
      name: 'title',
      label: 'Title',
      suggestions: { dependsOn: [], resolve: () => [] },
      optionalDisclosure: { intent: 'add' },
      sentinel: true,
    } as unknown as FieldConfig)
    expect(Object.keys(suggestions).sort()).toEqual([...TEXT_SUGGESTIONS_CONTROL_KEYS].sort())

    const joined = projectJoinedPairControl({
      type: 'joinedPair',
      label: 'Range',
      start: { kind: 'number', name: 'feet', ariaLabel: 'Feet' },
      end: { kind: 'label', text: 'ft.', ariaLabel: 'Feet unit' },
      optionalDisclosure: { intent: 'add' },
      sentinel: true,
    } as FieldConfig)
    expect(Object.keys(joined).sort()).toEqual([...JOINED_PAIR_CONTROL_KEYS].sort())
    expect(joined.start).not.toHaveProperty('optionalDisclosure')

    const roll = projectRollValueControl({
      type: 'rollValue',
      name: 'damage',
      label: 'Damage',
      faces: [6],
      countMin: 1,
      optionalDisclosure: { intent: 'add' },
      sentinel: true,
    } as FieldConfig)
    expect(Object.keys(roll).sort()).toEqual([...ROLL_VALUE_CONTROL_KEYS].sort())
    expect(roll).not.toHaveProperty('optionalDisclosure')
    expect(roll).not.toHaveProperty('sentinel')

    const boolean = projectBooleanControl({
      type: 'boolean',
      name: 'proficient',
      label: 'Proficient',
      optionalDisclosure: { intent: 'add' },
      sentinel: true,
    } as FieldConfig)
    expect(Object.keys(boolean).sort()).toEqual([...BOOLEAN_CONTROL_KEYS].sort())
    expect(boolean).not.toHaveProperty('optionalDisclosure')
    expect(boolean).not.toHaveProperty('sentinel')
  })
})

type Absent<T, K extends PropertyKey> = K extends keyof T ? never : true

describe('presence frame contract', () => {
  it('has no type or optionalDisclosure key', () => {
    const noType: Absent<FieldPresenceFrame, 'type'> = true
    const noDisclosure: Absent<FieldPresenceFrame, 'optionalDisclosure'> = true
    expect(noType).toBe(true)
    expect(noDisclosure).toBe(true)
  })
})

describe('useValueCommands importers', () => {
  it('allows only canonical leaf presence binders', async () => {
    const require = createRequire(join(dashboardRoot, 'package.json'))
    const madge = require('madge') as (
      entry: string | readonly string[],
      options: Record<string, unknown>,
    ) => Promise<{ obj: () => Record<string, string[]> }>
    const graph = await madge([join(uiSrc, 'components'), join(uiSrc, 'form')], {
      baseDir: uiSrc,
      fileExtensions: ['ts', 'tsx'],
      tsConfig: join(uiSrc, '../tsconfig.json'),
    })
    const tree = graph.obj()
    const hook = Object.keys(tree).find((file) => file.endsWith('use-value-commands.client.ts'))
    expect(hook).toBeTruthy()
    const importers = Object.entries(tree)
      .filter(([, deps]) => deps.some((dep) => dep === hook || dep.endsWith(hook!)))
      .map(([file]) => relative(uiSrc, join(uiSrc, file)).split('\\').join('/'))
    expect(importers.sort()).toEqual(
      [
        'form/renderers/fields/joined-pair/joined-pair-field-renderer.client.tsx',
        'form/renderers/fields/roll-value-field-renderer.client.tsx',
        'form/renderers/render-registered-field.client.tsx',
      ].sort(),
    )
  }, 120_000)
})

describe('optional disclosure extension proof', () => {
  it('keeps production switch off optional disclosure compatibility', () => {
    expect(
      fieldConfigSupportsOptionalDisclosure({
        type: 'switch',
        optionalDisclosure: { intent: 'add' },
      }),
    ).toBe(false)
  })

  it('renders only through renderRegisteredField', () => {
    const proof = readFileSync(
      join(uiSrc, 'form/renderers/presence/optional-disclosure-extension-proof.form.test.tsx'),
      'utf8',
    )
    expect(proof).toContain('renderRegisteredField')
    expect(proof).not.toMatch(/\bresolveLeafPresenceFrame\s*\(/)
    expect(proof).not.toMatch(/<FieldPresenceProvider\b/)
    expect(proof).not.toMatch(/\buseValueCommands\s*\(/)
  })
})

describe('useFieldPresenceFrame importers', () => {
  it('allows only the field shells, including re-exports', async () => {
    const require = createRequire(join(dashboardRoot, 'package.json'))
    const madge = require('madge') as (
      entry: string | readonly string[],
      options: Record<string, unknown>,
    ) => Promise<{ obj: () => Record<string, string[]> }>
    const graph = await madge([join(uiSrc, 'components'), join(uiSrc, 'form')], {
      baseDir: uiSrc,
      fileExtensions: ['ts', 'tsx'],
      tsConfig: join(uiSrc, '../tsconfig.json'),
    })
    const tree = graph.obj()
    const hook = Object.keys(tree).find((file) =>
      file.endsWith('use-field-presence-frame.client.ts'),
    )
    expect(hook).toBeTruthy()
    const direct = Object.entries(tree)
      .filter(([, deps]) => deps.some((dep) => dep === hook || dep.endsWith(hook!)))
      .map(([file]) => file)

    const reexporting = new Set<string>()
    for (const file of direct) {
      const text = readFileSync(join(uiSrc, file), 'utf8')
      if (/export\s*\{[^}]*useFieldPresenceFrame|export\s+\*\s+from/.test(text)) {
        reexporting.add(file)
      }
    }
    const indirect = Object.entries(tree)
      .filter(([file, deps]) =>
        [...reexporting].some(
          (owner) => file !== owner && deps.some((dep) => dep === owner || dep.endsWith(owner)),
        ),
      )
      .map(([file]) => file)

    const importers = [...new Set([...direct, ...indirect])].map((file) =>
      relative(uiSrc, join(uiSrc, file)).split('\\').join('/'),
    )
    expect(importers.sort()).toEqual(
      [
        'components/field/anatomy/form-field.tsx',
        'components/field/joined-pair-field/joined-pair-field-form.client.tsx',
        'components/field/roll-value-field/roll-value-field.client.tsx',
        'form/renderers/fields/boolean-optional-disclosure-field.client.tsx',
      ].sort(),
    )
  }, 120_000)
})

describe('composition module reach', () => {
  it('keeps adapters, registry renders, and presence state apart', async () => {
    const require = createRequire(join(dashboardRoot, 'package.json'))
    const madge = require('madge') as (
      entry: string | readonly string[],
      options: Record<string, unknown>,
    ) => Promise<{ obj: () => Record<string, string[]> }>
    const graph = await madge([join(uiSrc, 'components'), join(uiSrc, 'form')], {
      baseDir: uiSrc,
      fileExtensions: ['ts', 'tsx'],
      tsConfig: join(uiSrc, '../tsconfig.json'),
    })
    const tree = graph.obj()
    const reaches = (file: string, fragments: readonly string[]) => {
      const deps = tree[file] ?? tree[Object.keys(tree).find((key) => key.endsWith(file)) ?? '']
      return (deps ?? []).filter((dep) => fragments.some((fragment) => dep.includes(fragment)))
    }

    for (const file of REGISTRY_RENDER_FILES) {
      expect(reaches(file, PRESENCE_MODULES), file).toEqual([])
    }
    for (const file of PRESENCE_MODULES) {
      expect(
        reaches(file, [
          'control-adapters/',
          'field-registry-renderer',
          'select-field-registry-renderer',
          'select-field-renderer-views',
        ]),
        file,
      ).toEqual([])
    }
    const adapterFiles = Object.keys(tree).filter((file) => file.includes('control-adapters/'))
    for (const file of adapterFiles) {
      expect(reaches(file, [...PRESENCE_MODULES, 'field-registry-renderer']), file).toEqual([])
    }
  }, 120_000)
})
