import { ButtonDropdown } from '@rpg/ui'
import { classValidationMessages, formatFieldMessage } from '@rpg/contracts'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, it, vi } from 'vitest'

import { adaptMasterDetailAcquisition } from '@/features/content/components/master-detail/list/adapt-master-detail-acquisition'
import { expectPlainDisplayCopy } from '@/test/expect-plain-display-copy'

import type { FeatureRowForm } from '../lib/class-feature-form-fields'
import { CLASS_FEATURE_MASTER_DETAIL_ITEM_NOUN } from '../lib/class-feature-form-labels'
import { buildClassFeatureAcquisition } from '../lib/class-feature-acquisition'

const subclassChoiceRow: FeatureRowForm = {
  kind: 'subclass-choice',
  id: 'fighter-subclass',
  name: 'Fighter Subclass',
  level: 3,
  description: '',
  grantGroups: [],
  tables: [],
  available: true,
}

describe('ClassFeatureAddMenu', () => {
  it('shows decoded subclass-choice duplicate copy when a milestone already exists', async () => {
    const user = userEvent.setup()
    const expectedDisplay = formatFieldMessage(
      classValidationMessages.subclassChoiceFeatureDuplicate(),
    )
    const transport = classValidationMessages.subclassChoiceFeatureDuplicate()

    const descriptor = buildClassFeatureAcquisition({
      className: 'Fighter',
      classSlug: 'fighter',
      features: [subclassChoiceRow],
      onAddRows: vi.fn(),
    })
    const { onSelectItem, ...menuDescriptor } = descriptor
    const presentation = adaptMasterDetailAcquisition(
      menuDescriptor,
      CLASS_FEATURE_MASTER_DETAIL_ITEM_NOUN,
      onSelectItem,
    )

    render(
      <ButtonDropdown
        {...presentation}
        noun={presentation.searchNoun}
        triggerPresentation="addIcon"
      />,
    )

    await user.click(screen.getByRole('button', { name: /Add feature/i }))

    const visible = screen.getByText(expectedDisplay).textContent ?? ''
    expectPlainDisplayCopy(visible, { transport, label: 'subclass-choice menu supporting copy' })
  })
})
