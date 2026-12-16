import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const adapterDir = dirname(fileURLToPath(import.meta.url))
const adapterSources = [
  'text-control-adapter.client.tsx',
  'textarea-control-adapter.client.tsx',
  'richtext-control-adapter.client.tsx',
  'select-control-adapter.client.tsx',
  'number-stepper-control-adapter.client.tsx',
  'joined-pair-control-adapter.client.tsx',
  'text-suggestions-control-adapter.client.tsx',
]

describe('control adapter ownership (FC-P6-03)', () => {
  it('does not reference optional disclosure config in adapters', () => {
    for (const file of adapterSources) {
      const source = readFileSync(join(adapterDir, file), 'utf8')
      expect(
        source.includes('optionalDisclosure'),
        `${file} must not read optionalDisclosure`,
      ).toBe(false)
    }
  })
})
