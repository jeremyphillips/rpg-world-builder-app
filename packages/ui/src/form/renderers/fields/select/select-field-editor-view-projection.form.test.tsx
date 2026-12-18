import { describe, expect, it, vi } from 'vitest'
import { render } from '@testing-library/react'
import type { ControllerRenderProps, FieldValues } from 'react-hook-form'

import { resolveFieldCopyContext } from '../../../config/field-copy-context.lib'
import type { FieldConfig } from '../../../field-config'
import {
  projectSelectControl,
  SELECT_CONTROL_KEYS,
} from '../../presence/standard-control-projections'
import { SelectFieldEditorView } from './select-field-renderer-views.client'
import type { SelectFieldChromeProps } from './select-field-renderer.lib'

const selectFieldSpy = vi.fn((_props: Record<string, unknown>) => null)

vi.mock('../../../../components/field/select-field/select-field', () => ({
  SelectField: (props: Record<string, unknown>) => {
    selectFieldSpy(props)
    return null
  },
}))

describe('SelectFieldEditorView control projection', () => {
  it('does not pass optionalDisclosure or non-allowlisted config keys to SelectField', () => {
    const authored = {
      type: 'select',
      name: 'school',
      label: 'School',
      options: [{ value: 'a', label: 'A' }],
      optionalDisclosure: { intent: 'add' },
      sentinel: true,
    } as FieldConfig
    const control = projectSelectControl(authored)
    expect(Object.keys(control).sort()).toEqual([...SELECT_CONTROL_KEYS].sort())

    const chrome = { id: 'school' } as SelectFieldChromeProps
    const field = {
      name: 'school',
      value: '',
      onChange: vi.fn(),
      onBlur: vi.fn(),
      ref: vi.fn(),
    } as ControllerRenderProps<FieldValues, string>

    render(
      <SelectFieldEditorView
        chrome={chrome}
        control={control}
        copyContext={resolveFieldCopyContext(authored)}
        field={field}
        onBlur={vi.fn()}
        onOpenChange={vi.fn()}
        onValueChange={vi.fn()}
        onClear={vi.fn()}
        resolvedOptions={[{ value: 'a', label: 'A' }]}
        validation={{}}
        value=""
      />,
    )

    expect(selectFieldSpy).toHaveBeenCalled()
    const passed = selectFieldSpy.mock.lastCall![0]!
    expect(passed).not.toHaveProperty('optionalDisclosure')
    expect(passed).not.toHaveProperty('sentinel')
    expect(passed).not.toHaveProperty('renderConfig')
    expect(passed.placeholder).toBe(control.placeholder)
    expect(passed.disabled).toBe(control.disabled)
    expect(passed.digits).toBe(control.digits)
    expect(passed.clearable).toBe(control.clearable)
  })
})
