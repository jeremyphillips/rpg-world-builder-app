import { useController, useFormContext } from 'react-hook-form'

/**
 * Keeps ability-source `proficient` registered while the ability branch is hidden.
 * Monster action editors use `shouldUnregister: true`, so the visible switch alone would
 * drop an explicit boolean when the author switches to spellcasting and back.
 */
export function AbilitySourceProficiencyPersistField({ name }: { name: string }) {
  const { control } = useFormContext()
  useController({ name, control, shouldUnregister: false })
  return null
}
