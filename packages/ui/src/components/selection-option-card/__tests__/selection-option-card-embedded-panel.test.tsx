import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'

import { Button } from '../../button/button.client'
import { NumberStepper } from '../../field/primitives/number-stepper/number-stepper.client'
import {
  SelectionOptionCardEmbeddedPanel,
  SelectionOptionCardEmbeddedPanelHeader,
  SelectionOptionCardEmbeddedPanelList,
  SelectionOptionCardEmbeddedPanelRow,
  SelectionOptionCardEmbeddedPanelRowStatus,
} from '../selection-option-card-embedded-panel.client'

describe('SelectionOptionCardEmbeddedPanel', () => {
  it('renders compact header, bordered rows, and row status typography', () => {
    const { container } = render(
      <SelectionOptionCardEmbeddedPanel>
        <SelectionOptionCardEmbeddedPanelHeader
          title="Customize Heavy Armor"
          description="Adjust what this NPC keeps from the selected package."
        />
        <SelectionOptionCardEmbeddedPanelList>
          <SelectionOptionCardEmbeddedPanelRow label="Javelin">
            <NumberStepper
              size="xs"
              aria-label="Quantity of Javelin kept from Heavy Armor"
              min={0}
              max={8}
              value={6}
              onChange={() => undefined}
            />
            <Button type="button" variant="text" size="xs">
              Remove
            </Button>
          </SelectionOptionCardEmbeddedPanelRow>
          <SelectionOptionCardEmbeddedPanelRow label="Flail">
            <SelectionOptionCardEmbeddedPanelRowStatus>
              Removed
            </SelectionOptionCardEmbeddedPanelRowStatus>
            <Button type="button" variant="text" size="xs">
              Restore
            </Button>
          </SelectionOptionCardEmbeddedPanelRow>
        </SelectionOptionCardEmbeddedPanelList>
      </SelectionOptionCardEmbeddedPanel>,
    )

    expect(container.firstElementChild).toHaveClass('ui-option-card-embedded-panel')
    expect(screen.getByRole('heading', { name: 'Customize Heavy Armor' })).toHaveClass(
      'ui-copy-title',
    )
    expect(screen.getByText('Adjust what this NPC keeps from the selected package.')).toHaveClass(
      'ui-copy-supporting',
    )
    expect(screen.getByText('Removed')).toHaveClass('text-control-action-xs')
  })
})
