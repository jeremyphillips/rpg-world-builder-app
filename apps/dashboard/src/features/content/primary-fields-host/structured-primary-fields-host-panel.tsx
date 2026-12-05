import type { ReactNode } from 'react'
import type { Spell } from '@rpg/contracts'

// eslint-disable-next-line @typescript-eslint/no-restricted-imports -- host owns spell-picker wiring
import { MonsterSpellPickerHost } from '../monsters/components/form/spells/spell-picker-host'

export type StructuredPrimaryFieldsSpellPicker = {
  enabled: boolean
  catalog: ReadonlyMap<string, Spell> | undefined
}

export type StructuredPrimaryFieldsHostPanelProps = {
  children: ReactNode
  namePrefix: string
  spellPicker?: StructuredPrimaryFieldsSpellPicker
}

/**
 * Stable mount for domain-owned primary-field providers (spell picker, etc.).
 * Shell detail body supplies `FormItems` children only — no second rhythm stack.
 */
export function StructuredPrimaryFieldsHostPanel({
  children,
  namePrefix,
  spellPicker,
}: StructuredPrimaryFieldsHostPanelProps) {
  if (!spellPicker) {
    return children
  }

  return (
    <MonsterSpellPickerHost
      enabled={spellPicker.enabled}
      arrayName={`${namePrefix}.spells`}
      catalog={spellPicker.catalog}
    >
      {children}
    </MonsterSpellPickerHost>
  )
}
