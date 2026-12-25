import { describe, expect, it } from 'vitest'
import { CREATURE_TYPE_TERM, vocabularyTermFieldCopy } from '@rpg/contracts'
import { isContainer, resolveColumnsCollapseSequence, type FormItem } from '@rpg/ui/form'

import { CREATURE_SIZES_FIELD_LABEL } from '../../lib/forms/fields/creature-sizes-form-fields'
import { buildSpeciesTabs } from './species-form-fields'

function speciesBasicsColumns(fields?: FormItem[]) {
  const basics = buildSpeciesTabs({}).find((tab) => tab.id === 'basics')
  const tabFields = fields ?? basics?.fields ?? []
  const columns = tabFields.find(
    (field): field is Extract<FormItem, { kind: 'columns' }> =>
      isContainer(field) && field.kind === 'columns',
  )
  if (!columns) {
    throw new Error('Expected species Basics columns layout')
  }
  return columns
}

function columnItemKey(field: FormItem): string | undefined {
  if ('name' in field) return field.name
  if ('heading' in field) return field.heading?.label
  return undefined
}

describe('buildSpeciesTabs basics', () => {
  it('authors Creature type, Movement, and Culture on the left and Size plus Description on the right', () => {
    const columns = speciesBasicsColumns()
    const [left, right] = columns.columns

    expect(left?.fields.map(columnItemKey)).toEqual(['creatureType', 'Movement', 'Culture'])
    expect(right?.fields.map(columnItemKey)).toEqual(['sizes', 'description'])
    expect(right?.fields[0]).toMatchObject({
      type: 'chips',
      name: 'sizes',
      label: CREATURE_SIZES_FIELD_LABEL,
      multiple: true,
    })
    expect(left?.fields[0]).toMatchObject({
      name: 'creatureType',
      label: vocabularyTermFieldCopy(CREATURE_TYPE_TERM).label,
    })
  })

  it('stacks fields in the existing Basics order', () => {
    const columns = speciesBasicsColumns()
    expect(
      resolveColumnsCollapseSequence(columns.columns, columns.collapseOrder).map(columnItemKey),
    ).toEqual(['creatureType', 'sizes', 'Movement', 'Culture', 'description'])
  })
})
