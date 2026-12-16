import { isContainer } from '@rpg/ui/form'
import { describe, expect, it } from 'vitest'

import { CULTURE_NAMING_PERSONAL_NAME_COMPONENTS_FIELD } from '../species-culture-form-schema'
import { culturePersonalNameComponentsField } from '../species-culture-personal-name-components-form-fields'

describe('culturePersonalNameComponentsField config', () => {
  it('binds personalNameComponents through an optional disclosure group', () => {
    expect(culturePersonalNameComponentsField()).toMatchObject({
      kind: 'group',
      name: CULTURE_NAMING_PERSONAL_NAME_COMPONENTS_FIELD,
      optionalDisclosure: {
        intent: 'add',
        actionSubject: 'name components',
      },
    })
    const configured = culturePersonalNameComponentsField({ disabled: true })
    expect(isContainer(configured) && configured.kind === 'group').toBe(true)
    if (!isContainer(configured) || configured.kind !== 'group') return
    expect(configured.fields[0]).toMatchObject({
      type: 'chips',
      name: CULTURE_NAMING_PERSONAL_NAME_COMPONENTS_FIELD,
      disabled: true,
      multiple: true,
    })
  })
})
