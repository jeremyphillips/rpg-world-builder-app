import { describe, expect, it } from 'vitest'

import {
  assertEnvelopeSaveRowScopePrefix,
  deriveEnvelopeSaveAuthoringBinding,
  envelopeSaveAuthoringPaths,
  qualifyEnvelopeSaveAuthoringRowPath,
} from '../envelope-save-authoring-binding'
import { registerSaveMechanicalDescriptors } from '../save-mechanical-descriptors-registration'
import { requireSaveMechanicalDescriptor } from '../save-mechanical-descriptor'

registerSaveMechanicalDescriptors()

const saveDescriptor = requireSaveMechanicalDescriptor({
  namespace: 'creature-trait',
  definitionId: 'save',
})

describe('envelopeSaveAuthoringPaths', () => {
  it('keeps paths row-relative when row scope is empty', () => {
    const paths = envelopeSaveAuthoringPaths('')
    expect(paths.outcomesPath).toBe('resolution.outcomes')
    expect(paths.failedEffectsPath).toMatch(/^resolution\.outcomes\.\d+\.effects$/)
    expect(paths.methodPrefix).toBe('resolution.method')
  })

  it('prefixes resolution segments with row scope', () => {
    const paths = envelopeSaveAuthoringPaths('actions.0')
    expect(paths.outcomesPath).toBe('actions.0.resolution.outcomes')
    expect(paths.repeatPath).toBe('actions.0.resolution.outcomes.0.repeatSave')
  })

  it('rejects row scope that embeds resolution', () => {
    expect(() => assertEnvelopeSaveRowScopePrefix('resolution')).toThrow(
      /must not include "resolution"/,
    )
    expect(() => assertEnvelopeSaveRowScopePrefix('traits.2.resolution')).toThrow(
      /must not include "resolution"/,
    )
    expect(() => envelopeSaveAuthoringPaths('traits.0.resolution')).toThrow(
      /must not include "resolution"/,
    )
  })

  it('qualifies row-relative paths with row scope', () => {
    expect(qualifyEnvelopeSaveAuthoringRowPath('actions.0', 'resolution.effects')).toBe(
      'actions.0.resolution.effects',
    )
    expect(qualifyEnvelopeSaveAuthoringRowPath('', 'resolution.outcomes')).toBe(
      'resolution.outcomes',
    )
  })
})

describe('deriveEnvelopeSaveAuthoringBinding', () => {
  it('threads optional row scope into paths', () => {
    const binding = deriveEnvelopeSaveAuthoringBinding({
      descriptor: saveDescriptor,
      rowScopePrefix: 'traits.1',
    })
    expect(binding.paths.outcomesPath).toBe('traits.1.resolution.outcomes')
  })
})
