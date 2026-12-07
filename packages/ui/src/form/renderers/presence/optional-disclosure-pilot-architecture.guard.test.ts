import { existsSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const renderersRoot = join(dirname(fileURLToPath(import.meta.url)), '..')

const pilotComboModules = [
  'fields/optional-disclosure/optional-disclosure-number-stepper-field-renderer.client.tsx',
  'fields/joined-pair/optional-disclosure-joined-pair-field-renderer.client.tsx',
]

const dispatchSources = [
  'field-renderer.client.tsx',
  'standard-field-renderer.client.tsx',
  'fields/field-renderer-specialized.client.tsx',
  'field-renderer-adapters.client.tsx',
]

const forbiddenPilotDispatchPatterns = [
  /OptionalDisclosureTextFieldRenderer/,
  /OptionalDisclosureNumberStepperFieldRenderer/,
  /OptionalDisclosureJoinedPairFieldRenderer/,
  /JoinedPairOptionalDisclosureField/,
  /TextFieldPresenceBinder/,
  /NumberStepperFieldPresenceBinder/,
  /JoinedPairFieldPresenceBinder/,
  /renderConfig\.type === ['"]text['"][\s\S]*optionalDisclosure/,
  /type === ['"]number['"][\s\S]*optionalDisclosure[\s\S]*OptionalDisclosure/,
  /joinedPair[\s\S]*OptionalDisclosureJoinedPair/,
  /config\.optionalDisclosure[\s\S]*PresenceBinder/,
  /config\.control === ['"]stepper['"][\s\S]*config\.optionalDisclosure/,
]

const adapterPilotBranchPatterns = [
  /config\.optionalDisclosure/,
  /optionalDisclosure[\s\S]*PresenceBinder/,
]

/** Assert-only ownership lanes (FC-P6-06 pilot); prose lives in docs/forms/optional-disclosure-ownership.md */
export const OPTIONAL_DISCLOSURE_OWNERS = [
  'field-composition',
  'family-binder',
  'presence-lifecycle',
  'control-adapter',
] as const

describe('optional disclosure pilot architecture guards (FC-P6-06)', () => {
  it('deletes pilot combination renderer modules', () => {
    for (const rel of pilotComboModules) {
      expect(existsSync(join(renderersRoot, rel)), `combo module must be deleted: ${rel}`).toBe(
        false,
      )
    }
  })

  it('does not export OptionalDisclosureTextFieldRenderer from the combo module', () => {
    const combo = readFileSync(
      join(
        renderersRoot,
        'fields/optional-disclosure/optional-disclosure-field-renderer.client.tsx',
      ),
      'utf8',
    )
    expect(combo.includes('OptionalDisclosureTextFieldRenderer')).toBe(false)
  })

  it('keeps pilot kinds on fieldRenderers + family binders (no type×OD dispatch)', () => {
    for (const rel of dispatchSources) {
      const source = readFileSync(join(renderersRoot, rel), 'utf8')
      for (const pattern of forbiddenPilotDispatchPatterns) {
        expect(pattern.test(source), `${rel} matches forbidden pilot dispatch ${pattern}`).toBe(
          false,
        )
      }
    }
  })

  it('forbids optionalDisclosure dispatch branches in adapter and specialized routers', () => {
    for (const rel of [
      'field-renderer-adapters.client.tsx',
      'fields/field-renderer-specialized.client.tsx',
    ]) {
      const source = readFileSync(join(renderersRoot, rel), 'utf8')
      for (const pattern of adapterPilotBranchPatterns) {
        expect(pattern.test(source), `${rel} matches forbidden pilot branch ${pattern}`).toBe(false)
      }
    }
  })

  it('routes leaf optional disclosure through FormField composition', () => {
    const leafPresence = readFileSync(
      join(renderersRoot, 'presence/form-field-leaf-presence.client.tsx'),
      'utf8',
    )
    expect(leafPresence).toContain("from '../../../components/ui/form-field'")
    expect(leafPresence).toContain('<FormField')
    expect(leafPresence).not.toMatch(/<Field\.Root/)
  })

  it('forbids joined-pair optional disclosure combo module', () => {
    expect(
      existsSync(
        join(renderersRoot, 'fields/joined-pair/joined-pair-optional-disclosure-field.client.tsx'),
      ),
    ).toBe(false)
  })

  it('requires family binders to implement FieldPresenceWritePort', () => {
    const binderSources = [
      'presence/standard-field-presence-write-port.client.ts',
      'fields/joined-pair/joined-pair-field-presence-write-port.client.ts',
    ]
    for (const rel of binderSources) {
      const source = readFileSync(join(renderersRoot, rel), 'utf8')
      expect(
        source.includes('FieldPresenceWritePort') ||
          source.includes('useScalarFieldPresenceWritePort') ||
          source.includes('useJoinedPairFieldPresenceWritePort'),
        `${rel} must participate in FieldPresenceWritePort`,
      ).toBe(true)
    }
  })
})
