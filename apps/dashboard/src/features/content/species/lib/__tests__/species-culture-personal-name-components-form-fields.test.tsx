import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { FormItems } from '@rpg/ui/form'
import { FormProvider, useForm } from 'react-hook-form'
import { describe, expect, it } from 'vitest'

import { CULTURE_NAMING_PERSONAL_NAME_COMPONENTS_FIELD } from '../species-culture-form-schema'
import { culturePersonalNameComponentsField } from '../species-culture-personal-name-components-form-fields'

function Harness({ defaultValues }: { defaultValues?: Record<string, unknown> }) {
  const methods = useForm({
    defaultValues: defaultValues ?? {
      culture: { naming: { supported: true, personalNameComponents: [] } },
    },
  })

  return (
    <FormProvider {...methods}>
      <FormItems
        idPrefix="species-personal-name-components"
        items={[culturePersonalNameComponentsField()]}
      />
      <output data-testid="value">
        {JSON.stringify(methods.watch(CULTURE_NAMING_PERSONAL_NAME_COMPONENTS_FIELD))}
      </output>
    </FormProvider>
  )
}

describe('culturePersonalNameComponentsField', () => {
  it('reveals chips from the optional disclosure control', async () => {
    const user = userEvent.setup()
    render(<Harness />)

    expect(screen.queryByText('Family name')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /add name components/i }))

    expect(screen.getByText('Family name')).toBeInTheDocument()
  })

  it('starts expanded when values are already populated', () => {
    render(
      <Harness
        defaultValues={{
          culture: { naming: { supported: true, personalNameComponents: ['clan'] } },
        }}
      />,
    )

    expect(screen.getByText('Clan name')).toBeInTheDocument()
  })

  it('clears selections when removing the disclosure', async () => {
    const user = userEvent.setup()
    render(
      <Harness
        defaultValues={{
          culture: { naming: { supported: true, personalNameComponents: ['family'] } },
        }}
      />,
    )

    await user.click(screen.getByRole('button', { name: /remove name components/i }))
    await waitFor(() => expect(screen.getByTestId('value').textContent).toBe(''))
    await waitFor(() =>
      expect(screen.getByRole('button', { name: /add name components/i })).toBeInTheDocument(),
    )
  })
})
