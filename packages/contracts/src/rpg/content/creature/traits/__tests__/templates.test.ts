import { describe, expect, it } from 'vitest'
import '../../../mechanical-definition-registrations'
import { resolvedDisplayNameName } from '../../../../primitives/identity/resolved-display-name'

import { contentTraitSchema } from '../../../lib/grants/grants'
import { renderTraitFacingBlocksHtml, resolveTraitFacing } from '../../../../runtime/facing'
import { resolveTraitDisplayName } from '../../../naming/resolve-trait-display-name'
import {
  defineSenseTemplate,
  SENSE_CREATURE_TRAIT_TEMPLATE_ENTRIES,
  SPECIES_ONLY_SENSE_TEMPLATE_HOSTS,
} from '../sense-templates'
import { SENSES_ACQUISITION_NAVIGATION_GROUP } from '../senses-navigation-group'
import { getRegisteredMechanicalDefinition } from '../../../preset-family/mechanical-definition-registry'
import {
  CREATURE_TRAIT_TEMPLATE_ENTRIES,
  CREATURE_TRAIT_TEMPLATE_IDS,
  getCreatureTraitTemplate,
  isCreatureTraitTemplateEligibleForHost,
  listCreatureTraitTemplatesForRuleset,
  mergeCreatureTraitTemplateConfig,
} from '../templates'
import { formatCreatureRollAdjustmentSentence } from '../effects'
import { creatureRollAdjustmentSchema } from '../effects'
import { collectCreatureTraitTemplateIssues } from '../validate'

describe('creature trait templates', () => {
  it('covers the initial registry for the default ruleset', () => {
    expect(listCreatureTraitTemplatesForRuleset('srd-cc-5.2.1', 'monster')).toEqual([
      'magic-resistance',
      'pack-tactics',
      'light-sensitivity',
      'legendary-resistance',
    ])
    expect(listCreatureTraitTemplatesForRuleset('srd-cc-5.2.1', 'species')).toEqual(
      expect.arrayContaining([
        'magic-resistance',
        'pack-tactics',
        'light-sensitivity',
        'legendary-resistance',
        'sense-darkvision',
      ]),
    )
    expect(listCreatureTraitTemplatesForRuleset('other-ruleset', 'monster')).toEqual([])
    expect(CREATURE_TRAIT_TEMPLATE_IDS).toHaveLength(8)
  })

  it('separates sense navigation grouping from template host eligibility', () => {
    expect(SENSES_ACQUISITION_NAVIGATION_GROUP).toEqual({
      id: 'senses',
      label: 'Senses',
      members: Object.keys(SENSE_CREATURE_TRAIT_TEMPLATE_ENTRIES),
    })
    expect(SENSES_ACQUISITION_NAVIGATION_GROUP).not.toHaveProperty('hosts')

    for (const senseTemplateId of SENSES_ACQUISITION_NAVIGATION_GROUP.members) {
      const entry = CREATURE_TRAIT_TEMPLATE_ENTRIES[senseTemplateId]
      expect(entry.hosts).toEqual(SPECIES_ONLY_SENSE_TEMPLATE_HOSTS)
      expect(isCreatureTraitTemplateEligibleForHost(senseTemplateId, 'species')).toBe(true)
      expect(isCreatureTraitTemplateEligibleForHost(senseTemplateId, 'monster')).toBe(false)
    }
  })

  it('does not carry acquisitionGroup on registry template entries', () => {
    for (const templateId of CREATURE_TRAIT_TEMPLATE_IDS) {
      const entry = CREATURE_TRAIT_TEMPLATE_ENTRIES[templateId]
      expect(entry).not.toHaveProperty('acquisitionGroup')
    }
  })

  it('aligns light sensitivity mechanical definition hosts with the published template', () => {
    const templateHosts = CREATURE_TRAIT_TEMPLATE_ENTRIES['light-sensitivity'].hosts
    expect(templateHosts).toEqual(['species', 'monster'])
    expect(getRegisteredMechanicalDefinition('creature-trait', 'light-sensitivity')?.hosts).toEqual(
      templateHosts,
    )
  })

  it('declares explicit hosts on every registry entry', () => {
    for (const templateId of CREATURE_TRAIT_TEMPLATE_IDS) {
      const entry = CREATURE_TRAIT_TEMPLATE_ENTRIES[templateId]
      expect(entry.hosts.length, templateId).toBeGreaterThan(0)
    }
    expect(
      isCreatureTraitTemplateEligibleForHost(defineSenseTemplate('darkvision'), 'species'),
    ).toBe(true)
    expect(
      isCreatureTraitTemplateEligibleForHost(defineSenseTemplate('darkvision'), 'monster'),
    ).toBe(false)
    expect(isCreatureTraitTemplateEligibleForHost('pack-tactics', 'monster')).toBe(true)
  })

  it('rejects species-only sense templates for monster host validation', () => {
    expect(
      collectCreatureTraitTemplateIssues(
        [
          {
            kind: 'template',
            id: 'dv',
            templateId: defineSenseTemplate('darkvision'),
            config: { range: 60 },
          },
        ],
        { host: 'monster' },
      ),
    ).toEqual([
      {
        path: [0, 'templateId'],
        message: 'This creature trait template cannot be assigned on this host.',
      },
    ])
  })

  it('decorates legendary resistance list titles from configured uses', () => {
    const trait = contentTraitSchema.parse({
      kind: 'template',
      id: 'legendary-resistance',
      templateId: 'legendary-resistance',
      config: { uses: { normal: 3 } },
    })
    expect(resolvedDisplayNameName(resolveTraitDisplayName(trait))).toBe('Legendary Resistance')
    const facing = resolveTraitFacing(trait, { host: 'species' })
    expect(facing.status).toBe('ready')
    if (facing.status !== 'ready') return
    expect(facing.document.heading).toBe('Legendary Resistance (3/Day)')
    expect(renderTraitFacingBlocksHtml(facing.document.blocks)).toContain(
      'If you fail a saving throw, you can choose to succeed instead.',
    )
  })

  it('rejects an unknown template id and an invalid config', () => {
    expect(
      collectCreatureTraitTemplateIssues([
        { kind: 'template', id: 'row', templateId: 'not-a-trait' },
      ]),
    ).toEqual([{ path: [0, 'templateId'], message: 'Unknown creature trait template.' }])

    expect(
      contentTraitSchema.safeParse({
        kind: 'template',
        id: 'legendary-resistance',
        templateId: 'legendary-resistance',
        config: { uses: { normal: 0 } },
      }).success,
    ).toBe(false)
  })

  it('aligns default light sensitivity grants and rules with attack rolls and ability checks', () => {
    const template = getCreatureTraitTemplate('light-sensitivity')
    expect(
      resolvedDisplayNameName(
        resolveTraitDisplayName({
          kind: 'template',
          id: 'ls',
          templateId: 'light-sensitivity',
          familyId: 'light-sensitivity',
          recognizedPresetId: 'sunlight-sensitivity',
          config: {
            exposureKind: 'sunlight',
            rollTargets: ['attack', 'ability-check'],
          },
        }),
      ),
    ).toBe('Sunlight Sensitivity')
    const rules = template?.formatRules({}, { agreement: 'stat-block', subject: 'the kobold' })
    expect(rules).toContain('attack rolls and ability checks')
    const [grant] = template?.resolveGrants({}) ?? []
    expect(grant).toMatchObject({ kind: 'rollAdjustment' })
    expect(creatureRollAdjustmentSchema.parse(grant)).toEqual({
      mode: 'disadvantage',
      rolls: [{ kind: 'attack' }, { kind: 'ability-check' }],
      circumstance: { kind: 'in-light', exposure: { kind: 'sunlight' } },
    })
    expect(formatCreatureRollAdjustmentSentence(creatureRollAdjustmentSchema.parse(grant))).toBe(
      'Disadvantage on attack rolls and ability checks while in sunlight.',
    )
  })

  it('formats sunlight weakness and D20 Tests for the full unrestricted roll set', () => {
    const template = getCreatureTraitTemplate('light-sensitivity')
    const config = {
      exposureKind: 'sunlight' as const,
      rollTargets: ['attack', 'ability-check', 'saving-throw'],
    }
    expect(
      resolvedDisplayNameName(
        resolveTraitDisplayName({
          kind: 'template',
          id: 'ls',
          templateId: 'light-sensitivity',
          familyId: 'light-sensitivity',
          recognizedPresetId: 'sunlight-weakness',
          config,
        }),
      ),
    ).toBe('Sunlight Weakness')
    const rules = template?.formatRules(config, { agreement: 'stat-block', subject: 'the shadow' })
    expect(rules).toContain('D20 Tests')
    const grant = creatureRollAdjustmentSchema.parse(template?.resolveGrants(config)[0])
    expect(formatCreatureRollAdjustmentSentence(grant)).toContain('D20 Tests')
  })

  it('merges omitted template config with registry defaults', () => {
    expect(mergeCreatureTraitTemplateConfig('pack-tactics', undefined)).toEqual({
      allyDistanceFeet: 5,
    })
    expect(mergeCreatureTraitTemplateConfig('light-sensitivity', {})).toEqual({
      exposureKind: 'sunlight',
      rollTargets: ['attack', 'ability-check'],
    })
    expect(
      mergeCreatureTraitTemplateConfig('legendary-resistance', { uses: { normal: 4 } }),
    ).toEqual({ uses: { normal: 4 } })
  })

  it('formats pack tactics using allyDistanceFeet from config', () => {
    const grant = CREATURE_TRAIT_TEMPLATE_ENTRIES['pack-tactics'].resolveGrants({
      allyDistanceFeet: 15,
    })[0]
    expect(grant).toMatchObject({
      circumstance: { kind: 'ally-adjacent-to-target', distanceFeet: 15 },
    })
    const prose = CREATURE_TRAIT_TEMPLATE_ENTRIES['pack-tactics'].formatRules?.(
      { allyDistanceFeet: 15 },
      { agreement: 'stat-block', subject: 'the wolf' },
    )
    expect(prose).toContain('within 15 feet')
  })

  it('strips legacy descriptionOverride on parse', () => {
    const parsed = contentTraitSchema.parse({
      kind: 'template',
      id: 'pack-tactics',
      templateId: 'pack-tactics',
      descriptionOverride: '<p>Cited prose.</p>',
    })
    expect(parsed).not.toHaveProperty('descriptionOverride')
  })
})
