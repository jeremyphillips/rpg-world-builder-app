import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

const resolutionDir = fileURLToPath(new URL('.', import.meta.url))

describe('save throw consolidation phase 0 ownership', () => {
  it('keeps spellResolutionSchema out of the shared resolution barrel', () => {
    const indexSource = readFileSync(join(resolutionDir, 'index.ts'), 'utf8')
    expect(indexSource).not.toMatch(/\bspellResolutionSchema\b/)
  })

  it('exposes envelope publish factories from the shared resolution barrel', () => {
    const indexSource = readFileSync(join(resolutionDir, 'index.ts'), 'utf8')
    expect(indexSource).toContain('buildResolutionPublishEnvelope')
    expect(indexSource).toContain('attachEnvelopePublishRefines')
  })
})
