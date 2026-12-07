import { OptionalFieldDisclosure, Text } from '@rpg/ui'
import {
  optionalDisclosureShellProps,
  resolveOptionalDisclosureActions,
  useFieldControlSize,
  useFieldPresentationSize,
} from '@rpg/ui/form'
import { useFormContext, useWatch } from 'react-hook-form'

import {
  MONSTER_TURN_LIMIT_LABEL,
  MONSTER_TURN_LIMIT_OPTION_LABEL,
} from '../../../../lib/actions/list/monster-action-list-labels'
import { MONSTER_FORM_WRITE_OPTIONS } from '../../../../lib/form/monster-form-write-options'

export function MonsterActionTurnLimitControl({ name }: { name: string }) {
  const presentationSize = useFieldPresentationSize()
  const controlSize = useFieldControlSize()
  const { setValue } = useFormContext()
  const enabled = useWatch({ name }) === true
  const fieldId = `${name.replaceAll('.', '-')}-turn-limit`
  const actions = resolveOptionalDisclosureActions({
    intent: 'add',
    subject: 'turn limit',
  })

  return (
    <OptionalFieldDisclosure
      controlId={fieldId}
      fieldLabel={MONSTER_TURN_LIMIT_LABEL}
      {...optionalDisclosureShellProps(actions)}
      open={enabled}
      onOpenChange={(next) => {
        if (next) setValue(name as never, true as never, MONSTER_FORM_WRITE_OPTIONS)
      }}
      onRemove={() => setValue(name as never, undefined as never, MONSTER_FORM_WRITE_OPTIONS)}
      size={presentationSize}
      controlSize={controlSize}
    >
      <Text as="p" variant="caption">
        {MONSTER_TURN_LIMIT_OPTION_LABEL}
      </Text>
    </OptionalFieldDisclosure>
  )
}
