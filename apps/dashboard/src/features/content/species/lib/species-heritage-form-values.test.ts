import { describe, expect, it } from 'vitest'
import type { GrantContentTrait, SpeciesHeritage } from '@rpg/contracts'

import { heritageDraftFormSchema, heritageFormSchema } from './species-heritage-form-fields'
import {
  heritageDefaultValues,
  heritageFromFormRow,
  heritageOptionToFormRow,
  heritageToFormRow,
} from './species-heritage-form-values'

const grantDarkvision: GrantContentTrait = {
  kind: 'grant',
  id: 'darkvision',
  grantGroups: [{ grants: [{ id: 'sense-1', kind: 'sense', type: 'darkvision', range: 60 }] }],
}

describe('heritage option form contract', () => {
  it('publish and draft schemas preserve legal grant heritage options', () => {
    const form = { name: 'Lineage', options: [heritageOptionToFormRow(grantDarkvision)] }
    expect(heritageFormSchema.parse(form).options[0]?.grantGroups).toEqual(
      grantDarkvision.grantGroups,
    )
    expect(heritageDraftFormSchema.parse(form).options[0]?.kind).toBe('grant')
  })

  it('publish schema defaults omitted option kind to custom', () => {
    const parsed = heritageFormSchema.parse({
      name: 'Lineage',
      choose: 1,
      options: [{ name: 'Black (Acid)', grantGroups: [] }],
    })
    expect(parsed.options[0]?.kind).toBe('custom')
  })

  it('round-trips grant heritage without changing its discriminator', () => {
    const heritage: SpeciesHeritage = {
      id: 'lineage',
      name: 'Lineage',
      choose: 1,
      options: [grantDarkvision],
    }

    const formRow = heritageToFormRow(heritage)
    expect(formRow.options[0]?.kind).toBe('grant')

    const saved = heritageFromFormRow({ ...formRow, id: 'lineage' }, heritage)
    expect(saved.options[0]).toEqual(grantDarkvision)
  })

  it('hydration of custom options stays custom', () => {
    expect(
      heritageOptionToFormRow({
        kind: 'custom',
        id: 'black',
        name: 'Black (Acid)',
      }).kind,
    ).toBe('custom')
  })

  it('setup defaults seed a custom option', () => {
    expect(heritageDefaultValues({}).options[0]?.kind).toBe('custom')
  })
})
