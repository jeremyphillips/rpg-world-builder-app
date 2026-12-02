import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

import { defaultCreatureTraitPresetConfig } from './creature/default-creature-trait-preset-config'

const packageRoot = join(fileURLToPath(new URL('.', import.meta.url)), '../../..')
const deniedProseIdentifiers = [
  'savingThrowFieldGroup',
  'savingThrowEffect',
  'proseSaveConfigurationFields',
  'savingThrowFieldSchema',
] as const

describe('save throw consolidation phase 6 sweep', () => {
  it('denies prose save identifiers on contracts export snapshot', () => {
    const snapshotPath = join(packageRoot, 'src/export-surface.snapshot.json')
    const snapshot = readFileSync(snapshotPath, 'utf8')
    for (const id of deniedProseIdentifiers) {
      expect(snapshot).not.toContain(`"${id}"`)
    }
  })

  it('preserves Death Burst resolution defaults without legacy save root', () => {
    const defaults = defaultCreatureTraitPresetConfig('death-burst')
    expect(defaults).toBeDefined()
    expect(defaults).not.toHaveProperty('save')
    expect(defaults).toHaveProperty('resolution')
    const resolution = defaults?.resolution
    expect(resolution && typeof resolution === 'object' && 'method' in resolution).toBe(true)
  })
})
