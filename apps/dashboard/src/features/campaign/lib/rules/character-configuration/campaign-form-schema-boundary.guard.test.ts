import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

const CONFIG_ROOT = join(__dirname)

describe('campaign form schema boundary guard', () => {
  it('composes level-zero schema from the zod-only leaf', () => {
    const parentSource = readFileSync(
      join(CONFIG_ROOT, 'character-configuration-form-fields.ts'),
      'utf8',
    )
    expect(parentSource).toMatch(/from '\.\/level-zero-npc-form-schema'/)
    expect(parentSource).not.toMatch(
      /levelZeroNpcsFormSchema[^'"\n]*from '\.\/level-zero-npc-form-fields'/,
    )
  })

  it('keeps level-zero schema leaf free of field builders and UI imports', () => {
    const schemaSource = readFileSync(join(CONFIG_ROOT, 'level-zero-npc-form-schema.ts'), 'utf8')
    expect(schemaSource).not.toMatch(/@rpg\/ui/)
    expect(schemaSource).not.toMatch(/components\//)
    expect(schemaSource).not.toMatch(/level-zero-npc-form-fields/)
  })
})
