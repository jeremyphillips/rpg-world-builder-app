import { describe, expect, it } from 'vitest'

import { finalizePcCharacterBuild } from '@rpg/contracts'

import { resolveStandalonePcBuildContext } from '../../features/character/lib/resolve-standalone-pc-build-context.lib'
import { buildLegalStandalonePcDraft, minimalLegalStandalonePcDraft } from './legal-pc-draft.lib'

describe('legal-pc-draft.lib', () => {
  it('builds a draft that finalizes against the bundled ruleset catalog', () => {
    const context = resolveStandalonePcBuildContext('srd-cc-5.2.1')
    const draft = buildLegalStandalonePcDraft(context)

    expect(() => finalizePcCharacterBuild(draft, context)).not.toThrow()
    expect(minimalLegalStandalonePcDraft().identity.name).toBe('Verna')
  })
})
