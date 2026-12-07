import { readdirSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

import { fieldRenderers } from '../renderers/field-renderer-adapters.client'
import {
  OPTIONAL_DISCLOSURE_COMPATIBLE_FIELD_KINDS,
  fieldConfigSupportsOptionalDisclosure,
  fieldKindIsOptionalDisclosureCompatible,
} from './optional-disclosure-compatibility.lib'

const SPECIALIZED_OPTIONAL_DISCLOSURE_KINDS = new Set<string>([
  'select',
  'textSuggestions',
  'rollValue',
  'joinedPair',
])

const formRoot = fileURLToPath(new URL('..', import.meta.url))

function collectTsFiles(dir: string): string[] {
  const entries = readdirSync(dir, { withFileTypes: true })
  const files: string[] = []
  for (const entry of entries) {
    const fullPath = join(dir, entry.name)
    if (entry.isDirectory()) {
      if (entry.name === 'node_modules' || entry.name === '__snapshots__') continue
      files.push(...collectTsFiles(fullPath))
      continue
    }
    if (entry.name.endsWith('.ts') || entry.name.endsWith('.tsx')) files.push(fullPath)
  }
  return files
}

describe('optional disclosure compatibility declaration', () => {
  it('declares specialized kinds outside fieldRenderers explicitly', () => {
    const registryKinds = new Set(Object.keys(fieldRenderers))
    for (const kind of OPTIONAL_DISCLOSURE_COMPATIBLE_FIELD_KINDS) {
      if (SPECIALIZED_OPTIONAL_DISCLOSURE_KINDS.has(kind)) continue
      expect(registryKinds.has(kind), `fieldRenderers missing "${kind}"`).toBe(true)
    }
  })

  it('wires dev asserts through the declaration module (assert-only, not dispatch)', () => {
    const assertSource = readFileSync(
      join(formRoot, 'config/optional-disclosure-config.lib.ts'),
      'utf8',
    )
    const standardBinderSource = readFileSync(
      join(formRoot, 'renderers/standard-field-renderer.client.tsx'),
      'utf8',
    )
    const dispatchSource = readFileSync(
      join(formRoot, 'renderers/field-renderer.client.tsx'),
      'utf8',
    )
    expect(assertSource).toContain('optional-disclosure-compatibility.lib')
    expect(standardBinderSource).toContain('optional-disclosure-config.lib')
    expect(dispatchSource).not.toContain('optional-disclosure-compatibility.lib')
    expect(assertSource).not.toContain('OPTIONAL_DISCLOSURE_IMPLEMENTED_KINDS')
  })

  it('requires number stepper variant for optionalDisclosure', () => {
    expect(
      fieldConfigSupportsOptionalDisclosure({
        type: 'number',
        control: 'input',
        optionalDisclosure: { intent: 'add' },
      }),
    ).toBe(false)
    expect(
      fieldConfigSupportsOptionalDisclosure({
        type: 'number',
        control: 'stepper',
        optionalDisclosure: { intent: 'add' },
      }),
    ).toBe(true)
  })

  it('treats hypothetical future kinds as incompatible until declared', () => {
    expect(fieldKindIsOptionalDisclosureCompatible('markdown')).toBe(false)
    expect(
      fieldConfigSupportsOptionalDisclosure({
        type: 'markdown',
        optionalDisclosure: { intent: 'add' },
      }),
    ).toBe(false)
  })

  it('is the only form source file that defines compatible kind arrays', () => {
    const declarationPath = join(formRoot, 'field-config/optional-disclosure-compatibility.lib.ts')
    const forbidden = [
      'OPTIONAL_DISCLOSURE_IMPLEMENTED_KINDS',
      'OPTIONAL_DISCLOSURE_FIELD_KINDS = [',
    ]
    for (const file of collectTsFiles(formRoot)) {
      if (file === declarationPath) continue
      const rel = relative(formRoot, file)
      if (rel.includes('optional-disclosure-compatibility.lib.test.ts')) continue
      const source = readFileSync(file, 'utf8')
      for (const token of forbidden) {
        expect(source.includes(token), `${rel} must not redefine ${token}`).toBe(false)
      }
    }
  })

  it('does not encode lifecycle registry concerns in the declaration module', () => {
    const source = readFileSync(
      join(formRoot, 'field-config/optional-disclosure-compatibility.lib.ts'),
      'utf8',
    )
    expect(source).not.toMatch(/\bseedWhen\b/)
    expect(source).not.toMatch(/\bclearPaths\b/)
    expect(source).not.toMatch(/\bemptySeed\b/)
  })
})
